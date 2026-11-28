// qbit-ai delegation: the five subagent tools over qbit-ai's own runner (D21; docs/build/delegation/01-runner.md).
// Pi API used: `registerTool` (docs/extensions.md). The wiring is in delegation/register.ts; a worker process registers nothing.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { toolDeclaration } from "./core/declarations.ts";
import { registerDelegation } from "./delegation/register.ts";

export default function qbitDelegation(pi: ExtensionAPI) {
  registerDelegation(pi, {
    // rules/records/TOOL-subagent_*.md
    schemas: {
      run: Type.Unsafe(toolDeclaration("subagent_run").parameters),
      cont: Type.Unsafe(toolDeclaration("subagent_continue").parameters),
      status: Type.Unsafe(toolDeclaration("subagent_status").parameters),
      result: Type.Unsafe(toolDeclaration("subagent_result").parameters),
      cancel: Type.Unsafe(toolDeclaration("subagent_cancel").parameters),
    },
  });
}
