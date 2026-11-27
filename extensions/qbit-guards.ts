// qbit-ai guards: the only module of the guard foundation that touches Pi (docs/build/wave1/00-foundation.md).
// Pi API used: `session_start`, `tool_call`, `tool_result`, `ctx.hasUI`, `ctx.ui` (docs/extensions.md).
// The logic lives in guards/runner.ts; pieces 1 to 5 add their guards in guards/registry.ts.
import { homedir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { createGuards } from "./guards/runner.ts";

export default function qbitGuards(pi: ExtensionAPI) {
  const guards = createGuards({ userHome: homedir() });

  pi.on("session_start", (event, ctx) => guards.sessionStart(event, ctx as any));
  pi.on("tool_call", (event, ctx) => guards.toolCall(event as any, ctx as any));
  pi.on("tool_result", (event, ctx) => guards.toolResult(event as any, ctx as any));
}
