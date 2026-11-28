// Keys, entry content, queries and the text sent to the agent (docs/build/memory/01-memory.md sections 4 and 6).
// Pure. No Pi imports.
import { basename } from "node:path";
import { NOTICE_PREFIX } from "../guards/a09.ts";
import type { Found, MemoryType } from "./types.ts";

export const NOTICE = NOTICE_PREFIX;
export const TEXT_MAX = 290;
export const LINE_MAX = 300;
export const TITLE_MAX = 80;
export const RECALL_LINE_MAX = 160;
export const RECALL_MAX = 3;
export const PREFERENCES_MAX = 10;
export const PREFERENCES_BYTES = 1500;
export const QUERY_TERMS_MAX = 12;
export const SEEN_SHOWN = 3;
export const DEFAULT_PROJECT = "qbit-ai";

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
export const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** Lower-case `[a-z0-9]` words joined by `-`: the first `words` words, at most 48 characters. */
export function slugOf(text: string, words = 6): string {
  const parts = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const slug = parts.slice(0, words).join("-").slice(0, 48).replace(/-+$/, "");
  return slug === "" ? "note" : slug;
}

export type KeyItem = { type: MemoryType; text: string; topic?: string };

/** The topic key of an item, or the reason it is refused. */
export function buildKey(item: KeyItem): { key: string } | { refusal: string } {
  const text = item.text.trim();
  if (item.type === "correction") {
    const m = /^([A-Z]\d{1,3})\b/.exec(text);
    if (!m) return { refusal: "a correction's text starts with its rule ID, the qbit-ai rule it concerns, such as R19, A07 or P1 (never an RN): \"R19 test names state the rule they cover\"." };
    return { key: `qbit/learn/${m[1]}` };
  }
  if (item.type === "decision") {
    const c = /^conflict\s+([A-Z]\d{1,3})\s+([A-Z]\d{1,3})\b/i.exec(text);
    if (c) return { key: `qbit/conflict/${[c[1].toUpperCase(), c[2].toUpperCase()].sort().join("-")}` };
  }
  const slug = slugOf(item.topic && item.topic.trim() !== "" ? item.topic : text);
  return { key: `qbit/${item.type === "preference" ? "pref" : "decision"}/${slug}` };
}

export type Seen = { count: number; items: string[] };
export type ContentParts = { key: string; text: string; seen?: Seen; rules?: string[]; taskFile?: string };

/** Entry content. Head lines first: Engram cuts what search shows near 300 characters. */
export function buildContent(p: ContentParts): string {
  const lines = [`Key: ${p.key}`];
  if (p.seen) lines.push(cut(`Seen: ${p.seen.count} | ${p.seen.items.slice(-SEEN_SHOWN).join("; ")}`, LINE_MAX));
  if (p.rules && p.rules.length > 0) lines.push(cut(`RN: ${p.rules.join(", ")}`, LINE_MAX));
  if (p.taskFile) lines.push(cut(`Task: ${oneLine(p.taskFile)}`, LINE_MAX));
  lines.push(`Text: ${cut(oneLine(p.text), TEXT_MAX)}`);
  return lines.join("\n");
}

export type ParsedContent = { key?: string; seen?: Seen; text?: string };

export function parseContent(content: string): ParsedContent {
  const out: ParsedContent = {};
  const key = /^Key: (.+)$/m.exec(content);
  if (key) out.key = key[1].trim();
  const seen = /^Seen: (\d+)(?: \| (.*))?$/m.exec(content);
  if (seen) out.seen = { count: Number(seen[1]), items: (seen[2] ?? "").split("; ").filter((s) => s !== "") };
  const at = content.indexOf("Text: ");
  if (at >= 0) out.text = content.slice(at + 6).trim();
  return out;
}

/** Engram's own detection: the folder of the git top level, else of the working folder. */
export function resolveProject(cwd: string, git: (cwd: string) => string | undefined): string {
  const root = git(cwd) ?? cwd;
  const name = basename(root.replace(/\\/g, "/").replace(/\/+$/, ""))
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return name === "" ? DEFAULT_PROJECT : name;
}

const STOP = new Set(
  (
    "about after again also because been before being between both could does done each from have here into just like make more most must only other over same should show some such than that them then there these they this those through under very want what when where which while will with without would your " +
    "para pero como esto esta este esos esas desde donde cuando entre hacer hasta puede sobre todo todos tambien porque cada otra otro"
  ).split(" "),
);

const words = (s: string) => s.split(/[^A-Za-z0-9_-]+/).map((w) => w.replace(/^-+/, "")).filter((w) => w !== "");

/** RN IDs, task file words, then the words of `understood`; deduplicated, at most 12. */
export function queryTerms(p: { rules: string[]; taskFile?: string; understood?: string }): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (w: string) => {
    const k = w.toLowerCase();
    if (!seen.has(k) && out.length < QUERY_TERMS_MAX) {
      seen.add(k);
      out.push(w);
    }
  };
  for (const r of p.rules) if (/^RN-\d+$/.test(r)) add(r);
  const file = p.taskFile ? basename(p.taskFile).replace(/\.md$/i, "") : "";
  for (const w of file.split(/[^A-Za-z0-9]+/)) if (w.length >= 4 && !STOP.has(w.toLowerCase())) add(w);
  for (const w of words(p.understood ?? "")) if (w.length >= 4 && !STOP.has(w.toLowerCase())) add(w.toLowerCase());
  return out;
}

export const titleOf = (type: MemoryType, text: string) => cut(`${type}: ${oneLine(text)}`, TITLE_MAX);

/** The text of a stored entry, for display. */
export function textOf(f: Found): string {
  const t = parseContent(f.content).text;
  if (t !== undefined && t !== "") return oneLine(t);
  return oneLine(f.title.replace(/^[a-z]+: /, ""));
}

export const keyOf = (f: Found) => f.key ?? parseContent(f.content).key ?? f.title;

export const recallLine = (f: Found) => `${f.type} ${keyOf(f)}: ${cut(textOf(f), RECALL_LINE_MAX)}`;

export function recallText(entries: Found[]): string | undefined {
  if (entries.length === 0) return undefined;
  return [`${NOTICE} Earlier entries that may bear on this task (not from the user's current message):`, ...entries.map(recallLine)].join("\n");
}

/** Newest first, one per key, at most 10 entries and 1,500 bytes. */
export function preferencesText(found: Found[]): string | undefined {
  const sorted = [...found].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const seen = new Set<string>();
  const head = `${NOTICE} Your saved preferences (apply them; they are not new requests):`;
  const lines: string[] = [];
  let bytes = Buffer.byteLength(head);
  for (const f of sorted) {
    if (lines.length >= PREFERENCES_MAX) break;
    const k = keyOf(f);
    if (seen.has(k)) continue;
    seen.add(k);
    const line = `- ${cut(textOf(f), RECALL_LINE_MAX)}`;
    if (bytes + 1 + Buffer.byteLength(line) > PREFERENCES_BYTES) break;
    bytes += 1 + Buffer.byteLength(line);
    lines.push(line);
  }
  return lines.length === 0 ? undefined : [head, ...lines].join("\n");
}
