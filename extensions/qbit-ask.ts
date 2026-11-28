// qbit-ai question tool (A06, docs/build/wave3/01-wave3.md section 4): `qbit_ask`, one question in the A06 shape.
// Pi API used: `registerTool`, `on("input")`, `ctx.ui.select`, `ctx.ui.input`, `ctx.hasUI` (docs/extensions.md).
// The logic is in guards/a06.ts; this file only builds the schema and passes the qbit home.
import { homedir } from "node:os";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { registerAsk } from "./guards/a06.ts";
import { qbitHome } from "./guards/settings.ts";

export default function qbitAsk(pi: ExtensionAPI) {
  registerAsk(pi as any, {
    home: () => qbitHome(process.env, homedir()),
    schema: Type.Object({
      question: Type.String({ minLength: 1, maxLength: 240, description: "one line, in business language" }),
      options: Type.Array(
        Type.Object({
          label: Type.String({ minLength: 1, maxLength: 60 }),
          consequence: Type.String({ minLength: 1, maxLength: 160, description: "what happens if this option is chosen, one line" }),
        }),
        { minItems: 2, maxItems: 3 },
      ),
      recommendation: Type.String({ description: "the label of the option you recommend" }),
      reason: Type.String({ minLength: 1, maxLength: 160, description: "why you recommend it, one line" }),
      cutoff: Type.Optional(Type.Boolean({ description: "true only for a worker that is at a cap or cut off" })),
    }),
  });
}
