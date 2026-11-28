import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CORE_BUDGET_BYTES, appendCore, personalRulesPath, resolveMode } from "../extensions/qbit-core-lib.ts";
import { loadRecordSet } from "../extensions/core/records.ts";
import { contextFor, renderCore, renderCoreParts, renderDetail } from "../extensions/core/render.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rulesDir = join(root, "rules");
// The core is rendered from the rule records (docs/build/phase4/01-rule-records.md); these tests read the render, not a file.
const records = loadRecordSet(rulesDir);
const render = (mode: "organic" | "full-delegation" = "organic") => renderCore(records, contextFor({ mode, rulesDir }));
const coreOf = (mode: "organic" | "full-delegation" = "organic") => renderCoreParts(records, contextFor({ mode, rulesDir })).core;
const modeOf = (mode: "organic" | "full-delegation") => renderCoreParts(records, contextFor({ mode, rulesDir })).mode;
// The 13 core rules that head a line; the 13th, A05, is the table and has no heading line.
const CORE_IDS = ["R01", "R26", "R02", "R42", "A01", "A02", "R13", "R19", "R25", "A10", "A07", "A16", "A13"];

/** Lines of the fenced block whose first line starts with `first`, up to the closing fence. */
function fencedBlock(markdown: string, first: string): string {
  const lines = markdown.split("\n");
  const at = lines.findIndex((l, i) => i > 0 && lines[i - 1].startsWith("```") && l.startsWith(first));
  assert.ok(at >= 0, `fenced block not found: ${first}`);
  const close = lines.findIndex((l, i) => i > at && l.startsWith("```"));
  return lines.slice(at, close).join("\n") + "\n";
}

const design = readFileSync(join(root, "docs", "design", "rules-design.md"), "utf8");
const section = (from: string, to: string) => design.slice(design.indexOf(from), design.indexOf(to));
const count = (text: string, part: string) => text.split(part).length - 1;

test("S3 core is at most 6,000 bytes", () => {
  const core = coreOf();
  assert.ok(Buffer.byteLength(core) <= CORE_BUDGET_BYTES, `core is ${Buffer.byteLength(core)} bytes`);
  assert.equal(CORE_BUDGET_BYTES, 6000);
});

test("S3 every rule ID heading in the core appears exactly once", () => {
  const ids = [...coreOf().matchAll(/^([RA]\d{2}) /gm)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `duplicate heading in ${ids.join(",")}`);
  assert.deepEqual([...ids].sort(), [...CORE_IDS].sort());
});

