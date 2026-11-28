// Phase 4 unit 1: rule records and the generated core (docs/build/phase4/01-rule-records.md, tests 1 to 9, 12 and 13).
// Tests 10 and 11 (tool declarations and role bodies from records) are in tool-records.test.ts and role-records.test.ts (unit 1b).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { loadRecordSet, parseRecord } from "../extensions/core/records.ts";
import {
  HOST_NAMES,
  REFERENCE_RULES_DIR,
  contextFor,
  detailFiles,
  renderCore,
  renderCoreParts,
  renderDetail,
} from "../extensions/core/render.ts";
import { blockHash, loadHostProfile, renderHostBlock } from "../extensions/core/hosts.ts";
import { buildOutputs } from "../scripts/rules-build.mjs";

const root = resolve(import.meta.dirname, "..");
const rulesDir = join(root, "rules");
const set = loadRecordSet(rulesDir);
const CORE_CEILING = 6000;
/** Unit 3: the core with the contract module off has its own, lower ceiling. */
const CORE_CEILING_NO_MODULE = 5400;
const QBIT_TOOLS = ["qbit_declare", "qbit_ask", "qbit_remember", "qbit_recall"];
const DELEGATION_TOOLS = ["subagent_run", "subagent_continue", "subagent_status", "subagent_result", "subagent_cancel"];
const bytes = (s: string) => Buffer.byteLength(s, "utf8");
const lf = (s: string) => s.replace(/\r\n/g, "\n");
/** The text a record is measured by: its core line, its on-demand file, a tool's description or a role's body. */
const primary = (r: { sections: Map<string, string> }) =>
  r.sections.get("core") ?? r.sections.get("detail") ?? r.sections.get("description") ?? [...r.sections].find(([k]) => k.startsWith("role:"))?.[1] ?? "";

const RECORD = `---
id: R99
kind: text
layer: core
order: 990
needs: [tool:qbit_ask]
max: 200
evals: [CORE-1]
---
## core
R99 A rule line.
## host:codex
R99 A rule line for codex.
`;

// ---- 1. parser

test("RR-1 a record parses: front matter, needs, sections", () => {
  const r = parseRecord(RECORD, "R99.md");
  assert.equal(r.id, "R99");
  assert.equal(r.layer, "core");
  assert.equal(r.order, 990);
  assert.deepEqual(r.needs, ["tool:qbit_ask"]);
  assert.equal(r.max, 200);
  assert.deepEqual(r.evals, ["CORE-1"]);
  assert.equal(r.sections.get("core"), "R99 A rule line.");
  assert.equal(r.sections.get("host:codex"), "R99 A rule line for codex.");
});

test("RR-1 the id must match the file name, unknown keys and bad values fail", () => {
  assert.throws(() => parseRecord(RECORD, "R98.md"), /id R99 does not match the file name R98/);
  assert.throws(() => parseRecord(RECORD.replace("kind: text", "kind: text\ncolour: red"), "R99.md"), /unknown key "colour"/);
  assert.throws(() => parseRecord(RECORD.replace("layer: core", "layer: attic"), "R99.md"), /layer/);
  assert.throws(() => parseRecord(RECORD.replace("needs: [tool:qbit_ask]", "needs: [qbit_ask]"), "R99.md"), /needs/);
  assert.throws(() => parseRecord(RECORD.replace("id: R99\n", ""), "R99.md"), /missing key "id"/);
  assert.throws(() => parseRecord(RECORD.replace("## core", "## colour"), "R99.md"), /section/);
});

test("RR-1 a heading that is not a section name stays content, and a fence hides a section name", () => {
  const text = "---\nid: F1\nkind: text\nlayer: detail\norder: 1\nfile: f.md\n---\n## detail\n```\n## core\n## Specs\n```\n## Tasks\n";
  const r = parseRecord(text, "F1.md");
  assert.equal(r.sections.get("detail"), "```\n## core\n## Specs\n```\n## Tasks");
  assert.equal(r.sections.has("core"), false);
});

test("RR-1 every record file of the repository parses", () => {
  const dir = join(rulesDir, "records");
  const files = readdirSync(dir).filter((f) => f.endsWith(".md"));
  assert.ok(files.length >= 30, `${files.length} record files`);
  assert.equal(set.records.length, files.length);
  for (const r of set.records) assert.ok(bytes(primary(r)) > 0, r.id);
});

// ---- 2. one rule, one record

function copyRules(): string {
  const dir = mkdtempSync(join(tmpdir(), "qbit-records-"));
  cpSync(rulesDir, dir, { recursive: true });
  return dir;
}

