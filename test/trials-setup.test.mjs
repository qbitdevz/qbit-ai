import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { isInside, sanitizeLabel, planTarget, createTrialCopy } from "../trials/setup.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = join(projectRoot, "trials", "fixture");

function listing(dir, prefix = "") {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...listing(p, `${prefix}${name}/`));
    else out.push(`${prefix}${name}:${statSync(p).size}`);
  }
  return out;
}

test("S1 isInside: same path and children are inside; siblings with a shared prefix and parents are not", () => {
  const root = resolve("/work/proj");
  assert.equal(isInside(root, root), true);
  assert.equal(isInside(root, join(root, "a", "b")), true);
  assert.equal(isInside(root, resolve("/work/proj-other")), false);
  assert.equal(isInside(root, resolve("/work")), false);
  assert.equal(isInside(root, join(root, "..", "x")), false);
});

test("S1 sanitizeLabel keeps lowercase letters, digits and dashes only", () => {
  assert.equal(sanitizeLabel("Task A / arm!"), "task-a-arm");
  assert.equal(sanitizeLabel("  "), "run");
  assert.equal(sanitizeLabel(undefined), "run");
  assert.equal(sanitizeLabel("../../etc"), "etc");
});

test("S1 planTarget puts the copy under the base directory with a prefix, label and suffix", () => {
  const base = resolve("/tmp-base");
  const root = resolve("/work/proj");
  const t = planTarget({ baseDir: base, projectRoot: root, label: "A b", suffix: "xyz" });
  assert.equal(t, join(base, "qbit-trial-a-b-xyz"));
});

test("S1 planTarget refuses a base inside the project root, or the project root itself", () => {
  const root = resolve("/work/proj");
  assert.throws(() => planTarget({ baseDir: join(root, "trials", "tmp"), projectRoot: root, label: "a", suffix: "1" }), /inside the project/);
  assert.throws(() => planTarget({ baseDir: root, projectRoot: root, label: "a", suffix: "1" }), /inside the project/);
});

test("S1 createTrialCopy copies the fixture, makes one git commit and leaves the fixture untouched", () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-setup-test-"));
  const before = listing(fixtureDir);
  const dir = createTrialCopy({ fixtureDir, baseDir: base, projectRoot, label: "t" });
  assert.equal(isInside(base, dir), true);
  assert.ok(existsSync(join(dir, "bcdd", "contrato.md")));
  assert.ok(existsSync(join(dir, "package.json")));
  assert.ok(existsSync(join(dir, ".git")));
  assert.equal(existsSync(join(dir, "answers.md")), false);
  const count = spawnSync("git", ["rev-list", "--count", "HEAD"], { cwd: dir, encoding: "utf8" });
  assert.equal(count.stdout.trim(), "1");
  const status = spawnSync("git", ["status", "--porcelain"], { cwd: dir, encoding: "utf8" });
  assert.equal(status.stdout.trim(), "");
  assert.deepEqual(listing(fixtureDir), before);
  assert.equal(existsSync(join(fixtureDir, ".git")), false);
});

test("S1 two copies never share a directory", () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-setup-test-"));
  const a = createTrialCopy({ fixtureDir, baseDir: base, projectRoot, label: "t" });
  const b = createTrialCopy({ fixtureDir, baseDir: base, projectRoot, label: "t" });
  assert.notEqual(a, b);
});

test("S1 createTrialCopy refuses a base inside the project and creates nothing there", () => {
  const base = join(projectRoot, "trials", "should-not-exist");
  assert.throws(() => createTrialCopy({ fixtureDir, baseDir: base, projectRoot, label: "t" }), /inside the project/);
  assert.equal(existsSync(base), false);
});

test("S1 the command prints one path under the OS temp directory", () => {
  const r = spawnSync(process.execPath, [join(projectRoot, "trials", "setup.mjs"), "cli-test"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout.trim();
  assert.equal(out.split(/\r?\n/).length, 1);
  assert.equal(isInside(tmpdir(), out), true);
  assert.equal(isInside(projectRoot, out), false);
  assert.ok(existsSync(join(out, ".git")));
  assert.ok(readFileSync(join(out, "package.json"), "utf8").length > 0);
});
