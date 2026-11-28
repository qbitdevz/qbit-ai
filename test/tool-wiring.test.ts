// Phase 4 unit 1b: the five extension files register every qbit tool with the description and the parameters of its record,
// the parameters wrapped with `Type.Unsafe` (the spike of docs/build/phase4/01-rule-records.md 11.1).
// The package has no dependencies, so `typebox` is replaced here by a stand-in whose `Unsafe` marks the schema it wraps.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { register } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadRecordSet } from "../extensions/core/records.ts";
import { renderTool } from "../extensions/core/render.ts";

const hooks = `
export async function resolve(specifier, context, next) {
  if (specifier === "typebox") return { url: "data:text/javascript," + encodeURIComponent("export const Type = { Unsafe: (schema) => ({ ...schema, __unsafe: true }) };"), shortCircuit: true };
  if (specifier === "@earendil-works/pi-ai") return { url: "data:text/javascript," + encodeURIComponent("export const StringEnum = () => { throw new Error('StringEnum is not used any more'); };"), shortCircuit: true };
  return next(specifier, context);
}`;
register("data:text/javascript," + encodeURIComponent(hooks));

const root = resolve(import.meta.dirname, "..");
const set = loadRecordSet(join(root, "rules"));
process.env.QBIT_HOME = mkdtempSync(join(tmpdir(), "qbit-wiring-"));
delete process.env.QBIT_AI_CHILD;

const FILES: [string, string[]][] = [
  ["qbit-guards.ts", ["qbit_declare"]],
  ["qbit-ask.ts", ["qbit_ask"]],
  ["qbit-memory.ts", ["qbit_remember", "qbit_recall"]],
  ["qbit-delegation.ts", ["subagent_run", "subagent_continue", "subagent_status", "subagent_result", "subagent_cancel"]],
];

for (const [file, names] of FILES) {
  test(`TW-1 ${file} registers ${names.join(", ")} from their records, parameters wrapped with Type.Unsafe`, async () => {
    const tools = new Map<string, any>();
    const pi: any = new Proxy({}, {
      get: (_t, key) => (key === "registerTool" ? (t: any) => tools.set(t.name, t) : () => undefined),
    });
    const mod = await import(pathToFileURL(join(root, "extensions", file)).href);
    mod.default(pi);
    assert.deepEqual([...tools.keys()].sort(), [...names].sort());
    for (const [name, tool] of tools) {
      const rec = renderTool(set, name);
      assert.equal(tool.description, rec.description, name);
      assert.equal(tool.parameters.__unsafe, true, `${name}: parameters are not wrapped with Type.Unsafe`);
      const { __unsafe, ...plain } = tool.parameters;
      assert.deepEqual(plain, rec.parameters, name);
    }
  });
}