test("RR-2 a rule id defined in two records fails the load", () => {
  const dir = copyRules();
  writeFileSync(join(dir, "records", "R01-copy.md"), readFileSync(join(rulesDir, "records", "R01.md"), "utf8"));
  assert.throws(() => loadRecordSet(dir), /R01-copy/);
  const dir2 = copyRules();
  const text = readFileSync(join(rulesDir, "records", "R01.md"), "utf8").replace("id: R01", "id: R01-copy");
  writeFileSync(join(dir2, "records", "R01-copy.md"), text);
  writeFileSync(join(dir2, "records", "R02-copy.md"), text.replace("id: R01-copy", "id: R01-copy"));
  assert.throws(() => loadRecordSet(dir2), /R02-copy|defined twice|does not match/);
});

test("RR-2 every eval id has the shape of an eval case, and exists once the eval folder does", () => {
  const evals = join(root, "trials", "evals");
  for (const r of set.records) {
    for (const id of r.evals) {
      assert.match(id, /^[A-Z]+-\d+$/, `${r.id}: ${id}`);
      if (existsSync(evals)) assert.ok(readdirSync(evals).some((f) => f.startsWith(id)), `${r.id}: eval ${id} is not in trials/evals/`);
    }
  }
});

test("RR-2 every record stays within its own max", () => {
  for (const r of set.records) {
    if (r.max === undefined) continue;
    const text = primary(r);
    assert.ok(bytes(text) <= r.max, `${r.id} is ${bytes(text)} bytes, max ${r.max}`);
  }
});

// ---- 3. every combination

function combos() {
  const out: { name: string; ctx: ReturnType<typeof contextFor> }[] = [];
  for (const host of HOST_NAMES)
    for (const module of [false, true])
      for (const persona of [false, true])
        for (const mode of ["organic", "full-delegation"] as const)
          for (const codegraph of [false, true])
            for (const delegation of [false, true]) {
              const tools = new Set<string>(host === "pi" ? QBIT_TOOLS : []);
              if (host === "pi" && delegation) for (const t of DELEGATION_TOOLS) tools.add(t);
              if (codegraph) tools.add("codegraph");
              out.push({
                name: [host, module ? "module" : "no-module", persona ? "persona" : "no-persona", mode, codegraph ? "codegraph" : "no-codegraph", delegation ? "delegation" : "no-delegation"].join("/"),
                ctx: contextFor({ host, tools, modules: new Set(module ? ["bcdd"] : []), mode, persona: persona ? "x" : undefined }),
              });
            }
  return out;
}

