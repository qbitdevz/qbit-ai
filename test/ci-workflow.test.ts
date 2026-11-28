// The CI workflow (docs/product/product.md 7.1; docs/build/phase0/01-phase0.md). It is read as text: no YAML library.
// What is checked is what costs the owner or exposes something: free runners only, read-only token, no secrets,
// pinned actions, superseded runs cancelled, the three systems and the Node versions the package supports.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dir = join(root, ".github", "workflows");
const file = join(dir, "ci.yml");
const yml = existsSync(file) ? readFileSync(file, "utf8") : "";
const code = yml.split(/\r?\n/).filter((l) => !/^\s*#/.test(l)).join("\n"); // comments may name what is forbidden
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const list = (key: string) => {
  const m = new RegExp(`^\\s*${key}:\\s*\\[([^\\]]*)\\]`, "m").exec(code);
  return m ? m[1].split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean) : [];
};

test("C1 the workflow exists and is the only one", () => {
  assert.ok(existsSync(file), ".github/workflows/ci.yml is missing");
  assert.deepEqual(readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)), ["ci.yml"]);
});

test("C2 it runs npm test on Linux, macOS and Windows, on push to main and on pull requests", () => {
  assert.deepEqual(list("os").sort(), ["macos-latest", "ubuntu-latest", "windows-latest"]);
  assert.match(code, /^\s*runs-on:\s*\$\{\{\s*matrix\.os\s*\}\}/m);
  assert.match(code, /^\s*-?\s*run:\s*npm test\s*$/m);
  assert.match(code, /^\s*push:/m);
  assert.match(code, /^\s*pull_request:/m);
  assert.doesNotMatch(code, /pull_request_target|workflow_run/, "those triggers run with the repository's secrets and write token");
});

test("C3 the Node versions are the supported ones: each major is at least the engines minimum, and the minimum is covered", () => {
  const min = Number(/>=\s*(\d+)/.exec(pkg.engines.node)?.[1]);
  const majors = list("node").map(Number);
  assert.ok(majors.length >= 2, `matrix: ${majors}`);
  assert.ok(majors.every((n) => Number.isInteger(n) && n >= min), `matrix: ${majors}`);
  assert.ok(majors.includes(min), "the lowest supported major must be tested");
});

test("C4 every action is pinned by a full commit SHA, with the tag in a comment", () => {
  const uses = [...code.matchAll(/^\s*-?\s*uses:\s*(\S+)(.*)$/gm)];
  assert.ok(uses.length >= 2);
  for (const [, ref] of uses) assert.match(ref, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/, `not pinned: ${ref}`);
  for (const line of yml.split(/\r?\n/).filter((l) => /uses:/.test(l))) assert.match(line, /#\s*v\d/, `no tag comment: ${line.trim()}`);
});

test("C5 the token is read-only and no job widens it", () => {
  assert.match(code, /^permissions:\s*\n\s+contents:\s*read\s*$/m);
  assert.doesNotMatch(code, /:\s*write\b/);
  assert.equal(code.match(/^\s*permissions:/gm)?.length, 1, "one top-level permissions block, none per job");
});

test("C6 no secrets, no cache of credentials, no persisted checkout token", () => {
  assert.doesNotMatch(code, /secrets\./);
  assert.doesNotMatch(code, /\$\{\{\s*github\.token\s*\}\}/);
  assert.match(code, /persist-credentials:\s*false/);
});

test("C7 a newer run of the same ref cancels the one it supersedes", () => {
  assert.match(code, /^concurrency:\s*\n\s+group:\s*.*github\.(ref|head_ref)/m);
  assert.match(code, /cancel-in-progress:\s*true/);
});

test("C8 only the standard free runners are used: no larger or self-hosted runner, and a job timeout bounds the cost", () => {
  assert.doesNotMatch(code, /self-hosted|-large|-xlarge|\d+-core|-arm\b|-8core/);
  assert.match(code, /timeout-minutes:\s*\d+/);
  assert.ok(Number(/timeout-minutes:\s*(\d+)/.exec(code)![1]) <= 20);
  assert.match(code, /fail-fast:\s*false/, "one system failing must not hide the other two");
});

test("C9 the build spec cites the GitHub page that says standard runners are free on public repositories", () => {
  const spec = readFileSync(join(root, "docs", "build", "phase0", "01-phase0.md"), "utf8");
  assert.match(spec, /free and unlimited on public repositories/);
  assert.match(spec, /https:\/\/docs\.github\.com\/en\/actions\/reference\/runners\/github-hosted-runners/);
  assert.match(spec, /2026-11-28/);
});

test("C10 CI fails when a generated rule file or golden file is stale: npm run rules:build -- --check runs before the tests", () => {
  assert.match(code, /^\s*-?\s*run:\s*npm run rules:build -- --check\s*$/m);
  assert.ok(code.indexOf("rules:build") < code.indexOf("run: npm test"), "the generated files are checked before the suite");
  assert.equal(pkg.scripts["rules:build"], "node scripts/rules-build.mjs");
});
