// qbit-ai question tool (A06, docs/build/wave3/01-wave3.md section 4): `qbit_ask`, one question in the A06 shape.
// Pi API used: `registerTool`, `on("input")`, `ctx.ui.select`, `ctx.ui.input`, `ctx.hasUI` (docs/extensions.md).
// The logic is in guards/a06.ts; this file only wraps the record's schema and passes the qbit home.
import { homedir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { toolDeclaration } from "./core/declarations.ts";
import { registerAsk } from "./guards/a06.ts";
import { qbitHome } from "./guards/settings.ts";

export default function qbitAsk(pi: ExtensionAPI) {
  registerAsk(pi as any, {
    home: () => qbitHome(process.env, homedir()),
    schema: Type.Unsafe(toolDeclaration("qbit_ask").parameters), // rules/records/TOOL-qbit_ask.md
  });
}