test("RR-3 128 combinations render within the ceiling and are byte-identical on a second render", () => {
  const all = combos();
  assert.equal(all.length, 128);
  for (const { name, ctx } of all) {
    const a = renderCore(set, ctx);
    const b = renderCore(set, ctx);
    assert.ok(Buffer.from(a).equals(Buffer.from(b)), name);
    const core = renderCoreParts(set, ctx).core;
    const ceiling = ctx.modules.size > 0 ? CORE_CEILING : CORE_CEILING_NO_MODULE;
    assert.ok(bytes(core) <= ceiling, `${name}: the core is ${bytes(core)} bytes, over ${ceiling}`);
    assert.doesNotMatch(a, /\{\{|\{R\}|\{P\}/, name);
    assert.match(a, /^# qbit-ai core\n/, name);
  }
});

test("RR-3 a record whose need does not hold is skipped, in the right layer, and a worker-free render has one mode paragraph", () => {
  const ctx = contextFor({ mode: "full-delegation" });
  const { core, mode } = renderCoreParts(set, ctx);
  assert.match(mode, /^Mode: full delegation\./);
  assert.doesNotMatch(core, /^Mode:/m);
  assert.equal(renderCore(set, ctx), core + "\n" + mode);
  assert.equal(renderCore(set, contextFor({ mode: "organic" })).split("Mode: ").length, 2);
});

test("RR-3 a module record renders only when its module is on (mechanism, with a synthetic record; the real wording is tested in method-module.test.ts)", () => {
  const extra = parseRecord(RECORD.replace("needs: [tool:qbit_ask]", "needs: [module:bcdd]"), "R99.md");
  const withExtra = { ...set, records: [...set.records, extra] };
  assert.equal(renderCore(withExtra, contextFor({ modules: new Set() })).includes("R99 A rule line."), false);
  assert.equal(renderCore(withExtra, contextFor({ modules: new Set(["bcdd"]) })).includes("R99 A rule line."), true);
});

// ---- 4. long paths

test("RR-4 a 120-character rules path keeps the injected core within the ceiling (the S3 gap of D50.6)", () => {
  const text = renderCore(set, contextFor({ rulesDir: "/" + "d".repeat(119) }));
  assert.ok(text.includes("/" + "d".repeat(119)));
  const core = renderCoreParts(set, contextFor({ rulesDir: "/" + "d".repeat(119) })).core;
  assert.ok(bytes(core) <= CORE_CEILING, `the core is ${bytes(core)} bytes`);
});

// ---- 5. gating by tool presence

test("RR-5 a row whose tool is absent is not emitted; no delegation, no (D) row and no subagent_run word", () => {
  const full = renderCore(set, contextFor({}));
  assert.match(full, /\| \(D\) /);
  assert.match(full, /subagent_run/);
  const none = renderCore(set, contextFor({ tools: new Set(QBIT_TOOLS) }));
  assert.doesNotMatch(none, /^\| \(D\) /m);
  assert.doesNotMatch(none, /subagent_/);
  assert.doesNotMatch(none, /codegraph/);
  assert.match(none, /qbit_ask/);
  const noAsk = renderCore(set, contextFor({ tools: new Set(["subagent_run"]) }));
  assert.doesNotMatch(noAsk, /\| A real decision/);
});

// ---- 6. committed files equal their render

test("RR-6 the committed on-demand files and golden files equal the render (npm run rules:build)", () => {
  const outputs = buildOutputs(root) as Map<string, string>;
  assert.ok(outputs.size >= 4 + 7, `${outputs.size} outputs`);
  assert.ok([...outputs.keys()].filter((p) => p.startsWith("test/golden/")).length >= 7, "the golden files are written under test/golden/");
  assert.ok([...outputs.keys()].every((p) => !p.startsWith("scripts/")), "nothing is generated under scripts/");
  for (const [path, text] of outputs) {
    assert.ok(existsSync(join(root, path)), `${path} is not committed: run node scripts/rules-build.mjs`);
    assert.equal(lf(readFileSync(join(root, path), "utf8")), text, `${path} differs from its render: run node scripts/rules-build.mjs`);
  }
  for (const f of detailFiles(set)) assert.ok(outputs.has(`rules/${f}`), f);
});

test("RR-6 the goldens live under test/golden/, and the old folder is gone", () => {
  assert.equal(existsSync(join(root, "scripts", "golden")), false, "scripts/golden/ moved to test/golden/");
  for (const host of HOST_NAMES) assert.ok(existsSync(join(root, "test", "golden", host)), `test/golden/${host}`);
});

test("RR-6 npm run rules:build writes the files and --check is how CI finds a stale one", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.equal(pkg.scripts["rules:build"], "node scripts/rules-build.mjs");
  const ok = spawnSync(process.execPath, [join(root, "scripts", "rules-build.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  const dir = mkdtempSync(join(tmpdir(), "qbit-build-"));
  for (const part of ["rules", "extensions", "scripts", join("test", "golden"), "package.json"]) cpSync(join(root, part), join(dir, part), { recursive: true });
  writeFileSync(join(dir, "test", "golden", "pi", "default.md"), "stale\n");
  const stale = spawnSync(process.execPath, [join(dir, "scripts", "rules-build.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /differs: test\/golden\/pi\/default\.md/);
  const fix = spawnSync(process.execPath, [join(dir, "scripts", "rules-build.mjs")], { encoding: "utf8" });
  assert.equal(fix.status, 0, fix.stderr);
  assert.equal(spawnSync(process.execPath, [join(dir, "scripts", "rules-build.mjs"), "--check"], { encoding: "utf8" }).status, 0);
});

test("RR-6 rules/ holds no hand-written core, mode or status file any more (the controller deletes the four files)", () => {
  const stale = ["core.md", "status.md", "mode-organic.md", "mode-full-delegation.md"].filter((f) => existsSync(join(rulesDir, f)));
  assert.deepEqual(stale, [], "delete these files from rules/: the records and the render replace them");
});

test("RR-6 no extension code reads the removed files", () => {
  for (const f of ["qbit-core.ts", "qbit-core-lib.ts"]) {
    const code = readFileSync(join(root, "extensions", f), "utf8");
    assert.doesNotMatch(code, /core.md|status.md|"mode-|loadStatusParagraph|loadModeParagraph|buildInjection/, f);
  }
});

// ---- 7. no dangling pointer

test("RR-7 every rule file the core names exists (the report.md of Phase 0a)", () => {
  for (const { name, ctx } of combos().filter((c) => c.ctx.host === "pi")) {
    for (const m of renderCore(set, ctx).matchAll(/\b([a-z][\w-]*\.md)\b/g)) assert.ok(existsSync(join(rulesDir, m[1])), `${name} names ${m[1]}`);
  }
  assert.ok(bytes(readFileSync(join(rulesDir, "report.md"), "utf8")) <= 700);
});

// ---- 8. snippets

test("RR-8 the interface values and the Spec example are written once and rendered into every file that shows them", () => {
  const interfaceValues = set.snippets["interface"];
  const specExample = set.snippets["spec-example"];
  assert.ok(interfaceValues && specExample);
  const core = renderCore(set, contextFor({}));
  const task = renderDetail(set, "task.md");
  assert.ok(core.includes(interfaceValues));
  assert.ok(task.includes(interfaceValues));
  assert.ok(task.includes(specExample));
  // written once: no record other than the snippet file holds the literal text
  for (const r of set.records) for (const [name, text] of r.sections) assert.equal(text.includes(interfaceValues) || text.includes(specExample), false, `${r.id} ${name} repeats a snippet`);
  assert.equal(core.split(interfaceValues).length - 1, 1);
});

// ---- 9. denylist

test("RR-9 no rendered text of any combination, and no committed rule file, names the owner's rules or tools; bcdd and contract wording appear only with the module on", () => {
  const deny = /Working Agreement|Tec5|qbitdev|qbit-vault|qbit-jay|qbit-shell/i;
  const contractWords = /\bRN\b|\bREQ\b|contract|bcdd/i;
  for (const { name, ctx } of combos().filter((c) => c.ctx.modules.size === 0)) assert.doesNotMatch(renderCore(set, ctx), contractWords, name);
  const withModule = combos().filter((c) => c.ctx.modules.size > 0 && c.ctx.host === "pi" && c.ctx.tools.has("qbit_declare"));
  assert.ok(withModule.length > 0);
  for (const { name, ctx } of withModule) assert.match(renderCore(set, ctx), /contract/, name);
  for (const { name, ctx } of combos()) assert.doesNotMatch(renderCore(set, ctx), deny, name);
  for (const f of detailFiles(set)) assert.doesNotMatch(renderDetail(set, f), deny, f);
  for (const r of set.records) for (const [name, text] of r.sections) assert.doesNotMatch(text, deny, `${r.id} ${name}`);
});

// ---- 13. hosts

test("RR-13 the Claude Code render leaves R26 out, the other hosts keep it", () => {
  const cc = renderCore(set, contextFor({ host: "claude-code", tools: new Set() }));
  const pi = renderCore(set, contextFor({}));
  assert.match(pi, /^R26 /m);
  assert.doesNotMatch(cc, /^R26 /m);
  assert.match(renderCore(set, contextFor({ host: "codex", tools: new Set() })), /^R26 /m);
});

test("RR-13 hosts without qbit tools drop the lines that need them and get the text fallback", () => {
  const codex = renderCore(set, contextFor({ host: "codex", tools: new Set() }));
  assert.doesNotMatch(codex, /qbit_declare|subagent_/);
  assert.match(codex, /understood, assumed and level in your reply before writing/);
});

test("RR-13 a host block has begin and end markers with the hash of its own body, and stays within the host limit", () => {
  for (const host of HOST_NAMES.filter((h) => h !== "pi")) {
    const profile = loadHostProfile(rulesDir, host);
    const ctx = contextFor({ host, tools: new Set(), rulesDir: REFERENCE_RULES_DIR });
    const block: string = renderHostBlock(set, profile, ctx);
    const m = /^<!-- qbit-ai:begin sha256=([0-9a-f]{64}) -->\n([\s\S]*)<!-- qbit-ai:end -->\n$/.exec(block);
    assert.ok(m, `${host}: markers`);
    assert.equal(m![1], createHash("sha256").update(m![2]).digest("hex"));
    assert.equal(m![1], blockHash(m![2]));
    assert.ok(bytes(block) <= profile.limit, `${host}: ${bytes(block)} bytes over ${profile.limit}`);
  }
});

test("RR-13 the Pi profile has no marker and the limit of the core", () => {
  const p = loadHostProfile(rulesDir, "pi");
  assert.equal(p.marker, "none");
  assert.equal(p.limit, CORE_CEILING);
  assert.throws(() => loadHostProfile(rulesDir, "emacs"), /host/);
});
