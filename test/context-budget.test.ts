// Byte ceilings per layer qbit-ai controls (docs/product/product.md 4.1 law 3: "a layer without a byte ceiling and a
// test is not allowed to grow"). The ceilings are in test/context-budget.json: today's measurement plus 10%.
// Raising one is a decision: change the JSON in a commit that says why. The measured table is docs/product/context-budget.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { registeredToolNames, repoSkills, staticLayers } from "../scripts/measure-context.mjs";

const root = resolve(import.meta.dirname, "..");
const budget = JSON.parse(readFileSync(join(import.meta.dirname, "context-budget.json"), "utf8")) as {
  core: Record<string, number>;
  mode: Record<string, number>;
  tools: Record<string, number>;
  skills: Record<string, number>;
  moduleSkills: Record<string, number>;
  rules: Record<string, number>;
  declarations: Record<string, number>;
  declarationsTotal: number;
  descriptionTarget: number;
  descriptionAbove: Record<string, string>;
  alwaysLoaded: number;
};
const rows = await staticLayers(root);
const measured = (group: string, key: string) => rows.find((r: any) => r.id === `${group}:${key}`)?.bytes;

function check(group: string, ceilings: Record<string, number>, label: (k: string) => string) {
  for (const [key, max] of Object.entries(ceilings)) {
    const n = measured(group, key);
    assert.notEqual(n, undefined, `${label(key)} has a ceiling but is not measured: remove the entry or restore the file`);
    assert.ok((n as number) <= max, `${label(key)} is ${n} bytes, over its ceiling of ${max}`);
  }
}

test("B1 the rendered core is at most its ceiling", () => {
  const n = rows.find((r: any) => r.id === "core")!.bytes;
  assert.ok(n <= budget.core["pi-default"], `the rendered core is ${n} bytes, over ${budget.core["pi-default"]}`);
});

test("B2 each mode paragraph is at most its ceiling, and every mode has one", () => {
  check("mode", budget.mode, (k) => `the mode paragraph ${k}`);
  const modes = rows.filter((r: any) => r.group === "mode").map((r: any) => r.id.slice("mode:".length));
  assert.deepEqual(modes.sort(), Object.keys(budget.mode).sort());
});

test("B3 each qbit tool description is at most its ceiling, and every registered tool has one", () => {
  check("tool", budget.tools, (k) => `the description of ${k}`);
  assert.deepEqual([...registeredToolNames(root)].sort(), Object.keys(budget.tools).sort(), "a tool is registered without a ceiling (or the reverse)");
});

test("B4 each skill's frontmatter description is at most its ceiling, and every skill has one (a module's skill has its own list)", () => {
  check("skill", budget.skills, (k) => `the description of skill ${k}`);
  assert.deepEqual(rows.filter((r: any) => r.group === "skill").map((r: any) => r.id.slice("skill:".length)).sort(), Object.keys(budget.skills).sort(), "with no module on, only the always-listed skills are measured");
  assert.deepEqual(repoSkills(root).map((s: any) => s.name).sort(), [...Object.keys(budget.skills), ...Object.keys(budget.moduleSkills)].sort());
});

// ---- unit 3: the optional module

const withModule = await staticLayers(root, ["bcdd"]);

test("B12 the core with the contract module on is at most its ceiling, and larger than with it off", () => {
  const on = withModule.find((r: any) => r.id === "core")!.bytes;
  assert.ok(on <= budget.core["pi-module-bcdd"], `the module-on core is ${on} bytes, over ${budget.core["pi-module-bcdd"]}`);
  assert.ok(on > rows.find((r: any) => r.id === "core")!.bytes + 400, "the contract wording is what the module adds");
  for (const r of withModule.filter((x: any) => x.group === "mode")) assert.ok(r.bytes <= budget.mode[r.id.slice("mode:".length)], r.id);
});

test("B13 a module's skill is measured only with its module on, within its ceiling, and its ceiling stays close to its text", () => {
  assert.equal(rows.some((r: any) => r.id === "skill:bcdd"), false);
  const n = withModule.find((r: any) => r.id === "skill:bcdd")?.bytes;
  assert.notEqual(n, undefined);
  assert.ok((n as number) <= budget.moduleSkills.bcdd, `the module skill description is ${n} bytes, over ${budget.moduleSkills.bcdd}`);
  assert.ok(budget.moduleSkills.bcdd <= Math.ceil((n as number) * 1.15) + 10, "the module skill ceiling stays close to its text");
});

