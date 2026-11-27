// Build step 1 probe (docs/build/wave1/00-foundation.md section 5): records which tool names
// `tool_call` receives and how often `input` and `before_agent_start` fire. Writes JSON lines to
// the file named by QBIT_PROBE_LOG. Not part of qbit-ai; loaded only with `-e` for the check.
import { appendFileSync } from "node:fs";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function probe(pi: ExtensionAPI) {
  const file = process.env.QBIT_PROBE_LOG;
  const log = (event: string, data: Record<string, unknown> = {}) => {
    if (file) appendFileSync(file, JSON.stringify({ ts: Date.now(), event, ...data }) + "\n");
  };
  pi.on("session_start", (_e, ctx) => log("session_start", { mode: ctx.mode, hasUI: ctx.hasUI }));
  pi.on("input", (e: any) => {
    log("input", { source: e.source, text: String(e.text ?? "").slice(0, 60) });
    return { action: "continue" } as any;
  });
  pi.on("before_agent_start", () => log("before_agent_start"));
  pi.on("tool_call", (e: any) =>
    log("tool_call", { toolName: e.toolName, inputKeys: Object.keys(e.input ?? e.args ?? {}) }));
  pi.on("tool_result", (e: any) => log("tool_result", { toolName: e.toolName }));
  pi.on("agent_end", () => log("agent_end"));
}
