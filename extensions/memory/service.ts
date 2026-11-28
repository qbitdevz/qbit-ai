// Remember, recall and preferences over a MemoryStore (docs/build/memory/01-memory.md sections 5 and 6).
// Pure apart from the store it is given. No Pi imports. Never throws: a failing store becomes a message.
import {
  buildContent,
  buildKey,
  cut,
  keyOf,
  parseContent,
  preferencesText,
  queryTerms,
  recallLine,
  recallText,
  textOf,
  titleOf,
  RECALL_MAX,
  type Seen,
} from "./format.ts";
import { redact } from "./redact.ts";
import { MEMORY_TYPES, MemoryUnavailable, type Found, type MemoryStore, type MemoryType } from "./types.ts";

export const MAX_ITEMS = 2;
const FIND_LIMIT = 100;
export const unavailableText = (reason: string) =>
  `Memory is not available (${reason}). Nothing was saved; continue without it.`;

export type Declared = { rules?: string[]; taskFile?: string };
export type RememberResult = { text: string; saved: number; refused?: true; unavailable?: string };

export type ServiceOptions = {
  store: MemoryStore;
  project: () => string | Promise<string>;
  now?: () => Date;
  /** Called with the reason when a store call failed. */
  onUnavailable?: (reason: string) => void;
  /** Called when a save went through. */
  onAvailable?: () => void;
};

const isOurs = (f: Found) => keyOf(f).startsWith("qbit/");
const reasonOf = (e: unknown) => (e instanceof MemoryUnavailable ? e.message : `unexpected failure: ${(e as Error)?.message ?? String(e)}`);

