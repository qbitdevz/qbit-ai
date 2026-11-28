// qbit-ai delegation: the five subagent tools over qbit-ai's own runner (D21; docs/build/delegation/01-runner.md).
// Pi API used: `registerTool` (docs/extensions.md). The wiring is in delegation/register.ts; a worker process registers nothing.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { registerDelegation } from "./delegation/register.ts";

export default function qbitDelegation(pi: ExtensionAPI) {
  registerDelegation(pi, {
    schemas: {
      run: Type.Object({
        agent: Type.String({ description: "explore, worker, verify or review" }),
        task: Type.String({ description: "what to do, self-contained" }),
        spec: Type.Optional(Type.String({ description: "task file reference: odd/tasks/<feature>.md, T<k>, S<n>" })),
        surfaces: Type.Optional(Type.Array(Type.String(), { description: "worker only: narrow files or folders it may write" })),
        skills: Type.Optional(Type.Array(Type.String(), { description: "paths of skills the worker may read" })),
        background: Type.Optional(Type.Boolean({ description: "return at once; read the report with subagent_result" })),
        requested: Type.Optional(Type.Boolean({ description: "review only: true when the user asked for a review" })),
      }),
      cont: Type.Object({ id: Type.String(), message: Type.Optional(Type.String()) }),
      status: Type.Object({ id: Type.Optional(Type.String()) }),
      result: Type.Object({ id: Type.String() }),
      cancel: Type.Object({ id: Type.String() }),
    },
  });
}
