// Phase 4 unit 1b: tool records (docs/build/phase4/01-rule-records.md section 3.1, test 10).
// Every qbit tool's description and parameter schema is read from rules/records/TOOL-<name>.md; the code keeps only the name
// and the behavior. The schemas must stay what they were: `tool-schemas-before.json` is the JSON of the previous `Type.*`
// definitions (generated with typebox 1.3.27 from main 61dad6f, before this unit); a later unit that changes a schema updates it
// with its reason. Unit 4 did: `qbit_declare` gained the optional `risk`, and `qbit_close` (new) replaced `qbit_remember`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { loadRecordSet, parseRecord } from "../extensions/core/records.ts";
import { renderTool, toolRecordNames } from "../extensions/core/render.ts";
import { toolDeclaration } from "../extensions/core/declarations.ts";
import { DECLARE_DESCRIPTION } from "../extensions/guards/a14.ts";
import { ASK_DESCRIPTION, registerAsk } from "../extensions/guards/a06.ts";
import { CLOSE_DESCRIPTION, RECALL_DESCRIPTION, registerMemory } from "../extensions/memory/register.ts";
import { registerDelegation } from "../extensions/delegation/register.ts";
import { registeredToolNames } from "../scripts/measure-context.mjs";

const root = resolve(import.meta.dirname, "..");
const set = loadRecordSet(join(root, "rules"));
const before = JSON.parse(readFileSync(join(import.meta.dirname, "tool-schemas-before.json"), "utf8")) as Record<string, any>;
const NAMES = ["qbit_declare", "qbit_ask", "qbit_close", "qbit_recall", "subagent_run", "subagent_continue", "subagent_status", "subagent_result", "subagent_cancel"];

const TOOL = `---
id: TOOL-x_tool
kind: both
layer: tool
order: 1
---
## description
Does a thing.
## parameters
\`\`\`json
{ "type": "object", "properties": { "a": { "type": "string" } } }
\`\`\`
`;

const delegation = () => {
  const seen = new Map<string, any>();
  registerDelegation(
    { registerTool: (t) => seen.set(t.name, t), on: () => {} },
    { env: { QBIT_HOME: "x" }, home: join(root, ".qbit-none"), packageRoot: root, spawn: () => { throw new Error("no worker"); } },
  );
  return seen;
};

// ---- records

test("TR-1 there is one tool record per registered tool, and no other", () => {
  assert.deepEqual([...toolRecordNames(set)].sort(), [...NAMES].sort());
  assert.deepEqual([...registeredToolNames(root)].sort(), [...NAMES].sort(), "a tool is registered without a record (or the reverse)");
});