export function createMemoryService(opts: ServiceOptions) {
  const now = opts.now ?? (() => new Date());
  const { store } = opts;

  const refuse = (why: string): RememberResult => ({
    text: `Refused: ${why} Nothing was saved; call qbit_close again.`,
    saved: 0,
    refused: true,
  });

  async function findByKey(key: string, type: MemoryType): Promise<Found | undefined> {
    // Only the key's own terms (the rule ID or the slug): `qbit` and the kind word are in every entry, so they would
    // fill the result with unrelated ones. The exact `Key:` line is checked afterwards. Engram's CLI has no
    // topic-key lookup (`search` takes text, --type, --project, --scope, --limit, --match).
    const terms = key.split("/").slice(2).join("/").split(/[^A-Za-z0-9]+/).filter(Boolean);
    const found = await store.search({ text: terms.join(" "), type, limit: FIND_LIMIT });
    return found.find((f) => keyOf(f) === key);
  }

  type Clean = { type: MemoryType; text: string; key: string };

  /** The items as they will be saved (redacted, keyed), or the reason they are refused. Saves nothing. */
  function prepare(rawItems: unknown): { clean: Clean[]; anyRedacted: boolean } | { why: string } {
    const items = Array.isArray(rawItems) ? rawItems : [];
    if (items.length > MAX_ITEMS) return { why: `at most ${MAX_ITEMS} items per close.` };
    const clean: Clean[] = [];
    let anyRedacted = false;
    for (const raw of items) {
      const it = (raw ?? {}) as { type?: unknown; text?: unknown; topic?: unknown };
      if (!(MEMORY_TYPES as readonly unknown[]).includes(it.type)) return { why: "type is preference, decision or correction." };
      if (typeof it.text !== "string" || it.text.trim() === "") return { why: "every item has a text." };
      const type = it.type as MemoryType;
      const r = redact(it.text.trim());
      anyRedacted ||= r.redacted;
      const t = typeof it.topic === "string" ? redact(it.topic) : undefined;
      anyRedacted ||= t?.redacted ?? false;
      const k = buildKey({ type, text: r.text, topic: t?.text });
      if ("refusal" in k) return { why: k.refusal };
      clean.push({ type, text: r.text, key: k.key });
    }
    return { clean, anyRedacted };
  }

  /** The refusal row (`Refused: ...`) the items would get, or undefined when they are fine. Saves nothing. */
  function check(rawItems: unknown): string | undefined {
    const p = prepare(rawItems);
    return "why" in p ? `Refused: ${p.why}` : undefined;
  }

  async function remember(rawItems: unknown, declared: Declared = {}): Promise<RememberResult> {
    const items = Array.isArray(rawItems) ? rawItems : [];
    if (items.length === 0) return { text: "Nothing to remember recorded.", saved: 0 };
    const prepared = prepare(items);
    if ("why" in prepared) return refuse(prepared.why);
    const { clean } = prepared;
    let { anyRedacted } = prepared;

    const rules = declared.rules?.map((x) => redact(String(x)));
    const task = typeof declared.taskFile === "string" ? redact(declared.taskFile) : undefined;
    anyRedacted ||= (rules?.some((x) => x.redacted) ?? false) || (task?.redacted ?? false);
    const day = now().toISOString().slice(0, 10);
    const saved: string[] = [];
    const failed: string[] = [];
    const notes: string[] = [];
    let lastReason = "";
    for (const it of clean) {
      // One MemoryUnavailable ends the attempts: the next items would only wait for the same timeout.
      if (lastReason !== "") {
        failed.push(`Not saved: ${it.type}: ${cut(it.text, 60)} (${lastReason})`);
        continue;
      }
      try {
        const existing = await findByKey(it.key, it.type);
        const project = await opts.project();
        let seen: Seen | undefined;
        if (it.type === "correction") {
          const prior = existing ? parseContent(existing.content).seen : undefined;
          seen = { count: (prior?.count ?? 0) + 1, items: [...(prior?.items ?? []), `${day} ${project}`] };
        }
        await store.save({
          type: it.type,
          key: it.key,
          title: titleOf(it.type, it.text),
          content: buildContent({ key: it.key, text: it.text, seen, rules: rules?.map((x) => x.text), taskFile: task?.text }),
          project: existing?.project ?? project,
        });
        saved.push(`${it.type}: ${cut(it.text, 80)}`);
        if (seen?.count === 2) {
          notes.push(
            `Second repeat of ${it.key.split("/").pop()}: offer in Next: "Proposed rule: <the rule that would have prevented it>. Add to your rules?"`,
          );
        }
      } catch (e) {
        lastReason = reasonOf(e);
        opts.onUnavailable?.(lastReason);
        failed.push(`Not saved: ${it.type}: ${cut(it.text, 60)} (${lastReason})`);
      }
    }
    if (saved.length === 0) return { text: unavailableText(lastReason), saved: 0, unavailable: lastReason };
    opts.onAvailable?.();
    const lines = [`Memory: ${saved.join("; ")}`, ...failed, ...notes];
    if (anyRedacted) lines.push("A secret-like part of the text was redacted before saving.");
    return { text: lines.join("\n"), saved: saved.length };
  }

  /** Corrections at every level, decisions too at Tracked and Sensitive; at most 3, corrections first. */
  async function recall(p: { level: string; rules: string[]; taskFile?: string; understood?: string }): Promise<string | undefined> {
    const terms = queryTerms({ rules: p.rules, taskFile: p.taskFile, understood: p.understood });
    if (terms.length === 0) return undefined;
    const text = terms.join(" ");
    try {
      const [corrections, decisions] = await Promise.all([
        store.search({ text, type: "correction", limit: RECALL_MAX }),
        p.level === "Routine" ? Promise.resolve([] as Found[]) : store.search({ text, type: "decision", limit: RECALL_MAX }),
      ]);
      return recallText([...corrections.filter(isOurs), ...decisions.filter(isOurs)].slice(0, RECALL_MAX));
    } catch (e) {
      opts.onUnavailable?.(reasonOf(e));
      return undefined;
    }
  }

  /** The preferences message for session start. `unavailable` is the reason when the store failed. */
  async function preferences(): Promise<{ text?: string; unavailable?: string }> {
    try {
      const found = await store.search({ text: "qbit pref", type: "preference", limit: 30 });
      const text = preferencesText(found.filter(isOurs));
      return text === undefined ? {} : { text };
    } catch (e) {
      const unavailable = reasonOf(e);
      opts.onUnavailable?.(unavailable);
      return { unavailable };
    }
  }

  /** `qbit_recall`: the agent's own lookup, any type, at most 3 lines. */
  async function lookup(query: unknown): Promise<string> {
    const terms = queryTerms({ rules: [], understood: typeof query === "string" ? query : "" });
    const words = (typeof query === "string" ? query : "").split(/[^A-Za-z0-9_-]+/).map((w) => w.replace(/^-+/, "")).filter((w) => w.length >= 2);
    const text = [...new Set([...terms, ...words])].slice(0, 12).join(" ");
    if (text === "") return "Nothing found: give a few words to search for.";
    try {
      const found = (await store.search({ text, limit: 10 })).filter(isOurs).slice(0, RECALL_MAX);
      return found.length === 0 ? "Nothing found." : found.map(recallLine).join("\n");
    } catch (e) {
      const reason = reasonOf(e);
      opts.onUnavailable?.(reason);
      return `Memory is not available (${reason}).`;
    }
  }

  return { remember, check, recall, preferences, lookup, textOf };
}
