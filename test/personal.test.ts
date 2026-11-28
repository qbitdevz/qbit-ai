import { test } from "node:test";
import assert from "node:assert/strict";
import * as realFs from "node:fs";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, delimiter } from "node:path";
import { spawnSync } from "node:child_process";
import { importPersonal } from "../bin/personal.mjs";
import { buildLaunch } from "../bin/launch.mjs";
import { buildInjection, loadCore, personalRulesPath } from "../extensions/qbit-core-lib.ts";

const root = resolve(import.meta.dirname, "..");
const rulesDir = join(root, "rules");

function setup(source?: string) {
  const dir = mkdtempSync(join(tmpdir(), "qbit-personal-"));
  const userHome = join(dir, "user");
  const home = join(dir, "qhome");
  mkdirSync(join(userHome, ".pi", "agent"), { recursive: true });
  mkdirSync(home, { recursive: true });
  const src = join(userHome, ".pi", "agent", "AGENTS.md");
  if (source !== undefined) writeFileSync(src, source);
  return { dir, userHome, home, src, target: join(home, "AGENTS.md") };
}

test("S1 first run copies the user's rules into the home and says so in one line", () => {
  const s = setup("# Mine\n\nAlways answer in Spanish.\n");
  const r = importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  assert.equal(r.status, "imported");
  assert.equal(readFileSync(s.target, "utf8"), "# Mine\n\nAlways answer in Spanish.\n");
  assert.ok(r.line && !r.line.includes("\n"));
  assert.match(r.line, /imported/);
  assert.ok(r.line.includes(s.src) && r.line.includes(s.target));
});

test("S1 an existing home file is never touched and nothing is printed", () => {
  const s = setup("new text");
  writeFileSync(s.target, "mine already");
  const r = importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  assert.equal(r.status, "exists");
  assert.equal(r.line, undefined);
  assert.equal(readFileSync(s.target, "utf8"), "mine already");
  writeFileSync(s.target, "");
  assert.equal(importPersonal({ env: {}, userHome: s.userHome, home: s.home }).status, "exists");
  assert.equal(readFileSync(s.target, "utf8"), "");
});

test("S1 a second run never overwrites, even when the source changed", () => {
  const s = setup("v1");
  importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  writeFileSync(s.src, "v2");
  importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  assert.equal(readFileSync(s.target, "utf8"), "v1");
});

test("S1b a write that fails midway leaves no AGENTS.md and no temp file, and the next run retries", () => {
  const s = setup("# Mine, always answer in Spanish.");
  const failing = {
    ...realFs,
    writeFileSync: (path: string, data: string, opts: unknown) => {
      realFs.writeFileSync(path, String(data).slice(0, 5), opts as any);
      throw Object.assign(new Error("no space left on device"), { code: "ENOSPC" });
    },
  };
  const r = importPersonal({ env: {}, userHome: s.userHome, home: s.home, fs: failing });
  assert.equal(r.status, "failed");
  assert.match(r.line ?? "", /no space left/);
  assert.equal(existsSync(s.target), false);
  assert.deepEqual(readdirSync(s.home), [], "the temporary file is removed");
  const again = importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  assert.equal(again.status, "imported");
  assert.equal(readFileSync(s.target, "utf8"), "# Mine, always answer in Spanish.");
  assert.deepEqual(readdirSync(s.home), ["AGENTS.md"]);
});

test("S1c a file that appears between the check and the write is kept and reported as exists", () => {
  const s = setup("new text");
  writeFileSync(s.target, "created by another process");
  const racing = { ...realFs, existsSync: (p: string) => (p === s.target ? false : realFs.existsSync(p)) };
  const r = importPersonal({ env: {}, userHome: s.userHome, home: s.home, fs: racing });
  assert.equal(r.status, "exists");
  assert.equal(r.line, undefined);
  assert.equal(readFileSync(s.target, "utf8"), "created by another process");
  assert.deepEqual(readdirSync(s.home), ["AGENTS.md"], "no temporary file left");
});

test("S1 a missing default source is silent and writes nothing; a missing named source says one line", () => {
  const s = setup();
  const a = importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  assert.equal(a.status, "no-source");
  assert.equal(a.line, undefined);
  assert.equal(existsSync(s.target), false);
  const b = importPersonal({ env: { QBIT_PERSONAL_SOURCE: join(s.dir, "nope.md") }, userHome: s.userHome, home: s.home });
  assert.equal(b.status, "no-source");
  assert.match(b.line ?? "", /nope\.md/);
  assert.equal(existsSync(s.target), false);
});

