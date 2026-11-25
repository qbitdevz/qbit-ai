// qbit-ai core injection: appends the core rules and one mode paragraph to the system prompt options.
// Pi API used: `before_agent_start` and the mutable `event.systemPromptOptions` (docs/extensions.md).
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { appendCore, buildInjection, personalRulesPath, resolveMode } from "./qbit-core-lib.ts";

export default function qbitCore(pi: ExtensionAPI) {
  const rulesDir = resolve(fileURLToPath(new URL("../rules", import.meta.url)));
  const { mode, unknown } = resolveMode(process.env);
  let injection: string | undefined;
  let reported = false;

  pi.on("before_agent_start", (event, ctx) => {
    if (unknown !== undefined && !reported) {
      reported = true;
      const message = `qbit-ai: unknown QBIT_MODE "${unknown}", using organic`;
      if (ctx.hasUI) ctx.ui.notify(message, "warning");
      else console.error(message);
    }
    injection ??= buildInjection({
      rulesDir,
      personalPath: personalRulesPath(process.env, homedir()),
      mode,
    });
    appendCore(event.systemPromptOptions, injection);
  });
}