test("TR-1 a tool record needs a description and a parameters block of valid JSON that is an object schema", () => {
  const r = parseRecord(TOOL, "TOOL-x_tool.md");
  assert.equal(r.layer, "tool");
  assert.throws(() => parseRecord(TOOL.replace("## description\nDoes a thing.\n", ""), "TOOL-x_tool.md"), /description/);
  assert.throws(() => parseRecord(TOOL.replace(/## parameters[\s\S]*$/, ""), "TOOL-x_tool.md"), /parameters/);
  assert.throws(() => parseRecord(TOOL.replace('"type": "object", ', ""), "TOOL-x_tool.md"), /object schema/);
  assert.throws(() => parseRecord(TOOL.replace('{ "type"', "{ type"), "TOOL-x_tool.md"), /JSON/);
});

test("TR-2 renderTool gives the description with snippets expanded, and the parameters as plain data", () => {
  for (const name of NAMES) {
    const t = renderTool(set, name);
    assert.ok(t.description.length > 0, name);
    assert.doesNotMatch(t.description, /\{\{/, name);
    assert.equal(t.parameters.type, "object", name);
  }
  assert.throws(() => renderTool(set, "qbit_nothing"), /no tool record/);
});

test("TR-2 the subagent_run description shows the Spec example from the snippet, written once", () => {
  const example = set.snippets["spec-example"];
  assert.ok(renderTool(set, "subagent_run").description.includes(example));
  for (const r of set.records) for (const [name, text] of r.sections) if (text.includes(example)) assert.fail(`${r.id} ${name} repeats the Spec example`);
});

// ---- the code takes its text from the records

test("TR-3 the descriptions the extensions register are the records' descriptions", () => {
  const rec = (n: string) => renderTool(set, n).description;
  assert.equal(DECLARE_DESCRIPTION, rec("qbit_declare"));
  assert.equal(ASK_DESCRIPTION, rec("qbit_ask"));
  assert.equal(CLOSE_DESCRIPTION, rec("qbit_close"));
  assert.equal(RECALL_DESCRIPTION, rec("qbit_recall"));
  const seen = delegation();
  assert.deepEqual([...seen.keys()].sort(), NAMES.filter((n) => n.startsWith("subagent_")).sort());
  for (const [name, tool] of seen) assert.equal(tool.description, rec(name), name);
  const ask: any[] = [];
  registerAsk({ registerTool: (t) => ask.push(t), on: () => {} }, { schema: {}, home: () => "x" });
  assert.equal(ask[0].description, rec("qbit_ask"));
  const mem: any[] = [];
  registerMemory({ registerTool: (t) => mem.push(t), on: () => {}, sendMessage: () => {} }, { store: {} as any, project: () => "p", schemas: { close: {}, recall: {} } });
  assert.deepEqual(mem.map((t) => [t.name, t.description]), [["qbit_close", rec("qbit_close")], ["qbit_recall", rec("qbit_recall")]]);
});

test("TR-3 without schemas from the caller the delegation tools take the records' parameters", () => {
  for (const [name, tool] of delegation()) assert.deepEqual(tool.parameters, toolDeclaration(name).parameters, name);
});

// ---- the schemas stay what they were

test("TR-4 each record's parameters are the previous Type.* schema, key for key", () => {
  assert.deepEqual(Object.keys(before).sort(), [...NAMES].sort());
  for (const name of NAMES) {
    assert.equal(JSON.stringify(renderTool(set, name).parameters), JSON.stringify(before[name]), `${name}: the schema differs from the previous one`);
  }
});

type Schema = Record<string, any>;
/** The subset of JSON Schema the shapes in use need (what typebox's checker enforces for them). */
function valid(schema: Schema, v: unknown): boolean {
  switch (schema.type) {
    case "string":
      if (typeof v !== "string") return false;
      if (schema.enum && !schema.enum.includes(v)) return false;
      if (schema.minLength !== undefined && v.length < schema.minLength) return false;
      return schema.maxLength === undefined || v.length <= schema.maxLength;
    case "boolean": return typeof v === "boolean";
    case "integer": return Number.isInteger(v) && (schema.minimum === undefined || (v as number) >= schema.minimum) && (schema.maximum === undefined || (v as number) <= schema.maximum);
    case "array":
      if (!Array.isArray(v)) return false;
      if (schema.minItems !== undefined && v.length < schema.minItems) return false;
      if (schema.maxItems !== undefined && v.length > schema.maxItems) return false;
      return v.every((x) => valid(schema.items, x));
    case "object": {
      if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
      const o = v as Record<string, unknown>;
      if ((schema.required ?? []).some((k: string) => !(k in o))) return false;
      return Object.entries(schema.properties ?? {}).every(([k, s]) => !(k in o) || o[k] === undefined || valid(s as Schema, o[k]));
    }
    default: throw new Error(`validator: ${schema.type}`);
  }
}

const OPTION = { label: "A", consequence: "does a" };
const ASK = { question: "q?", options: [OPTION, { label: "B", consequence: "does b" }], recommendation: "A", reason: "because" };
const DECLARE = { understood: "u", assumed: "nothing", level: "Routine", rulesAtStake: [], interface: "none", reason: "" };
/** [tool, input, expected verdict]. Each verdict was read off the previous Type.* definition. */
const CASES: [string, unknown, boolean][] = [
  ["qbit_declare", DECLARE, true],
  ["qbit_declare", { ...DECLARE, level: "Sensitive", taskFile: "odd/tasks/x.md", rulesAtStake: ["RN-01"], interface: "new screen" }, true],
  ["qbit_declare", { ...DECLARE, understood: "" }, false],
  ["qbit_declare", { ...DECLARE, level: "routine" }, false],
  ["qbit_declare", { ...DECLARE, interface: "screen" }, false],
  ["qbit_declare", { ...DECLARE, rulesAtStake: "RN-01" }, false],
  ["qbit_declare", { ...DECLARE, rulesAtStake: [1] }, false],
  ["qbit_declare", { ...DECLARE, taskFile: 3 }, false],
  ["qbit_declare", { understood: "u", assumed: "a", level: "Routine", rulesAtStake: [], interface: "none" }, false],
  ["qbit_declare", "text", false],
  ["qbit_declare", { ...DECLARE, level: "Sensitive", taskFile: "odd/tasks/x.md", risk: [1, 5] }, true],
  ["qbit_declare", { ...DECLARE, risk: [] }, true],
  ["qbit_declare", { ...DECLARE, risk: "1" }, false],
  ["qbit_declare", { ...DECLARE, risk: ["1"] }, false],
  ["qbit_declare", { ...DECLARE, risk: [1.5] }, false],
  ["qbit_ask", ASK, true],
  ["qbit_ask", { ...ASK, options: [OPTION, OPTION, OPTION], cutoff: true }, true],
  ["qbit_ask", { ...ASK, question: "" }, false],
  ["qbit_ask", { ...ASK, question: "x".repeat(241) }, false],
  ["qbit_ask", { ...ASK, question: "x".repeat(240) }, true],
  ["qbit_ask", { ...ASK, options: [OPTION] }, false],
  ["qbit_ask", { ...ASK, options: [OPTION, OPTION, OPTION, OPTION] }, false],
  ["qbit_ask", { ...ASK, options: [OPTION, { label: "B" }] }, false],
  ["qbit_ask", { ...ASK, options: [OPTION, { label: "x".repeat(61), consequence: "c" }] }, false],
  ["qbit_ask", { ...ASK, options: [OPTION, { label: "B", consequence: "x".repeat(161) }] }, false],
  ["qbit_ask", { ...ASK, reason: "" }, false],
  ["qbit_ask", { ...ASK, reason: "x".repeat(161) }, false],
  ["qbit_ask", { ...ASK, cutoff: "yes" }, false],
  ["qbit_ask", { question: ASK.question, options: ASK.options, reason: ASK.reason }, false],
  ["qbit_close", { memory: [] }, true],
  ["qbit_close", { memory: [{ type: "decision", text: "t" }, { type: "correction", text: "R19 x", topic: "k" }] }, true],
  ["qbit_close", { memory: [], risk: { items: [1, 5], reason: "CI and data" }, checks: ["npm test: pass"], notChecked: ["lint"], extras: "none" }, true],
  ["qbit_close", { memory: [], risk: { items: [], reason: "r" } }, true],
  ["qbit_close", { memory: [{ type: "note", text: "t" }] }, false],
  ["qbit_close", { memory: [{ type: "decision" }] }, false],
  ["qbit_close", { memory: [{ type: "decision", text: "t", topic: 1 }] }, false],
  ["qbit_close", { memory: [], risk: { items: "1", reason: "r" } }, false],
  ["qbit_close", { memory: [], risk: { items: ["1"], reason: "r" } }, false],
  ["qbit_close", { memory: [], checks: [{ command: "x", result: "pass" }] }, false],
  ["qbit_close", { memory: [], notChecked: "lint" }, false],
  ["qbit_close", { memory: [], extras: 3 }, false],
  ["qbit_close", { items: [] }, false],
  ["qbit_close", {}, false],
  ["qbit_recall", { query: "R19 R02" }, true],
  ["qbit_recall", { query: "" }, false],
  ["qbit_recall", {}, false],
  ["subagent_run", { agent: "explore", task: "look" }, true],
  ["subagent_run", { agent: "worker", task: "t", spec: "s", surfaces: ["a/"], skills: ["p"], background: true, requested: false }, true],
  ["subagent_run", { agent: "worker" }, false],
  ["subagent_run", { agent: 1, task: "t" }, false],
  ["subagent_run", { agent: "worker", task: "t", surfaces: "a/" }, false],
  ["subagent_run", { agent: "worker", task: "t", background: "yes" }, false],
  ["subagent_continue", { id: "r1" }, true],
  ["subagent_continue", { id: "r1", message: "go on" }, true],
  ["subagent_continue", { message: "go on" }, false],
  ["subagent_continue", { id: "r1", message: 5 }, false],
  ["subagent_status", {}, true],
  ["subagent_status", { id: "r1" }, true],
  ["subagent_status", { id: 1 }, false],
  ["subagent_result", { id: "r1" }, true],
  ["subagent_result", {}, false],
  ["subagent_cancel", { id: "r1" }, true],
  ["subagent_cancel", { id: null }, false],
];

test("TR-4 the record schema and the previous schema give the same verdict on valid and invalid inputs", () => {
  assert.ok(CASES.length >= 45);
  for (const name of NAMES) assert.ok(CASES.some(([n, , ok]) => n === name && ok) && CASES.some(([n, , ok]) => n === name && !ok), `${name} needs a valid and an invalid case`);
  for (const [name, input, expected] of CASES) {
    const now = valid(renderTool(set, name).parameters, input);
    const was = valid(before[name], input);
    assert.equal(was, expected, `${name} ${JSON.stringify(input)}: the previous schema says ${was}`);
    assert.equal(now, was, `${name} ${JSON.stringify(input)}: the record says ${now}, the previous schema ${was}`);
  }
});
