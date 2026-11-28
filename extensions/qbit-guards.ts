// qbit-ai guards: the only module of the guard foundation that touches Pi (docs/build/wave1/00-foundation.md).
// Pi API used: `session_start`, `session_tree`, `input`, `tool_call`, `tool_result`, `agent_before_settle` (R35), `registerTool`, `appendEntry`,
// `ctx.hasUI`, `ctx.ui`, `ctx.sessionManager.getBranch()` (docs/extensions.md).
// The logic lives in guards/runner.ts; pieces 1 to 5 add their guards in guards/registry.ts.
import { homedir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { StringEnum } from "@earendil-works/pi-ai";
import { Type } from "typebox";
import { DECLARE_DESCRIPTION, INTERFACES, LEVELS } from "./guards/a14.ts";
import { createGuards } from "./guards/runner.ts";
import { qbitHome } from "./guards/settings.ts";
import { registerReview } from "./review/command.ts";
import { sharedSource } from "./delegation/state.ts";

export default function qbitGuards(pi: ExtensionAPI) {
  const guards = createGuards({
    userHome: homedir(),
    appendEntry: (type, data) => pi.appendEntry(type, data),
    delegation: sharedSource, // R09, A08: the runner of qbit-delegation.ts
    markNotices: true, // A09: every appended notice starts with the harness prefix
  });
  // The D32 review (docs/build/review/01-review.md): `registerCommand`, `sendUserMessage`.
  const review = registerReview(pi, {
    home: () => qbitHome(process.env, homedir()),
    isChild: () => process.env.QBIT_AI_CHILD === "1",
  });

  pi.on("session_start", async (event, ctx) => {
    await guards.sessionStart(event, ctx as any);
    review.sessionStart(ctx as any);
  });
  pi.on("session_tree", (_event, ctx) => guards.rebuildState(ctx as any));
  pi.on("input", (event) => {
    guards.input(event as any);
    return { action: "continue" as const };
  });
  pi.on("tool_call", (event, ctx) => guards.toolCall(event as any, ctx as any));
  pi.on("tool_result", (event, ctx) => guards.toolResult(event as any, ctx as any));
  // R35: one notice, in the continuation memory may already have requested (qbit-memory.ts loads first).
  pi.on("agent_before_settle", (event, ctx) => guards.settle(event as any, ctx as any) as any);

  pi.registerTool({
    name: "qbit_declare",
    label: "Declare",
    description: DECLARE_DESCRIPTION,
    parameters: Type.Object({
      understood: Type.String({ minLength: 1 }),
      assumed: Type.String({ description: '"nothing" when nothing is assumed' }),
      level: StringEnum(LEVELS as unknown as readonly string[]),
      rulesAtStake: Type.Array(Type.String(), { description: "RN-nn ids; empty means none" }),
      interface: StringEnum(INTERFACES as unknown as readonly string[]),
      taskFile: Type.Optional(Type.String({ description: "project-relative path under odd/tasks/ ending in .md; required unless Routine" })),
      reason: Type.String({ description: "the reason for the level; may be empty only at Routine" }),
    }),
    async execute(_id, params, _signal, _onUpdate, ctx) {
      return (await guards.declare(params as any, ctx as any)) as any;
    },
  });
}