test("B14 the always-loaded total with the module on (core, mode, declarations, both skills' descriptions) stays under its own ceiling; with the module off it is under the ledger's 12,436", () => {
  const sumOf = (r: any[], group: string) => r.filter((x: any) => x.group === group).map((x: any) => x.bytes);
  const total = (r: any[]) =>
    r.find((x: any) => x.id === "core")!.bytes + Math.max(...sumOf(r, "mode")) + sumOf(r, "decl").reduce((a: number, b: number) => a + b, 0) + sumOf(r, "skill").reduce((a: number, b: number) => a + b, 0);
  assert.ok(total(rows) <= 12436, `module off: ${total(rows)}`);
  // The owner chose the long skill description (2026-11-28, "Larga, como la original"): with the module on the total passes the old 12,436
  // by the description's length. This ceiling is measured plus a small margin; it is the price of a project that uses the contract.
  // Unit 4: 13,050 became 13,080 when L01 item 1 was reworded ("stored data rewritten or deleted") after SIZE-2 (docs/build/phase4/04-size-risk-close.md 10.5).
  assert.ok(total(withModule) <= 13080, `module on: ${total(withModule)}`);
});

test("B5 each on-demand rules file is at most its ceiling, and every file has one", () => {
  check("rule", budget.rules, (k) => `rules/${k}`);
  const files = rows.filter((r: any) => r.group === "rule").map((r: any) => r.id.slice("rule:".length));
  assert.deepEqual(files.sort(), Object.keys(budget.rules).sort(), "a record writes an on-demand file without a ceiling (or the reverse)");
});

test("B6 what qbit-ai always loads (core, the larger mode, every tool description, every skill description) stays under its total", () => {
  const sum = (group: string) => rows.filter((r: any) => r.group === group).map((r: any) => r.bytes);
  const total = rows.find((r: any) => r.id === "core")!.bytes + Math.max(...sum("mode")) + sum("tool").reduce((a: number, b: number) => a + b, 0) + sum("skill").reduce((a: number, b: number) => a + b, 0);
  assert.ok(total <= budget.alwaysLoaded, `always-loaded text is ${total} bytes, over ${budget.alwaysLoaded}`);
});

test("B7 a ceiling is a real number and never below zero; the file says when it was measured", () => {
  for (const group of [budget.core, budget.mode, budget.tools, budget.skills, budget.rules]) {
    for (const [k, v] of Object.entries(group)) assert.ok(Number.isInteger(v) && v >= 0, `${k}: ${v}`);
  }
  assert.ok(Number.isInteger(budget.alwaysLoaded) && budget.alwaysLoaded > 0);
  assert.match((budget as any).measuredOn, /^\d{4}-\d{2}-\d{2}$/);
});

test("B8 the margin stays small: a ceiling more than 15% (plus 10 bytes) above its text is not a ceiling, lower it", () => {
  const groups: [string, Record<string, number>][] = [["mode", budget.mode], ["tool", budget.tools], ["skill", budget.skills], ["rule", budget.rules]];
  for (const [group, ceilings] of groups) {
    for (const [key, max] of Object.entries(ceilings)) {
      const n = measured(group, key) as number;
      assert.ok(max <= Math.ceil(n * 1.15) + 10, `${group}:${key} is ${n} bytes with a ceiling of ${max}`);
    }
  }
});

// ---- spec test 10 (docs/build/phase4/01-rule-records.md): tool declarations are measured whole, from the tool records

test("B9 each tool's whole declaration (name, description, parameters as JSON) is at most its ceiling, and so is the total", () => {
  check("decl", budget.declarations, (k) => `the declaration of ${k}`);
  assert.deepEqual(rows.filter((r: any) => r.group === "decl").map((r: any) => r.id.slice("decl:".length)).sort(), Object.keys(budget.declarations).sort());
  assert.deepEqual(Object.keys(budget.declarations).sort(), Object.keys(budget.tools).sort(), "a tool has a description ceiling and no declaration ceiling (or the reverse)");
  const total = rows.filter((r: any) => r.group === "decl").reduce((n: number, r: any) => n + r.bytes, 0);
  assert.ok(total <= budget.declarationsTotal, `the declarations are ${total} bytes, over ${budget.declarationsTotal}`);
});

test("B10 a tool description is at most the product target; a longer one is named with the unit that shortens it", () => {
  for (const r of rows.filter((x: any) => x.group === "tool")) {
    const name = r.id.slice("tool:".length);
    if (name in budget.descriptionAbove) assert.ok(r.bytes > budget.descriptionTarget, `${name} is within the target now: remove it from descriptionAbove`);
    else assert.ok(r.bytes <= budget.descriptionTarget, `${name} is ${r.bytes} bytes, over the target of ${budget.descriptionTarget}`);
  }
  for (const reason of Object.values(budget.descriptionAbove)) assert.match(reason, /^unit \d+/);
});

test("B11 the declaration of a tool is its record: the bytes measured are those of name, description and parameters", () => {
  const decl = rows.find((r: any) => r.id === "decl:qbit_recall")!;
  const tool = rows.find((r: any) => r.id === "tool:qbit_recall")!;
  assert.ok(decl.bytes > tool.bytes + 100, "a declaration holds the parameters too");
});
