// F0: the settings files are edited by the user, not the agent (00-foundation.md section 3). Pure.
import { samePath, type Platform } from "./tools.ts";
import type { GuardDef } from "./types.ts";

export const F0_REASON =
  "F0 Settings files are edited by the user, not the agent. Tell the user the exact change to make.";

export function makeF0(settingsPaths: string[], platform: Platform = process.platform): GuardDef {
  return {
    id: "F0",
    run: (g) => {
      if (g.tool !== "write" && g.tool !== "edit") return { kind: "allow" };
      const hit = g.paths.some((p) => settingsPaths.some((s) => samePath(p, s, platform)));
      return hit ? { kind: "deny", id: "F0", reason: F0_REASON, detail: "settings file" } : { kind: "allow" };
    },
  };
}
