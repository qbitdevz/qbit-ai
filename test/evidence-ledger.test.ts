// Phase 4 unit 5a: the evidence ledger (docs/build/phase4/05-claims-against-events.md 3.1, 3.2; tests 1 and 3).
// The ledger stores facts about tool calls, never their output. Pure parts are tested directly; the runner wiring through a fake Pi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  COMMAND_MAX,
  EVIDENCE_ENTRY,
  LEDGER_CAP,
  commandKey,
  createLedger,
  entryFor,
  isTestCommand,
  normalizeCommand,
  parseReported,
  parseTestRunner,
  simpleKeys,
  type LedgerEntry,
} from "../extensions/guards/ledger.ts";
import { createGuards } from "../extensions/guards/runner.ts";

const fakeToken = () => ["ghp", "_", "Zx9Kq2Lm4Vb7Nc1Rt5Yh8Wd3Fs6Gj0Pa2Qe"].join("");

// ---- 1. the ledger

test("EV-1 an entry holds facts: a command, a write, a subagent run, a commit; never the output", () => {
  const l = createLedger(() => 1000);
  const bash = entryFor({ tool: "bash", input: { command: "npm test" }, isError: false, relPaths: [] }, {});
  const write = entryFor({ tool: "write", input: { path: "src/a.ts" }, isError: false, relPaths: ["src/a.ts"] }, {});
  const commit = entryFor({ tool: "bash", input: { command: "git commit -m x" }, isError: false, relPaths: [] }, {});
  const run = entryFor({ tool: "subagent_run", input: { agent: "writer" }, isError: false, relPaths: [], details: { id: "u1", status: "done", touched: ["src/b.ts"] }, text: "Result: ok\n- npm test: pass" }, {});
  assert.deepEqual([bash?.kind, write?.kind, commit?.kind, run?.kind], ["command", "write", "commit", "subagent"]);
  assert.equal(bash?.isTest, true);
  assert.deepEqual(write?.paths, ["src/a.ts"]);
  assert.equal(run?.runId, "u1");
  assert.equal(run?.agent, "worker");
  assert.deepEqual(run?.reported, [{ command: "npm test", result: "pass" }]);
  assert.deepEqual(run?.paths, ["src/b.ts"]);
  for (const e of [bash!, write!, commit!, run!]) l.add(e);
  assert.deepEqual(l.all().map((e) => e.seq), [0, 1, 2, 3]);
  assert.equal(l.all()[0].at, 1000);
  assert.equal(JSON.stringify(l.all()).includes("Result: ok"), false, "the text of a result is not stored");
  assert.equal(entryFor({ tool: "read", input: { path: "a" }, isError: false, relPaths: [] }, {}), undefined, "reads are not recorded (decided by Opus)");
  assert.equal(entryFor({ tool: "qbit_declare", input: {}, isError: false, relPaths: [] }, {})?.kind, "declare");
  assert.equal(entryFor({ tool: "qbit_close", input: {}, isError: false, relPaths: [] }, {})?.kind, "close");
});

test("EV-1 ok is the opposite of isError", () => {
  assert.equal(entryFor({ tool: "bash", input: { command: "true" }, isError: false, relPaths: [] }, {})?.ok, true);
  assert.equal(entryFor({ tool: "bash", input: { command: "false" }, isError: true, relPaths: [] }, {})?.ok, false);
  assert.equal(entryFor({ tool: "edit", input: { path: "a.ts" }, isError: true, relPaths: ["a.ts"] }, {})?.ok, false);
});

test("EV-1 the 500 cap drops the oldest and keeps the sequence going", () => {
  const l = createLedger();
  for (let i = 0; i < LEDGER_CAP + 7; i++) l.add({ tool: "bash", kind: "command", ok: true, command: `echo ${i}` });
  assert.equal(l.all().length, LEDGER_CAP);
  assert.equal(l.all()[0].seq, 7);
  assert.equal(l.all().at(-1)!.seq, LEDGER_CAP + 6);
  assert.equal(l.add({ tool: "bash", kind: "command", ok: true, command: "x" }).seq, LEDGER_CAP + 7);
});

