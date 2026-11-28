// qbit-ai memory (D24, D33): the Pi extension. Storage is Engram behind the small interface of memory/types.ts.
// Pi API used: `registerTool`, `sendMessage`, `on` (`session_start`, `input`, `tool_result`, `agent_before_settle`).
// The logic is in memory/register.ts and memory/service.ts (docs/build/memory/01-memory.md).
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { toolDeclaration } from "./core/declarations.ts";
import { createEngramStore } from "./memory/engram.ts";
import { resolveProject } from "./memory/format.ts";
import { gitTopLevel } from "./memory/git.ts";
import { registerMemory } from "./memory/register.ts";
import { sharedCloseBridge } from "./guards/a16.ts";

export default function qbitMemory(pi: ExtensionAPI) {
  const projects = new Map<string, string>();
  registerMemory(pi as any, {
    store: createEngramStore({ bin: process.env.QBIT_ENGRAM_BIN || "engram" }),
    project: async (cwd) => {
      let name = projects.get(cwd);
      if (name === undefined) {
        const root = await gitTopLevel(cwd);
        name = resolveProject(cwd, () => root);
        projects.set(cwd, name);
      }
      return name;
    },
    // the close step reads the guards' facts through a global slot (guards/a16.ts)
    close: sharedCloseBridge,
    // rules/records/TOOL-qbit_close.md and TOOL-qbit_recall.md
    schemas: {
      close: Type.Unsafe(toolDeclaration("qbit_close").parameters),
      recall: Type.Unsafe(toolDeclaration("qbit_recall").parameters),
    },
  });
}
