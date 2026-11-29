// Pi wiring of memory and of the close declaration over structural types, so tests drive it with a fake `pi`
// (docs/build/memory/01-memory.md sections 5 to 8; docs/build/phase4/04-size-risk-close.md section 3.3). The schemas come from the caller
// (typebox lives in qbit-memory.ts). `qbit_close` replaced `qbit_remember`: the memory step of A07 is the `memory` field of the close.
// Pi API used: `on` (`session_start`, `input`, `tool_result`, `agent_before_settle`), `registerTool`, `sendMessage`.
import { toolDeclaration } from "../core/declarations.ts";
import { NO_FACTS, PARTIAL_AFTER, evaluateClose, partialBlocks, refusalText, type CloseBridge, type CloseFacts, type CloseRecord } from "../guards/a16.ts";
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
  schemas: { close: unknown; recall: unknown };
  /** The guards runner's side of the close (level, risk items, floor notices); missing means no guard checks, only the memory step. */
  close?: () => CloseBridge | undefined;
};

/** The descriptions of `qbit_close` and `qbit_recall`: rules/records/TOOL-qbit_close.md and TOOL-qbit_recall.md. */
export const CLOSE_DESCRIPTION = toolDeclaration("qbit_close").description;
export const RECALL_DESCRIPTION = toolDeclaration("qbit_recall").description;

export const SETTLE_NOTICE = `${NOTICE} This run wrote files. Before the final message, call qbit_close: the risk line (L01 items, or none with a reason), what you checked and did not, and what to remember (an empty list if nothing).`;
export const FINAL_REMINDER = `${NOTICE} The blocks above are printed for the user. Your final message has two parts and nothing else: Result (at most 2 lines of plain text, no headings or lists) and Next (1 line).`;
const OFF_TEXT = "Memory is off here (QBIT_MEMORY=off or a worker session). Nothing was saved.";

const text = (t: string, extra: Record<string, unknown> = {}) => ({ content: [{ type: "text" as const, text: t }], details: {}, ...extra });

export function registerMemory(pi: PiLike, opts: RegisterOptions): void {
  const env = opts.env ?? process.env;
  const child = env.QBIT_AI_CHILD === "1";
  const off = env.QBIT_MEMORY === "off" || child;

  let cwd = process.cwd();
  let unavailable: string | undefined;
  let printed = false;
  let declared: { rules: string[]; taskFile?: string } = { rules: [] };
  let wrote = false;
  let closed = false;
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

  /** The guards' facts for this close; a bridge that fails gives no facts (the memory step still runs). */
  const factsOf = (bridge: CloseBridge | undefined, ctx: any): { facts: CloseFacts; error?: string } => {
    try {
      return { facts: bridge?.facts(ctx) ?? NO_FACTS };
    } catch (e) {
      return { facts: NO_FACTS, error: (e as Error)?.message ?? "unexpected failure" };
    }
  };

  /** A record failure never changes what the close answers; it is returned as a marked line, or undefined. */
  const recordOf = (bridge: CloseBridge | undefined, ctx: any, r: CloseRecord): string | undefined => {
    try {
      bridge?.record(ctx, r);
      return undefined;
    } catch (e) {
      return `${NOTICE} The close could not be recorded for the guards (${(e as Error)?.message ?? "unexpected failure"}). What the close did is reported above.`;
    }
  };

  pi.registerTool({
    name: "qbit_close",
    label: "Close",
    description: CLOSE_DESCRIPTION,
    parameters: opts.schemas.close,
    async execute(_id: string, params: any, _signal: unknown, _onUpdate: unknown, ctx: any) {
      if (child) {
        closed = true;
        return text(OFF_TEXT);
      }
      try {
        seeCtx(ctx);
        const p = (params ?? {}) as Record<string, unknown>;
        const bridge = opts.close?.();
        const { facts, error: factsError } = factsOf(bridge, ctx);
        const factsLine = factsError === undefined ? undefined : `${NOTICE} The guard facts could not be read (${factsError}); the close guard rows were not checked.`;
        const ev = evaluateClose(p, facts);
        const items = Array.isArray(p.memory) ? p.memory : [];
        const memoryActive = !off && unavailable === undefined;
        const memoryRow = memoryActive ? service.check(p.memory) : undefined;
        const rows = [...ev.guardRows, ...(memoryRow ? [memoryRow] : [])];
        const partial = rows.length > 0 && facts.refusedInARow >= PARTIAL_AFTER;
        if (rows.length > 0 && !partial) {
          recordOf(bridge, ctx, { accepted: false, partial: false, rows, level: facts.level, checks: 0, memory: 0, factsError });
          return text([refusalText(rows), factsLine].filter(Boolean).join("\n"), { isError: true });
        }

        const lines = [...ev.blocks, ...(partial ? partialBlocks(rows) : [])];
        // R25 notices are for the model (a marked line each); the blocks above are for the user
        for (const n of ev.notices) lines.push(`${NOTICE} ${n.text}`);
        if (factsLine) lines.push(factsLine);
        let saved = 0;
        if (items.length > 0) {
          if (off) lines.push(OFF_TEXT);
          else if (unavailable !== undefined) lines.push(unavailableText(unavailable));
          else if (memoryRow === undefined) {
            const r = await service.remember(p.memory, declared);
            if (r.saved > 0 || r.unavailable !== undefined) lines.push(r.text);
            saved = r.saved;
          }
        }
        // Accepted: a close with a failed or refused memory step is still the close (the risk line was recorded); the nudge stops.
        closed = true;
        const recordLine = recordOf(bridge, ctx, { accepted: true, partial, rows: partial ? rows : [], level: facts.level, items: ev.risk?.items, checks: ev.checks, memory: saved, factsError, notices: ev.notices.map((n) => n.detail) });
        if (recordLine) lines.push(recordLine);
        // The blocks are for the user; the reminder is the last thing the model reads before its final message (recency, no always-loaded bytes).
        const out = text(lines.join("\n") || "Closed.", { details: { saved } });
        out.content.push({ type: "text" as const, text: FINAL_REMINDER });
        return out;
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
      closed = false;
      nudged = false;
    }
    return { action: "continue" as const };
  });

  pi.on("tool_result", async (event, ctx) => {
    if (child) return undefined;
    try {
      seeCtx(ctx);
      const tool = normaliseToolName(String(event?.toolName ?? ""));
      if ((tool === "write" || tool === "edit") && !event.isError) wrote = true;
      if (off || tool !== "qbit_declare" || event.isError) return undefined;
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

  // One continuation per user message when a run wrote files and did not close (a refused close is not a close). A worker gets none;
  // memory being off or unavailable does not hide the risk line, so it does not stop the nudge either.
  pi.on("agent_before_settle", (event) => {
    if (child || !wrote || closed || nudged) return undefined;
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
