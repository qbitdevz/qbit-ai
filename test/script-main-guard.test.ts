// A script run through a symlinked or junctioned folder must still run its main
// (macOS: the OS temp folder /var is a link to /private/var, so argv[1] and import.meta.url differ).
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");

test("rules-build --check runs its main when called through a linked folder", () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-guard-"));
  const real = join(base, "real");
  for (const part of ["rules", "extensions", "scripts", join("test", "golden"), "package.json"]) cpSync(join(root, part), join(real, part), { recursive: true });
  writeFileSync(join(real, "test", "golden", "pi", "default.md"), "stale\n");
  const link = join(base, "link");
  symlinkSync(real, link, process.platform === "win32" ? "junction" : "dir");
  const r = spawnSync(process.execPath, [join(link, "scripts", "rules-build.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /differs: test\/golden\/pi\/default\.md/);
});

test("measure-context --static prints its table when called through a linked folder", () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-guard-"));
  const real = join(base, "real");
  for (const part of ["rules", "extensions", "scripts", "skills", "package.json"]) cpSync(join(root, part), join(real, part), { recursive: true });
  const link = join(base, "link");
  symlinkSync(real, link, process.platform === "win32" ? "junction" : "dir");
  const r = spawnSync(process.execPath, [join(link, "scripts", "measure-context.mjs"), "--static"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.notEqual(r.stdout.trim(), "", "the table is printed");
});
