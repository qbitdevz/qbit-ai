// qbit-ai core injection: appends the core rules and one mode paragraph to the system prompt options (not in a worker: R45).
// The text is rendered from the rule records (rules/records, extensions/core/render.ts) once per session.
// Pi API used: `before_agent_start` and the mutable `event.systemPromptOptions` (docs/extensions.md).
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { appendCore, resolveMode } from "./qbit-core-lib.ts";
import { loadRecordSet } from "./core/records.ts";
import { contextFor, renderCore } from "./core/render.ts";
import { presentTools } from "./core/tools.ts";
import { homeSettingsPath, loadSettings, qbitHome } from "./guards/settings.ts";

export default function qbitCore(pi: ExtensionAPI) {
  const rulesDir = resolve(fileURLToPath(new URL("../rules", import.meta.url)));
  const { mode, unknown } = resolveMode(process.env);
  let injection: string | undefined;
  let reported = false;
  // R45: a worker (QBIT_AI_CHILD=1) gets no core or mode paragraph; only `guards.R45: "off"` in the home settings lifts it.
  const isChild = process.env.QBIT_AI_CHILD === "1";
  const homeSettings = homeSettingsPath(qbitHome(process.env, homedir()));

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
      // Tools and modules are fixed for the session, so the text stays byte-identical (A11). Modules arrive with unit 3.
      injection = renderCore(records, contextFor({ host: "pi", tools: presentTools(pi as any, records), mode, rulesDir }));
    }
    appendCore(event.systemPromptOptions, injection);
  });
}
