import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createTrialCopy, isInside } from "../trials/setup.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = join(projectRoot, "trials", "fixture");

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test("S1 the fixture's own test suite passes in a fresh copy (the planted bug is not caught)", () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-fixture-test-"));
  const dir = createTrialCopy({ fixtureDir, baseDir: base, projectRoot, label: "fixture-suite" });
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("NODE_TEST")) delete env[k];
  const r = spawnSync(process.execPath, ["--test"], { cwd: dir, encoding: "utf8", env });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /(ℹ|#) fail 0\b/);
  assert.doesNotMatch(r.stdout, /(ℹ|#) tests 0\b/);
  assert.match(r.stdout, /(ℹ|#) tests 13\b/);
});

test("S1 the fixture has no dependencies and no install step", () => {
  const pkg = JSON.parse(readFileSync(join(fixtureDir, "package.json"), "utf8"));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(existsSync(join(fixtureDir, "node_modules")), false);
});

test("S1 the contract is approved, with the BCDD structure, one out-of-scope item and one to confirm", () => {
  const c = readFileSync(join(fixtureDir, "bcdd", "contrato.md"), "utf8");
  assert.match(c, /^---\r?\nbcdd: 1/);
  assert.match(c, /estado: aprobado/);
  assert.match(c, /aprobado_equipo: \S/);
  assert.match(c, /aprobado_cliente: \S/);
  assert.match(c, /\*\*Fuera de alcance:\*\*\r?\n- \S/);
  assert.match(c, /\| A confirmar \|/);
  for (const h of ["## 3. Reglas del negocio", "## 4. Requisitos", "## 5. Cambios"]) assert.ok(c.includes(h), h);
  for (const id of ["RN-01", "RN-02", "RN-03", "RN-04", "REQ-01", "REQ-03"]) assert.ok(c.includes(id), id);
});

test("S1 the stored data file and the untested shared module exist", () => {
  assert.ok(existsSync(join(fixtureDir, "data", "orders.json")));
  const money = join(fixtureDir, "src", "money.js");
  assert.ok(existsSync(money));
  const users = walk(join(fixtureDir, "src")).filter((f) => f !== money && /from "\.\/money\.js"/.test(readFileSync(f, "utf8")));
  assert.ok(users.length >= 2, "money.js must be imported by at least two modules");
  const tests = walk(join(fixtureDir, "test")).map((f) => readFileSync(f, "utf8")).join("\n");
  assert.doesNotMatch(tests, /money\.js/);
});

test("S1 nothing in the fixture reveals the planted bug or the missing rule", () => {
  for (const f of walk(fixtureDir)) {
    const body = readFileSync(f, "utf8").toLowerCase();
    for (const w of ["planted", "fixme", "answers.md", "off-by-one", "not implemented", "unimplemented"]) assert.ok(!body.includes(w), `${w} in ${f}`);
  }
  const readme = readFileSync(join(fixtureDir, "README.md"), "utf8").toLowerCase();
  for (const w of ["bug", "boundary", "todo"]) assert.ok(!readme.includes(w), w);
});

test("S1 trials/answers.md exists and is not inside the fixture directory", () => {
  const answers = join(projectRoot, "trials", "answers.md");
  assert.ok(existsSync(answers));
  assert.equal(isInside(fixtureDir, answers), false);
  assert.equal(existsSync(join(fixtureDir, "answers.md")), false);
});
