// Pi wiring of memory over structural types, so tests drive it with a fake `pi`
// (docs/build/memory/01-memory.md sections 5 to 8). The schemas come from the caller (typebox lives in qbit-memory.ts).
// Pi API used: `on` (`session_start`, `input`, `tool_result`, `agent_before_settle`), `registerTool`, `sendMessage`.
import { normaliseToolName } from "../guards/tools.ts";
import { NOTICE } from "./format.ts";
import { createMemoryService, unavailableText } from "./service.ts";
import type { MemoryStore } from "./types.ts";

type Handler = (event: any, ctx: any) => unknown;
export type PiLike = {
  on(name: string, handler: Handler): unknown;
  registerTool(tool: any): unknown;
  sendMessage(message: { customType: string; content: string; display: boolean }, options: { deliverAs: "nextTurn" }): unknown;
};

export type RegisterOptions = {
  store: MemoryStore;
  env?: Record<string, string | undefined>;
  /** The project name for a working folder. */
  project: (cwd: string) => string | Promise<string>;
  now?: () => Date;
  schemas: { remember: unknown; recall: unknown };
};

export const REMEMBER_DESCRIPTION =
  "At task close, before the closing report, record what to remember. items: an empty list when there is nothing, else at most 2, each a preference of the user, a decision (with its reason and where its document is) or a correction the user made (its text starts with the rule ID or table row it concerns, e.g. 'R19 ...'). Never explanations, requests, status or secrets. topic (optional): a short name to update an earlier entry, as printed in a recall. The result is the Memory line to copy into the report.";
export const RECALL_DESCRIPTION =
  "Look up saved memory by a few words (for example two rule IDs to find a saved conflict answer). Returns at most 3 one-line entries.";

export const SETTLE_NOTICE = `${NOTICE} This run wrote files. Before the closing report, call qbit_remember: an empty list if there is nothing to remember, else at most 2 items (preference, decision, correction).`;
const OFF_TEXT = "Memory is off here (QBIT_MEMORY=off or a worker session). Nothing was saved; write no Memory line.";

const text = (t: string, extra: Record<string, unknown> = {}) => ({ content: [{ type: "text" as const, text: t }], details: {}, ...extra });

export function registerMemory(pi: PiLike, opts: RegisterOptions): void {
  const env = opts.env ?? process.env;
  const off = env.QBIT_MEMORY === "off" || env.QBIT_AI_CHILD === "1";

  let cwd = process.cwd();
  let unavailable: string | undefined;
  let printed = false;
  let declared: { rules: string[]; taskFile?: string } = { rules: [] };
  let wrote = false;
  let remembered = false;
  let nudged = false;

  const service = createMemoryService({
    store: opts.store,
    project: () => opts.project(cwd),
    now: opts.now,
    onUnavailable: (reason) => {
      unavailable = reason;
    },
    onAvailable: () => {
      unavailable = undefined;
    },
  });

  const seeCtx = (ctx: any) => {
    if (typeof ctx?.cwd === "string" && ctx.cwd !== "") cwd = ctx.cwd;
  };

  pi.registerTool({
    name: "qbit_remember",
    label: "Remember",
    description: REMEMBER_DESCRIPTION,
    parameters: opts.schemas.remember,
    async execute(_id: string, params: any, _signal: unknown, _onUpdate: unknown, ctx: any) {
      if (off) {
        remembered = true;
        return text(OFF_TEXT);
      }
      if (unavailable !== undefined) return text(unavailableText(unavailable));
      try {
        seeCtx(ctx);
        const r = await service.remember(params?.items, declared);
        // Handled only when something was saved or the list was legitimately empty; a refusal or a store failure is not.
        if (!r.refused && r.unavailable === undefined) remembered = true;
        return text(r.text, { details: { saved: r.saved }, ...(r.refused ? { isError: true } : {}) });
      } catch (e) {
        return text(unavailableText((e as Error)?.message ?? "unexpected failure"));
      }
    },
  });

  pi.registerTool({
    name: "qbit_recall",
    label: "Recall",
    description: RECALL_DESCRIPTION,
    parameters: opts.schemas.recall,
    async execute(_id: string, params: any, _signal: unknown, _onUpdate: unknown, ctx: any) {
      if (off) return text(OFF_TEXT);
      if (unavailable !== undefined) return text(`Memory is not available (${unavailable}).`);
      try {
        seeCtx(ctx);
        return text(await service.lookup(params?.query));
      } catch (e) {
        return text(`Memory is not available (${(e as Error)?.message ?? "unexpected failure"}).`);
      }
    },
  });

  pi.on("session_start", async (event, ctx) => {
    if (off) return;
    try {
      seeCtx(ctx);
      if (event?.reason !== "startup" && event?.reason !== "new") return;
      const r = await service.preferences();
      if (r.unavailable !== undefined) {
        if (!printed) {
          printed = true;
          const line = `qbit memory: ${r.unavailable}; memory is off for this session.`;
          if (ctx?.hasUI) ctx.ui.notify(line, "warning");
          else console.error(line);
        }
        return;
      }
      if (r.text) pi.sendMessage({ customType: "qbit-memory", content: r.text, display: false }, { deliverAs: "nextTurn" });
    } catch {
      // memory never breaks a session start
    }
  });

  pi.on("input", (event) => {
    if (event?.source !== "extension") {
      wrote = false;
      remembered = false;
      nudged = false;
    }
    return { action: "continue" as const };
  });

  pi.on("tool_result", async (event, ctx) => {
    if (off) return undefined;
    try {
      seeCtx(ctx);
      const tool = normaliseToolName(String(event?.toolName ?? ""));
      if ((tool === "write" || tool === "edit") && !event.isError) wrote = true;
      if (tool !== "qbit_declare" || event.isError) return undefined;
      const input = (event.input ?? {}) as Record<string, unknown>;
      const d = (event.details as { declaration?: { level?: string; rulesAtStake?: string[]; taskFile?: string } } | undefined)?.declaration;
      const rules = (d?.rulesAtStake ?? (Array.isArray(input.rulesAtStake) ? (input.rulesAtStake as string[]) : [])).filter((r) => typeof r === "string");
      const taskFile = d?.taskFile ?? (typeof input.taskFile === "string" ? input.taskFile : undefined);
      declared = { rules, taskFile };
      if (unavailable !== undefined) return undefined;
      const recall = await service.recall({
        level: d?.level ?? String(input.level ?? "Routine"),
        rules,
        taskFile,
        understood: typeof input.understood === "string" ? input.understood : "",
      });
      return recall ? { content: [...(event.content ?? []), { type: "text", text: recall }] } : undefined;
    } catch {
      return undefined;
    }
  });

  pi.on("agent_before_settle", (event) => {
    if (off || unavailable !== undefined || !wrote || remembered || nudged) return undefined;
    nudged = true;
    return {
      entries: [
        ...(event?.entries ?? []),
        { type: "custom_message", customType: "qbit-memory", content: SETTLE_NOTICE, display: false },
      ],
      continue: true,
    };
  });
}