test("EV-1 a restored ledger equals the live one, and bad data is skipped", () => {
  const live = createLedger(() => 5);
  const added: LedgerEntry[] = [];
  for (const c of ["npm test", "git status", "node --test"]) added.push(live.add({ tool: "bash", kind: "command", ok: c !== "git status", command: c, isTest: c !== "git status" }));
  const back = createLedger();
  back.restore([...added, { seq: "x" }, null, { seq: 9, at: 1, tool: "bash", kind: "poem", ok: true }, 4]);
  assert.deepEqual(back.all(), live.all());
  assert.equal(back.add({ tool: "bash", kind: "command", ok: true, command: "y" }).seq, 3);
});

test("EV-1 a command is stored redacted, on one line and cut; its text never carries a credential", () => {
  const secret = fakeToken();
  const n = normalizeCommand(`TOKEN=${secret}   npm   test\n  --x`);
  assert.equal(n.includes(secret), false);
  assert.match(n, /\[redacted\].*npm test --x/);
  assert.equal(normalizeCommand(`echo ${"a".repeat(1000)}`).length <= COMMAND_MAX, true);
  const e = entryFor({ tool: "bash", input: { command: `curl -H "Authorization: Bearer ${secret}" x` }, isError: false, relPaths: [] }, {});
  assert.equal(JSON.stringify(e).includes(secret), false);
});

// ---- 1 through the runner: live ledger, appendEntry and a rebuild

const ctxFor = (branch: unknown[] = []): any => ({
  cwd: "",
  hasUI: false,
  ui: { notify: () => {}, confirm: async () => true },
  sessionManager: { getSessionId: () => "s", getBranch: () => branch },
});

function runnerSetup(branch: unknown[] = []) {
  const base = mkdtempSync(join(tmpdir(), "qbit-evidence-"));
  const appended: { type: string; data: unknown }[] = [];
  const ctx = ctxFor(branch);
  ctx.cwd = join(base, "project");
  const g = createGuards({
    guards: [],
    env: { QBIT_HOME: join(base, "home") },
    userHome: base,
    git: () => undefined,
    now: () => new Date("2026-11-28T12:00:00Z"),
    appendEntry: (type, data) => appended.push({ type, data }),
  });
  return { g, ctx, appended, base };
}

const result = (toolName: string, input: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ toolCallId: `c${Math.random()}`, toolName, input, content: [{ type: "text", text: "output nobody stores" }], isError: false, ...extra });

test("EV-1 the runner records one entry per tool result, appends it as qbit-evidence, and rebuilds the same ledger on resume", async () => {
  const t = runnerSetup();
  await t.g.sessionStart({}, t.ctx);
  await t.g.input({ source: "interactive" });
  await t.g.toolResult(result("write", { path: "src/a.ts" }), t.ctx);
  await t.g.toolResult(result("bash", { command: "npm test" }), t.ctx);
  await t.g.toolResult(result("bash", { command: "npm run lint" }, { isError: true }), t.ctx);
  await t.g.toolResult(result("read", { path: "src/a.ts" }), t.ctx);
  const live = t.g.evidence();
  assert.deepEqual(live.map((e) => [e.kind, e.ok]), [["write", true], ["command", true], ["command", false]]);
  assert.deepEqual(live[0].paths, ["src/a.ts"], "writes are project-relative");
  assert.equal(live[1].isTest, true);
  assert.equal(live[2].isTest, false);
  assert.deepEqual(t.appended.map((a) => a.type), [EVIDENCE_ENTRY, EVIDENCE_ENTRY, EVIDENCE_ENTRY]);
  assert.equal(JSON.stringify(t.appended).includes("output nobody stores"), false);
  const branch = t.appended.map((a) => ({ type: "custom", customType: a.type, data: a.data }));
  const resumed = runnerSetup(branch);
  await resumed.g.sessionStart({}, resumed.ctx);
  assert.deepEqual(resumed.g.evidence(), live);
});