test("S1 QBIT_PERSONAL_SOURCE overrides the default source", () => {
  const s = setup("default text");
  const other = join(s.dir, "other.md");
  writeFileSync(other, "other text");
  importPersonal({ env: { QBIT_PERSONAL_SOURCE: other }, userHome: s.userHome, home: s.home });
  assert.equal(readFileSync(s.target, "utf8"), "other text");
});

test("S1 blocks managed by other tools are left out; the rest is byte for byte", () => {
  const text = [
    "# Rules",
    "<!-- eco-update:managed-block id=ui -->",
    "managed text",
    "<!-- /eco-update:managed-block id=ui -->",
    "",
    "<!-- user-owned: outside every block -->",
    "## Mine",
    "keep this",
    "<!-- gentle-ai:thing -->",
    "second managed",
    "<!-- /gentle-ai:thing -->",
    "<!-- other:open -->",
    "unclosed stays",
    "",
  ].join("\n");
  const s = setup(text);
  const r = importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  const out = readFileSync(s.target, "utf8");
  assert.ok(!out.includes("managed text") && !out.includes("second managed"));
  assert.ok(!out.includes("eco-update") && !out.includes("gentle-ai:"));
  for (const keep of ["# Rules", "<!-- user-owned: outside every block -->", "## Mine", "keep this", "<!-- other:open -->", "unclosed stays"]) {
    assert.ok(out.includes(keep), keep);
  }
  assert.match(r.line ?? "", /2 managed blocks/);
});

test("S1 an unreadable source (a directory) does not throw: one line, no file", () => {
  const s = setup();
  mkdirSync(s.src);
  const r = importPersonal({ env: {}, userHome: s.userHome, home: s.home });
  assert.equal(r.status, "failed");
  assert.match(r.line ?? "", /could not import/);
  assert.equal(existsSync(s.target), false);
});

test("S1 the launcher imports on the first run, prints one line, and is silent on the second", () => {
  const s = setup("# Mine\nrule one\n");
  const bin = join(s.dir, "fakebin");
  mkdirSync(bin);
  if (process.platform === "win32") writeFileSync(join(bin, "pi.cmd"), "@echo off\r\nexit /b 0\r\n");
  else {
    writeFileSync(join(bin, "pi"), "#!/bin/sh\nexit 0\n");
    chmodSync(join(bin, "pi"), 0o755);
  }
  const env = {
    ...process.env,
    PATH: bin + delimiter + (process.env.PATH ?? ""),
    HOME: s.userHome,
    USERPROFILE: s.userHome,
    QBIT_HOME: s.home,
  };
  delete env.QBIT_PERSONAL_SOURCE;
  const run = () => spawnSync(process.execPath, [join(root, "bin", "qbit.mjs")], { env, encoding: "utf8" });
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(readFileSync(s.target, "utf8"), "# Mine\nrule one\n");
  assert.ok(first.stderr.trim().split("\n").length <= 12); // first run also prints the setup summary (D43)
  assert.match(first.stderr, /imported/);
  const second = run();
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stderr.trim(), "");
});

test("S1 {P} is <home>/AGENTS.md: the file the import writes, Pi's context file and the core's pointer", () => {
  const s = setup("x");
  const l = buildLaunch({ env: { QBIT_HOME: s.home }, argv: [], userHome: s.userHome, packageRoot: root });
  const p = personalRulesPath(l.env, s.userHome);
  assert.equal(p, join(s.home, "AGENTS.md"));
  assert.equal(p, s.target);
  const filled = buildInjection({ rulesDir, personalPath: p, mode: "organic" });
  assert.ok(filled.includes(p));
  assert.ok(!filled.includes("{P}"));
});

test("S1 the core keeps the D28 precedence text (set aside; host instruction; security exception)", () => {
  const core = loadCore(rulesDir);
  assert.match(core, /A personal rule that contradicts a qbit-ai rule does not apply: report it as Set aside/);
  assert.match(core, /A personal rule against a host built-in instruction wins, except its security policy/);
});
