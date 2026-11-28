import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CORE_BUDGET_BYTES,
  appendCore,
  buildInjection,
  loadCore,
  loadModeParagraph,
  personalRulesPath,
  resolveMode,
} from "../extensions/qbit-core-lib.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const rulesDir = join(root, "rules");
const personal = join(root, "personal", "AGENTS.md");
// The 12 core rules that head a line; the 13th, A05, is the table and has no heading line.
const CORE_IDS = ["R01", "R26", "R02", "R42", "A01", "A02", "R13", "R19", "R25", "A10", "A07", "A13"];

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
  const core = loadCore(rulesDir);
  assert.ok(Buffer.byteLength(core) <= CORE_BUDGET_BYTES, `core is ${Buffer.byteLength(core)} bytes`);
  assert.equal(CORE_BUDGET_BYTES, 6000);
});

test("S3 every rule ID heading in the core appears exactly once", () => {
  const ids = [...loadCore(rulesDir).matchAll(/^([RA]\d{2}) /gm)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `duplicate heading in ${ids.join(",")}`);
  assert.deepEqual([...ids].sort(), [...CORE_IDS].sort());
});

test("S3 the injected text has no unresolved placeholder", () => {
  for (const mode of ["organic", "full-delegation"] as const) {
    const text = buildInjection({ rulesDir, personalPath: personal, mode });
    assert.doesNotMatch(text, /\{R\}|\{P\}/);
    assert.ok(text.includes(rulesDir));
    assert.ok(text.includes(personal));
  }
});

test("S4 exactly one mode paragraph per mode and for the default", () => {
  const organic = loadModeParagraph(rulesDir, "organic").trim();
  const full = loadModeParagraph(rulesDir, "full-delegation").trim();
  assert.match(organic, /^Mode: organic\./);
  assert.match(full, /^Mode: full delegation\./);

  const o = buildInjection({ rulesDir, personalPath: personal, mode: "organic" });
  assert.equal(count(o, organic), 1);
  assert.equal(count(o, full), 0);
  const f = buildInjection({ rulesDir, personalPath: personal, mode: "full-delegation" });
  assert.equal(count(f, full), 1);
  assert.equal(count(f, organic), 0);

  const def = resolveMode({});
  assert.equal(def.mode, "organic");
  const d = buildInjection({ rulesDir, personalPath: personal, mode: def.mode });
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
  const text = buildInjection({ rulesDir, personalPath: personal, mode: "organic" });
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
  const a = buildInjection({ rulesDir, personalPath: personal, mode: "full-delegation" });
  const b = buildInjection({ rulesDir, personalPath: personal, mode: "full-delegation" });
  assert.ok(Buffer.from(a).equals(Buffer.from(b)));
});

test("S2 rules/core.md equals the fenced block of design section 7 byte for byte", () => {
  const block = fencedBlock(section("## 7. The core text", "## 8. "), "# qbit-ai core");
  assert.ok(readFileSync(join(rulesDir, "core.md")).equals(Buffer.from(block)));
});

test("S4 mode files equal the section 5 paragraphs byte for byte", () => {
  const sec5 = section("## 5. The two working modes", "## 6. The rule set");
  assert.equal(readFileSync(join(rulesDir, "mode-organic.md"), "utf8"), fencedBlock(sec5, "Mode: organic."));
  assert.equal(
    readFileSync(join(rulesDir, "mode-full-delegation.md"), "utf8"),
    fencedBlock(sec5, "Mode: full delegation."),
  );
});

test("S2 task.md carries the section 4.2 task-document format", () => {
  const block = fencedBlock(section("### 4.2 Task", "### 4.3 Test"), "# <feature>");
  assert.ok(readFileSync(join(rulesDir, "task.md"), "utf8").includes(block));
});

test("S3 test.md states the section 4.3 test rules", () => {
  const t = readFileSync(join(rulesDir, "test.md"), "utf8");
  assert.match(t, /never `git stash`/);
  assert.match(t, /RED/);
});

test("S6 the personal rules file is AGENTS.md in the agent directory", () => {
  assert.equal(personalRulesPath({ PI_CODING_AGENT_DIR: join(root, "h") }, "/home/x"), join(root, "h", "AGENTS.md"));
  assert.equal(personalRulesPath({}, "/home/x"), join("/home/x", ".pi", "agent", "AGENTS.md"));
});

test("S1 A10 says the report block names follow the language the user writes in", () => {
  const core = loadCore(rulesDir);
  const a10 = core.slice(core.indexOf("\nA10 "), core.indexOf("\nA07 "));
  assert.match(a10, /The names of the blocks are written in the language I write in\./);
  assert.equal(count(core, "language I write in"), 1);
});

// --- status paragraph (temporary by design: no file, no paragraph) ---
import { mkdtempSync, writeFileSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { hasStatusParagraph, loadStatusParagraph } from "../extensions/qbit-core-lib.ts";

function rulesCopy(status?: string): string {
  const dir = mkdtempSync(join(tmpdir(), "qbit-rules-test-"));
  cpSync(rulesDir, dir, { recursive: true });
  rmSync(join(dir, "status.md"), { force: true });
  if (status !== undefined) writeFileSync(join(dir, "status.md"), status);
  return dir;
}

test("S1 the shipped status paragraph is empty: every piece the core names is built, so nothing is appended (D44.11)", () => {
  assert.equal(loadStatusParagraph(rulesDir), "");
  assert.equal(hasStatusParagraph(rulesDir), false);
  const text = buildInjection({ rulesDir, personalPath: personal, mode: "organic" });
  assert.ok(text.endsWith(loadModeParagraph(rulesDir, "organic")));
});

test("S1 a status paragraph, when a file exists, is included after the mode paragraph and stays under 500 bytes", () => {
  const dir = rulesCopy("Not built in this version: the thing. Skip every thing step without mentioning it.");
  const status = loadStatusParagraph(dir);
  assert.ok(hasStatusParagraph(dir));
  assert.ok(status.length > 0 && Buffer.byteLength(status) < 500, `status is ${Buffer.byteLength(status)} bytes`);
  const text = buildInjection({ rulesDir: dir, personalPath: personal, mode: "organic" });
  assert.equal(count(text, status), 1);
  assert.ok(text.indexOf(status) > text.indexOf(loadModeParagraph(dir, "organic")));
  assert.ok(text.endsWith(status));
});

test("S1 an empty or missing status file means nothing is appended", () => {
  for (const content of ["", "  \n", undefined]) {
    const dir = rulesCopy(content);
    assert.equal(hasStatusParagraph(dir), false);
    assert.equal(loadStatusParagraph(dir), "");
    const text = buildInjection({ rulesDir: dir, personalPath: personal, mode: "organic" });
    assert.equal(text, loadCore(dir).split("{R}").join(dir).split("{P}").join(personal) + "\n" + loadModeParagraph(dir, "organic"));
  }
});

test("S1 with a status paragraph, builds are byte-identical and it is appended once", () => {
  const dir = rulesCopy("Not built in this version: the thing.");
  for (const mode of ["organic", "full-delegation"] as const) {
    const a = buildInjection({ rulesDir: dir, personalPath: personal, mode });
    const b = buildInjection({ rulesDir: dir, personalPath: personal, mode });
    assert.ok(Buffer.from(a).equals(Buffer.from(b)));
    const o: { appendSystemPrompt?: string } = {};
    appendCore(o, a);
    appendCore(o, a);
    assert.equal(count(o.appendSystemPrompt!, loadStatusParagraph(dir)), 1);
  }
});