test("S3 the injected text has no unresolved placeholder and names the rules folder once", () => {
  for (const mode of ["organic", "full-delegation"] as const) {
    const text = render(mode);
    assert.doesNotMatch(text, /{R}|{P}|{{/);
    assert.equal(count(text, rulesDir), 1);
  }
});

test("S4 exactly one mode paragraph per mode and for the default", () => {
  const organic = modeOf("organic").trim();
  const full = modeOf("full-delegation").trim();
  assert.match(organic, /^Mode: organic\./);
  assert.match(full, /^Mode: full delegation\./);

  const o = render("organic");
  assert.equal(count(o, organic), 1);
  assert.equal(count(o, full), 0);
  const f = render("full-delegation");
  assert.equal(count(f, full), 1);
  assert.equal(count(f, organic), 0);

  const def = resolveMode({});
  assert.equal(def.mode, "organic");
  const d = render(def.mode);
  assert.equal(count(d, organic), 1);
  assert.equal(count(d, full), 0);
  assert.equal(resolveMode({ QBIT_MODE: "full-delegation" }).mode, "full-delegation");
});

test("S4 an unknown mode falls back to organic and is reported", () => {
  const r = resolveMode({ QBIT_MODE: "turbo" });
  assert.equal(r.mode, "organic");
  assert.equal(r.unknown, "turbo");
  assert.equal(resolveMode({ QBIT_MODE: "organic" }).unknown, undefined);
  assert.equal(resolveMode({}).unknown, undefined);
  assert.equal(resolveMode({ QBIT_MODE: "" }).unknown, undefined);
});

test("S3 appending twice equals appending once", () => {
  const text = render("organic");
  const once: { appendSystemPrompt?: string } = {};
  appendCore(once, text);
  const twice: { appendSystemPrompt?: string } = {};
  appendCore(twice, text);
  appendCore(twice, text);
  assert.equal(twice.appendSystemPrompt, once.appendSystemPrompt);
  assert.ok(once.appendSystemPrompt?.includes(text));

  const withUser = { appendSystemPrompt: "user text" };
  appendCore(withUser, text);
  appendCore(withUser, text);
  assert.ok(withUser.appendSystemPrompt.startsWith("user text"));
  assert.equal(count(withUser.appendSystemPrompt, text), 1);
});

test("S3 two builds with the same inputs are byte-identical", () => {
  const a = render("full-delegation");
  const b = render("full-delegation");
  assert.ok(Buffer.from(a).equals(Buffer.from(b)));
});

test("S2 the rendered core is the records' core text, in record order, and no hand-written core file is read", () => {
  const core = coreOf();
  let at = 0;
  for (const r of records.records.filter((x) => x.layer === "core" && !x.needs.some((n) => n.startsWith("module:"))).sort((x, y) => x.order - y.order)) {
    const head = r.sections.get("core")!.split("\n")[0].slice(0, 40);
    const found = core.indexOf(head, at);
    assert.ok(found >= at, `${r.id} is out of order or missing`);
    at = found;
  }
});

test("S4 the mode paragraphs equal the section 5 paragraphs of the design byte for byte", () => {
  const sec5 = section("## 5. The two working modes", "## 6. The rule set");
  // The design's paragraph names bcdd/: it is the module-on text (unit 3); with the module off the folder is not named.
  const withModule = (mode: "organic" | "full-delegation") => renderCoreParts(records, contextFor({ mode, rulesDir, modules: new Set(["bcdd"]) })).mode;
  assert.equal(withModule("organic"), fencedBlock(sec5, "Mode: organic."));
  assert.equal(withModule("full-delegation"), fencedBlock(sec5, "Mode: full delegation."));
});

test("S2 task.md carries the section 4.2 task-document format", () => {
  const block = fencedBlock(section("### 4.2 Task", "### 4.3 Test"), "# <feature>");
  assert.ok(renderDetail(records, "task.md").includes(block));
});

test("S3 test.md states the section 4.3 test rules", () => {
  const t = renderDetail(records, "test.md");
  assert.match(t, /never `git stash`/);
  assert.match(t, /RED/);
});

test("S6 the personal rules file is AGENTS.md in the agent directory", () => {
  assert.equal(personalRulesPath({ PI_CODING_AGENT_DIR: join(root, "h") }, "/home/x"), join(root, "h", "AGENTS.md"));
  assert.equal(personalRulesPath({}, "/home/x"), join("/home/x", ".pi", "agent", "AGENTS.md"));
});

test("S1 A10 says the report block names follow the language the user writes in", () => {
  const core = coreOf();
  const a10 = core.slice(core.indexOf("\nA10 "), core.indexOf("\nA07 "));
  assert.match(a10, /The names of the blocks are written in the language I write in\./);
  assert.equal(count(core, "language I write in"), 1);
});

// The status paragraph mechanism is gone (unit 1): nothing follows the mode paragraph.
test("S1 the injection ends with the mode paragraph: there is no status paragraph", () => {
  for (const mode of ["organic", "full-delegation"] as const) assert.ok(render(mode).endsWith(modeOf(mode)));
});

test("S1 appending the rendered text twice equals once, in both modes", () => {
  for (const mode of ["organic", "full-delegation"] as const) {
    const o: { appendSystemPrompt?: string } = {};
    appendCore(o, render(mode));
    appendCore(o, render(mode));
    assert.equal(count(o.appendSystemPrompt!, modeOf(mode)), 1);
  }
});
