// qbit-ai core injection: appends the core rules and one mode paragraph to the system prompt options (not in a worker: R45).
// The text is rendered from the rule records (rules/records, extensions/core/render.ts) once per session.
// Pi API used: `before_agent_start` and the mutable `event.systemPromptOptions` (docs/extensions.md).
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { appendCore, resolveMode } from "./qbit-core-lib.ts";
import { loadRecordSet } from "./core/records.ts";
import { moduleSkillPaths, modulesFor } from "./core/modules.ts";
import { contextFor, renderCore } from "./core/render.ts";
import { presentTools } from "./core/tools.ts";
import { homeSettingsPath, loadSettings, qbitHome } from "./guards/settings.ts";

export default function qbitCore(pi: ExtensionAPI) {
  const rulesDir = resolve(fileURLToPath(new URL("../rules", import.meta.url)));
  const env = { ...process.env };
  const { mode, unknown } = resolveMode(process.env);
  let injection: string | undefined;
  // The optional modules, resolved at each session start from the settings and the project folder, then fixed for that session (A11).
  // The guards runner resolves them at the same moment, so the core and the guards agree.
  let modules: ReadonlySet<string> | undefined;
  const modulesAt = (cwd: string | undefined): ReadonlySet<string> => (modules ??= modulesFor(cwd ?? process.cwd(), env, homedir()).modules);
  let reported = false;
  // R45: a worker (QBIT_AI_CHILD=1) gets no core or mode paragraph; only `guards.R45: "off"` in the home settings lifts it.
  const isChild = process.env.QBIT_AI_CHILD === "1";
  const homeSettings = homeSettingsPath(qbitHome(process.env, homedir()));

  // A new session forgets the last one's module and core: a bcdd/ folder made since is seen now, not at the next process.
  pi.on("session_start", (_event: any, ctx: any) => {
    modules = undefined;
    injection = undefined;
    modulesAt(ctx?.cwd);
  });

  // A module that is on brings its skill; nothing is listed for a project without it.
  pi.on("resources_discover", (event: any, ctx: any) => {
    const skillPaths = moduleSkillPaths(modulesAt(ctx?.cwd ?? event?.cwd));
    return skillPaths.length > 0 ? { skillPaths } : undefined;
  });

  pi.on("before_agent_start", (event, ctx) => {
    if (isChild && loadSettings(homeSettings, "").settings.guards.R45 !== "off") return;
    if (unknown !== undefined && !reported) {
      reported = true;
      const message = `qbit-ai: unknown QBIT_MODE "${unknown}", using organic`;
      if (ctx.hasUI) ctx.ui.notify(message, "warning");
      else console.error(message);
    }
    if (injection === undefined) {
      const records = loadRecordSet(rulesDir);
      // Tools and modules are fixed for the session, so the text stays byte-identical (A11).
      injection = renderCore(records, contextFor({ host: "pi", tools: presentTools(pi as any, records), modules: new Set(modulesAt((ctx as any)?.cwd)), mode, rulesDir }));
    }
    appendCore(event.systemPromptOptions, injection);
  });
}