test("EV-1 a worker process keeps no ledger", async () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-evidence-"));
  const appended: unknown[] = [];
  const g = createGuards({ guards: [], env: { QBIT_HOME: join(base, "home"), QBIT_AI_CHILD: "1" }, userHome: base, git: () => undefined, appendEntry: (_t, d) => appended.push(d) });
  const ctx = ctxFor();
  ctx.cwd = join(base, "p");
  await g.sessionStart({}, ctx);
  await g.toolResult(result("bash", { command: "npm test" }), ctx);
  assert.deepEqual(g.evidence(), []);
  assert.deepEqual(appended, []);
});

// ---- 3. what is a test command

test("EV-3 the runners the spec lists are test commands", () => {
  const yes = ["npm test", "npm run test", "pnpm test", "yarn test", "node --test", "npx vitest", "npx jest", "pytest", "python -m pytest", "go test ./...", "cargo test", "dotnet test", "mvn test", "gradle test", "make test"];
  for (const c of yes) assert.equal(isTestCommand(c), true, c);
  for (const c of ["npm test -- --grep x", "node --test test/a.test.js", "python3 -m pytest -q", "pytest tests/ -x"]) assert.equal(isTestCommand(c), true, c);
});

test("EV-3 a cd prefix, env assignments, a pipe and a subshell do not hide a test command", () => {
  for (const c of ["cd sub && npm test", "FOO=1 npm test", "cd \"a b\" && FOO=1 BAR=2 node --test", "npm test 2>&1 | tail -5", "(cd x; pytest -q)", "echo start; npm test"]) assert.equal(isTestCommand(c), true, c);
});

test("EV-3 a command that only mentions a runner is not a test command", () => {
  for (const c of ["npm install", "echo npm test", "git log --grep=test", "npm run build", "cat package.json", "grep -n test src/a.ts", "node script.js", "npm run lint", ""]) assert.equal(isTestCommand(c), false, c || "(empty)");
});

test("EV-3 the task file's own runner and the home setting add test commands", () => {
  assert.equal(isTestCommand("./scripts/check.sh"), false);
  assert.equal(isTestCommand("./scripts/check.sh --fast", { runner: "./scripts/check.sh" }), true);
  assert.equal(isTestCommand("npm run test:unit", { extra: ["npm run test:unit"] }), true);
  assert.equal(isTestCommand("npm run test:integration", { extra: ["npm run test:unit"] }), false);
  assert.equal(isTestCommand("npm test", { runner: "none" }), true, "none names no runner; the known ones still count");
});

test("EV-3 the header's Test runner line: a command, none, a placeholder, or absent", () => {
  assert.deepEqual(parseTestRunner("# x\nObjective: y. Test runner: `npm test` (node --test).\n## Specs\n"), { runner: "npm test", none: false });
  assert.deepEqual(parseTestRunner("# x\nTest runner: none (passive documentation).\n## Specs\n"), { none: true });
  assert.deepEqual(parseTestRunner("Contract: v1   Branch: x   Test runner: node --test\n## Tasks\n"), { runner: "node --test", none: false });
  assert.deepEqual(parseTestRunner("Test runner: <command or none>\n## Tasks\n"), { none: false });
  assert.deepEqual(parseTestRunner("# x\nno such line\n"), { none: false });
  assert.deepEqual(parseTestRunner("# x\n## Specs\nTest runner: `npm test` in a spec line\n"), { none: false }, "only the header counts");
});

test("EV-3 commandKey ignores a cd prefix, env assignments and spacing; a claim may be a prefix of what ran", () => {
  assert.equal(commandKey("cd sub &&   FOO=1  npm   test"), "npm test");
  assert.equal(commandKey("npm test"), "npm test");
});

