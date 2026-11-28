// docs/build/wave3/01-wave3.md section 2 and tests 1 to 7. Fake credentials: none needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { R21, findCommitId, findWorktreeTmpdir, isTestPath } from "../extensions/guards/r21.ts";
import { GUARDS } from "../extensions/guards/registry.ts";
import { GUARD_IDS } from "../extensions/guards/types.ts";

function fx(env: Record<string, string> = {}, settings?: unknown) {
  const base = mkdtempSync(join(tmpdir(), "qbit-r21-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  if (settings !== undefined) {
    writeFileSync(join(home, "settings.json"), JSON.stringify(settings));
  }
  const ctx: any = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s" },
  };
  const g = createGuards({ guards: [R21], env: { QBIT_HOME: home, ...env }, userHome: base, now: () => new Date("2026-11-28T10:00:00.000Z"), git: () => undefined });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const write = (path: string, content: string, tool = "write") =>
    g.toolCall({ toolName: tool, toolCallId: "c", input: tool === "write" ? { path, content } : { path, edits: [{ oldText: "a", newText: content }] } }, ctx);
  return { base, home, project, g, ctx, events, write };
}

const SHA = "a1b2c3d4e5f6";

test("1 a test reading git history at a literal commit id is blocked, with an event; refs pass", async () => {
  const f = fx();
  const r: any = await f.write("test/x.test.ts", `execSync("git show ${SHA}");`);
  assert.match(r.reason, /^R21 Blocked: this test reads git history at a literal commit id \(a1b2c3d4e5f6\)\. /);
  const ev = f.events().find((e) => e.guard === "R21");
  assert.equal(ev.outcome, "denied");
  assert.equal(ev.detail, "commit id");
  for (const ok of ["git show HEAD~1", "git log main", "git show v1.2.3", "git diff HEAD..origin/main"]) {
    assert.equal(await f.write("test/y.test.ts", ok), undefined, ok);
  }
});

test("2 the id check wants a digit and a letter, or 40 characters, on a git history line", () => {
  assert.equal(findCommitId(`git show ${"a".repeat(40)}`), "a".repeat(40));
  assert.equal(findCommitId("git show defaced"), undefined);
  assert.equal(findCommitId("git log -n 1234567"), undefined);
  assert.equal(findCommitId(`const id = "${SHA}";`), undefined);
  assert.equal(findCommitId(`execFileSync("git", ["log", "--format=%H", "${SHA}..HEAD"])`), SHA);
  assert.equal(findCommitId(`git -C dir cat-file -p ${SHA}:README.md`), SHA);
  assert.equal(findCommitId(`git commit -m "see ${SHA}"`), undefined);
});

test("3 edit and write content shapes are all linted", async () => {
  const f = fx();
  assert.ok(await f.write("test/a.test.ts", `git show ${SHA}`, "edit"));
  for (const key of ["newText", "new_text", "new_string", "content", "file_text"]) {
    const r: any = await f.g.toolCall({ toolName: "edit", toolCallId: "c", input: { path: "test/a.test.ts", [key]: `git show ${SHA}` } }, f.ctx);
    assert.ok(r?.block, key);
  }
  const r: any = await f.g.toolCall({ toolName: "edit", toolCallId: "c", input: { path: "test/a.test.ts", edits: [{ new_string: `git show ${SHA}` }] } }, f.ctx);
  assert.ok(r?.block);
  const old: any = await f.g.toolCall({ toolName: "edit", toolCallId: "c", input: { path: "test/a.test.ts", oldText: `git show ${SHA}`, newText: "x" } }, f.ctx);
  assert.equal(old, undefined);
});

test("4 TMPDIR inside the worktree is blocked; outside values pass", () => {
  const root = "/p/proj";
  const bad = [
    "TMPDIR=./scratch npm test",
    "export TMPDIR=.",
    'process.env.TMPDIR = process.cwd() + "/t";',
    'process.env["TMPDIR"] = join(__dirname, "t");',
    'spawn("x", { env: { TMPDIR: "tmp" } })',
    "TMPDIR=$PWD/t make",
    'TMPDIR="$(pwd)/t" make',
    "TMPDIR=/p/proj/scratch make",
    "TMPDIR=scratch make",
  ];
  for (const text of bad) assert.ok(findWorktreeTmpdir(text, root), text);
  const good = [
    "process.env.TMPDIR = os.tmpdir();",
    'process.env.TMPDIR = mkdtempSync(join(tmpdir(), "x"));',
    "TMPDIR=/tmp/x make",
    "TMPDIR=../scratch make",
    "TMPDIR=/elsewhere/t make",
    "process.env.TMPDIR = scratchDir;",
    "TMPDIR=$(mktemp -d) make",
    "TMPDIR= make",
    "echo $TMPDIR",
  ];
  for (const text of good) assert.equal(findWorktreeTmpdir(text, root), undefined, text);
});

test("4b a blocked TMPDIR write names the rule and writes an event", async () => {
  const f = fx();
  const r: any = await f.write("tests/t.test.ts", "process.env.TMPDIR = process.cwd();");
  assert.match(r.reason, /^R21 Blocked: this test sets TMPDIR inside the worktree\. Scratch lives outside it/);
  assert.equal(f.events().at(-1).detail, "tmpdir");
  const abs: any = await f.write("tests/t2.test.ts", `TMPDIR=${f.project.split("\\").join("/")}/scratch npm test`);
  assert.ok(abs?.block);
});

test("5 only test files are linted", async () => {
  const f = fx();
  assert.equal(await f.write("src/a.ts", `git show ${SHA}`), undefined);
  for (const p of ["tests/a.ts", "src/__tests__/a.ts", "src/a.spec.ts", "test_x.py", "pkg/x_test.go", "e2e/a.ts", "src/a.test.mjs"]) {
    assert.ok(((await f.write(p, `git show ${SHA}`)) as any)?.block, p);
  }
  assert.equal(isTestPath("src/contest.ts"), false);
  assert.equal(isTestPath("src/latest/a.ts"), false);
  assert.equal(isTestPath("Tests/A.ts"), true);
});

test("6 guards.R21 off skips it; it also runs in a worker", async () => {
  const off = fx({}, { guards: { R21: "off" } });
  assert.equal(await off.write("test/x.test.ts", `git show ${SHA}`), undefined);
  assert.equal(off.events().length, 0);
  const child = fx({ QBIT_AI_CHILD: "1", QBIT_AI_ROLE: "explore" });
  assert.ok(((await child.write("test/x.test.ts", `git show ${SHA}`)) as any)?.block);
});

test("7 registry order and the setting id", () => {
  assert.deepEqual(GUARDS.map((g) => g.id), ["A12", "R44-hard", "R44", "A15", "A14", "R21", "A04", "R09", "R15", "A08"]);
  assert.ok((GUARD_IDS as readonly string[]).includes("R21"));
  assert.ok((GUARD_IDS as readonly string[]).includes("R35"));
});

test("8 a non-write tool and a path with no text are allowed", async () => {
  const f = fx();
  assert.equal(await f.g.toolCall({ toolName: "read", toolCallId: "c", input: { path: "test/a.test.ts" } }, f.ctx), undefined);
  assert.equal(await f.g.toolCall({ toolName: "write", toolCallId: "c", input: { path: "test/a.test.ts" } }, f.ctx), undefined);
});
