// qbit-ai memory (D24, D33): the Pi extension. Storage is Engram behind the small interface of memory/types.ts.
// Pi API used: `registerTool`, `sendMessage`, `on` (`session_start`, `input`, `tool_result`, `agent_before_settle`).
// The logic is in memory/register.ts and memory/service.ts (docs/build/memory/01-memory.md).
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { StringEnum } from "@earendil-works/pi-ai";
import { Type } from "typebox";
import { createEngramStore } from "./memory/engram.ts";
import { resolveProject } from "./memory/format.ts";
import { gitTopLevel } from "./memory/git.ts";
import { registerMemory } from "./memory/register.ts";
import { MEMORY_TYPES } from "./memory/types.ts";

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
    schemas: {
      remember: Type.Object({
        items: Type.Array(
          Type.Object({
            type: StringEnum(MEMORY_TYPES as unknown as readonly string[]),
            text: Type.String({ description: "a correction starts with the rule ID it concerns, e.g. R19" }),
            topic: Type.Optional(Type.String({ description: "short name to update an earlier entry" })),
          }),
          { description: "empty when there is nothing to remember; at most 2" },
        ),
      }),
      recall: Type.Object({ query: Type.String({ minLength: 1, description: "a few words to look up" }) }),
    },
  });
}