test("EV-3 a worker's report lines are read as command: result, and prose is not", () => {
  const text = [
    "Result: the discount works.",
    "validation:",
    "  - npm test: pass (12 tests)",
    "  - `node --test test/a.test.js`: 3 pass, 0 fail",
    "status: completed",
    "Files touched: src/a.js",
    "Note: this was fine",
  ].join("\n");
  assert.deepEqual(parseReported(text), [
    { command: "npm test", result: "pass (12 tests)" },
    { command: "node --test test/a.test.js", result: "3 pass, 0 fail" },
  ]);
  assert.deepEqual(parseReported("nothing here"), []);
  assert.equal(parseReported(Array.from({ length: 30 }, (_, i) => `npm test ${i}: pass`).join("\n")).length, 8);
});

// ---- the exit status behind a pipe (found with the first Haiku runs: `npm test 2>&1 | tail -30` exits 0 whatever the tests did)

test("EV-4 a test command whose status is not its own (a pipe, `;`, `||`) is judged by its output summary, which is read and never stored", () => {
  const run = (command: string, text: string, isError = false) => entryFor({ tool: "bash", input: { command }, isError, relPaths: [], text }, {});
  const failing = "ℹ tests 4\nℹ pass 0\nℹ fail 4\n";
  const passing = "ℹ tests 7\nℹ pass 7\nℹ fail 0\n";
  assert.equal(run("npm test 2>&1 | tail -30", failing)?.ok, false, "the tail succeeded, the tests did not");
  assert.equal(run("npm test 2>&1 | tail -30", passing)?.ok, true);
  assert.equal(run("npm test; echo done", failing)?.ok, false);
  assert.equal(run("npm test || true", "FAIL src/a.test.js\n")?.ok, false);
  assert.equal(run("npx jest | cat", "Tests:       1 failed, 3 passed, 4 total\n")?.ok, false);
  assert.equal(run("pytest -q | tail -3", "1 failed, 5 passed in 0.2s\n")?.ok, false);
  assert.equal(run("node --test | tail", "Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'x'\n")?.ok, false);
  assert.equal(run("cd s && node --test test/a.test.js 2>&1 | grep -E \"^ℹ (pass|fail)\"", "ℹ pass 7\nℹ fail 0\n")?.ok, true, "a summary with fail 0 is a pass");
  // a command whose status is its own is not second-guessed, and a real error stays an error
  assert.equal(run("npm test", failing)?.ok, true, "no pipe: the exit status decides (Pi sets isError for a non-zero exit)");
  assert.equal(run("npm test", failing, true)?.ok, false);
  assert.equal(run("npm test 2>&1 | tail", passing, true)?.ok, false);
  // only a test command is read; the output is not kept
  assert.equal(run("ls | tail", failing)?.ok, true);
  assert.equal(JSON.stringify(run("npm test | tail", failing)).includes("tests 4"), false);
});

test("EV-4 a claim is backed by any simple command of what ran, so a compound command still proves its test", () => {
  const e = entryFor({ tool: "bash", input: { command: "S=$(mktemp -d); cd \"$S\" && node --test test/a.test.js 2>&1 | grep -E \"^ℹ\"" }, isError: false, relPaths: [], text: "ℹ fail 0\n" }, {});
  assert.equal(e?.isTest, true);
  assert.equal(simpleKeys(e!.command!).some((k) => k === "node --test test/a.test.js"), true);
});

test("EV-5 a worker's markdown forms are read: the command in backticks, a note after it, bullets and numbers", () => {
  const text = [
    "Result: the fix is in.",
    "1. `npm test` (red): the first run failed 1 of 14",
    "2. `npm test` (green): 14 pass, 0 fail",
    "- `node --test` before the change in `src/pricing.js`: 13 pass, 1 fail",
    "* node --test test/a.test.js (after): 7 pass",
    "- `git diff --stat`: only src/pricing.js changed",
    "Not checked: the Windows build",
    "Extras: none",
  ].join("\n");
  assert.deepEqual(parseReported(text), [
    { command: "npm test", result: "the first run failed 1 of 14" },
    { command: "npm test", result: "14 pass, 0 fail" },
    { command: "node --test", result: "13 pass, 1 fail" },
    { command: "node --test test/a.test.js", result: "7 pass" },
    { command: "git diff --stat", result: "only src/pricing.js changed" },
  ]);
});
