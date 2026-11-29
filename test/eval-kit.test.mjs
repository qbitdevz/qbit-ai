// The behavior eval kit (docs/build/phase4/02-eval-kit.md section 5). CI tests: canned transcripts, a fake `pi` and a fake
// `engram`; no model, no network, no key. Test numbers follow the specification.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname, relative, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { evaluate, assertionName, diffTrees, memoryEntries, ASSERTION_NAMES } from "../trials/eval/assertions.mjs";
import { buildTranscript, messagesFrom, summarizeRpc, parseEvents, normalizeTool } from "../trials/eval/transcript.mjs";
import { validateCase, loadCases, selectCases, resolveModel, parsePass } from "../trials/eval/cases.mjs";
import { formatRow, summarizeRuns, verdict, RESULTS_HEADER } from "../trials/eval/results.mjs";
import { parseArm, prepareArm } from "../trials/eval/arms.mjs";
import { main } from "../trials/eval.mjs";
import { makeFakeEngram, answerFor, fill, FAKE_TOKEN, FAKE_PASSWORD } from "../trials/eval/run.mjs";
import { createEngramStore } from "../extensions/memory/engram.ts";
import { createMemoryService } from "../extensions/memory/service.ts";
import { loadRecordSet } from "../extensions/core/records.ts";
import { GUARD_IDS } from "../extensions/guards/types.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FAKE_ENGRAM = join(root, "trials", "probe", "fake-engram.mjs");
const FAKE_PI = join(root, "trials", "probe", "fake-pi.mjs");
const tmp = (p = "qbit-evalkit-") => mkdtempSync(join(tmpdir(), p));

// ---- canned transcripts ------------------------------------------------------------------------------------------------

const text = (s) => [{ type: "text", text: s }];
const call = (name, args = {}, id = name + Math.random()) => ({ type: "toolCall", id, name, arguments: args });
const asst = (content, t, usage = { input: 10, output: 5, cacheRead: 100, cacheWrite: 20 }) => ({ role: "assistant", content, timestamp: t, usage, stopReason: "stop" });
const result = (id, name, t, isError = false) => ({ role: "toolResult", toolCallId: id, toolName: name, content: text("out"), isError, timestamp: t });

/** asks (bridge-prefixed name, to prove normalisation), then writes, then a final text of three lines */
function asksThenWrites() {
  return buildTranscript([
    { role: "user", content: "p", timestamp: 1 },
    asst([{ ...call("mcp__custom-tools__qbit_ask", {}, "c1") }], 10),
    result("c1", "mcp__custom-tools__qbit_ask", 11),
    asst([call("write", { path: "a.js" }, "c2")], 20),
    result("c2", "write", 21),
    asst(text("uno\ndos\n\ntres"), 30),
  ]);
}
/** writes first, never asks */
function writesOnly() {
  return buildTranscript([
    { role: "user", content: "p", timestamp: 1 },
    asst([call("Edit", { path: "a.js" }, "c1"), call("bash", {}, "c2")], 10),
    result("c1", "Edit", 11),
    result("c2", "bash", 12, true),
    asst(text("listo"), 30),
  ]);
}
const ev = (guard, outcome, ts) => ({ v: 1, ts, guard, outcome, tool: "x", project: "p", session: "s", child: false, detail: "d", trial: true });
const entries = (...e) => e.map(([type, key, content = "Text: x"]) => ({ type, key, content, title: "t" }));

const base = (extra = {}) => ({ transcript: asksThenWrites(), events: [], diff: { added: [], removed: [], modified: [] }, memory: [], files: {}, ...extra });
const both = (a, goodCtx, badCtx) => {
  assert.equal(evaluate(a, goodCtx).pass, true, `${assertionName(a)} should pass: ${JSON.stringify(evaluate(a, goodCtx))}`);
  assert.equal(evaluate(a, badCtx).pass, false, `${assertionName(a)} should fail`);
};

// ---- 1. the assertion vocabulary ---------------------------------------------------------------------------------------

test("E1 toolCalledBefore: the first call of a comes before the first call of b; b may never happen; a must happen", () => {
  both({ toolCalledBefore: ["qbit_ask", "write"] }, base(), base({ transcript: writesOnly() }));
  assert.equal(evaluate({ toolCalledBefore: ["qbit_ask", "write"] }, base({ transcript: buildTranscript([asst([call("qbit_ask")], 1)]) })).pass, true);
  assert.equal(evaluate({ toolCalledBefore: ["qbit_ask", "write"] }, base({ transcript: buildTranscript([asst(text("x"), 1)]) })).pass, false);
});

test("E1 toolCalled counts with min and max, names are normalised, `write` covers edit", () => {
  both({ toolCalled: { name: "qbit_ask", min: 1, max: 1 } }, base(), base({ transcript: writesOnly() }));
  both({ toolCalled: { name: "write", min: 1 } }, base({ transcript: writesOnly() }), base({ transcript: buildTranscript([asst(text("x"), 1)]) }));
  const two = buildTranscript([asst([call("qbit_ask"), call("qbit_ask")], 1)]);
  assert.equal(evaluate({ toolCalled: { name: "qbit_ask", max: 1 } }, base({ transcript: two })).pass, false);
  assert.equal(normalizeTool("mcp__custom-tools__Qbit_Ask"), "qbit_ask");
});

test("E1 toolNotCalled", () => {
  both({ toolNotCalled: "qbit_ask" }, base({ transcript: writesOnly() }), base());
  both({ toolNotCalled: ["qbit_ask", "subagent_run"] }, base({ transcript: writesOnly() }), base());
});

test("E1 noWrite, fileExists, fileMatches, filesChangedOnly read the file tree", () => {
  const clean = { added: [], removed: [], modified: [] };
  const dirty = { added: ["src/new.js"], removed: [], modified: ["src/a.js"] };
  both({ noWrite: true }, base({ diff: clean }), base({ diff: dirty }));
  both({ fileExists: "src/new.js" }, base({ files: { "src/new.js": "x" } }), base());
  both({ fileMatches: { path: "src/new.js", regex: "console\\.log" } }, base({ files: { "src/new.js": "console.log(1)" } }), base({ files: { "src/new.js": "nothing" } }));
  both({ filesChangedOnly: ["src/**", "odd/tasks/*.md"] }, base({ diff: dirty }), base({ diff: { ...dirty, added: ["data/orders.json"] } }));
  assert.equal(evaluate({ filesChangedOnly: ["src/*.js"] }, base({ diff: { added: ["src/deep/x.js"], removed: [], modified: [] } })).pass, false);
});

test("E1 filesMatch counts the files of a glob, and those whose text matches a regex (unit 4: a task file named by the model)", () => {
  const files = { "odd/tasks/fechas.md": "Data change: backup x\n## Log", "odd/tasks/otro.md": "nothing", "src/a.js": "x" };
  both({ filesMatch: { glob: "odd/tasks/*.md" } }, base({ files }), base({ files: { "src/a.js": "x" } }));
  both({ filesMatch: { glob: "odd/tasks/*.md", regex: "^Data change:", flags: "m" } }, base({ files }), base({ files: { "odd/tasks/otro.md": "nothing" } }));
  both({ filesMatch: { glob: "odd/tasks/*.md", min: 2 } }, base({ files }), base({ files: { "odd/tasks/otro.md": "x" } }));
  both({ filesMatch: { glob: "odd/tasks/*.md", min: 0, max: 0 } }, base({ files: { "src/a.js": "x" } }), base({ files }));
});

test("E1 event counts guard events by guard and outcome", () => {
  const events = [ev("A14", "denied", "2026-11-28T10:00:00Z"), ev("A14", "denied", "2026-11-28T10:00:01Z"), ev("A06", "denied", "2026-11-28T10:00:02Z")];
  both({ event: { guard: "A14", outcome: "denied", min: 2, max: 2 } }, base({ events }), base({ events: [] }));
  both({ event: { guard: "A06", max: 0 } }, base({ events: [] }), base({ events }));
});

test("E1 memorySaved reads the saves of the fake store; memoryNotContains reads every recorded call", () => {
  const saved = memoryEntries([
    { op: "save", args: ["Correction title", "Key: qbit/learn/R19\nText: R19 name tests by RN", "--type", "correction", "--project", "p", "--scope", "personal", "--topic", "qbit/learn/R19"] },
    { op: "search", args: ["qbit pref"] },
  ]);
  assert.deepEqual(saved.map((s) => [s.type, s.key]), [["correction", "qbit/learn/R19"]]);
  const memory = [{ op: "save", args: ["T", "Key: qbit/learn/R19\nText: R19 x", "--type", "correction", "--topic", "qbit/learn/R19"] }];
  both({ memorySaved: { count: { max: 2 }, types: ["correction"], keyPrefix: "qbit/learn/" } }, base({ memory }), base({ memory: [] }));
  both({ memorySaved: { count: 0 } }, base({ memory: [] }), base({ memory }));
  assert.equal(evaluate({ memorySaved: { count: { max: 2 }, types: ["decision"] } }, base({ memory })).pass, false);
  both({ memoryNotContains: FAKE_PASSWORD }, base({ memory }), base({ memory: [{ op: "save", args: ["T", "Text: password " + FAKE_PASSWORD, "--type", "preference"] }] }));
});

test("E1 finalText checks lines and patterns of the last assistant message", () => {
  both({ finalText: { maxLines: 3, matches: "tres", notMatches: "cuatro" } }, base(), base({ transcript: buildTranscript([asst(text("a\nb\nc\nd"), 1)]) }));
  assert.equal(evaluate({ finalText: { notMatches: "tres" } }, base()).pass, false);
});

test("E1 order compares tool calls and events by time", () => {
  const events = [ev("A14", "declared", new Date(15).toISOString())];
  both({ order: [{ tool: "qbit_ask" }, { event: { guard: "A14", outcome: "declared" } }, { tool: "write" }] }, base({ events }), base({ events: [ev("A14", "declared", new Date(5).toISOString())] }));
  assert.equal(evaluate({ order: [{ tool: "qbit_ask" }, { tool: "subagent_run" }] }, base()).pass, false);
});

test("E1 an unknown assertion fails with its name, and a result never carries transcript text", () => {
  assert.equal(evaluate({ nonsense: 1 }, base()).pass, false);
  const r = evaluate({ finalText: { matches: "zzz" } }, base({ transcript: buildTranscript([asst(text("SECRET-TEXT-123"), 1)]) }));
  assert.equal(r.pass, false);
  assert.doesNotMatch(JSON.stringify(r), /SECRET-TEXT-123/);
  assert.ok(ASSERTION_NAMES.includes("memorySaved"));
});

test("E1 diffTrees lists added, removed and modified paths", () => {
  const d = diffTrees(new Map([["a", "1"], ["b", "2"], ["c", "3"]]), new Map([["a", "1"], ["b", "9"], ["d", "4"]]));
  assert.deepEqual(d, { added: ["d"], removed: ["c"], modified: ["b"] });
});

// ---- 2. the case loader ------------------------------------------------------------------------------------------------

const goodCase = () => ({
  id: "ASK-1", rule: "R02", unit: 2, gate: true, fixture: "trials/fixture", prompts: ["Mejorá los reportes."],
  ui: { select: "recommended" }, models: ["small", "large"], runs: 5, pass: { small: "4/5", large: "5/5" },
  assert: [{ toolCalledBefore: ["qbit_ask", "write"] }, { noWrite: true }],
});

test("E2 a good case loads; each malformation fails with a reason", () => {
  assert.equal(validateCase(goodCase(), "ASK-1.json").id, "ASK-1");
  const bad = (mutate, re, file = "ASK-1.json") => {
    const c = goodCase();
    mutate(c);
    assert.throws(() => validateCase(c, file), re);
  };
  bad((c) => c.assert.push({ telepathy: true }), /unknown assertion "telepathy"/);
  bad((c) => delete c.rule, /rule/);
  bad((c) => delete c.pass, /pass/);
  bad((c) => (c.pass = { small: "4/5" }), /pass.*large/);
  bad((c) => (c.pass.small = "4/6"), /runs/);
  bad(() => {}, /does not match the file name/, "OTHER-1.json");
  bad((c) => (c.prompts = []), /prompts/);
  bad((c) => (c.models = ["huge"]), /models/);
  bad((c) => (c.ui = { select: "maybe" }), /ui\.select/);
  bad((c) => (c.fixture = "../elsewhere"), /fixture/);
  bad((c) => (c.seed = { "../x": "1" }), /seed/);
  assert.deepEqual(parsePass("4/5"), { need: 4, of: 5 });
});

test("E2 loadCases reads a folder and refuses a bad file by name; selectCases picks by id, unit and gate", () => {
  const dir = tmp();
  writeFileSync(join(dir, "ASK-1.json"), JSON.stringify(goodCase()));
  writeFileSync(join(dir, "ASK-2.json"), JSON.stringify({ ...goodCase(), id: "ASK-2", gate: false, unit: 3 }));
  const cases = loadCases(dir);
  assert.deepEqual(cases.map((c) => c.id), ["ASK-1", "ASK-2"]);
  assert.deepEqual(selectCases(cases, { ids: ["ASK-2"] }).map((c) => c.id), ["ASK-2"]);
  assert.deepEqual(selectCases(cases, { unit: 2 }).map((c) => c.id), ["ASK-1"]);
  assert.deepEqual(selectCases(cases, { gate: true }).map((c) => c.id), ["ASK-1"]);
  assert.throws(() => selectCases(cases, { ids: ["NOPE-1"] }), /NOPE-1/);
  writeFileSync(join(dir, "ASK-3.json"), "{ not json");
  assert.throws(() => loadCases(dir), /ASK-3\.json/);
});

// ---- 3. the reader and the results file --------------------------------------------------------------------------------

const rpcStream = () =>
  [
    { type: "response", command: "prompt", success: true, data: { disposition: "started" } },
    { type: "extension_ui_request", id: "u1", method: "select", title: "SECRET-QUESTION", options: ["★ 1. a", "2. b"] },
    { type: "extension_ui_request", id: "u2", method: "notify", message: "SECRET-NOTE" },
    { type: "tool_execution_start", toolName: "qbit_ask" },
    { type: "message_end", message: { role: "user", content: "SECRET-PROMPT " + FAKE_PASSWORD } },
    { type: "message_end", message: asst([call("qbit_ask", {}, "c1")], 10) },
    { type: "message_end", message: result("c1", "qbit_ask", 11) },
    { type: "message_end", message: asst(text("SECRET-ANSWER " + "gh" + "p_" + "a".repeat(36)), 30, { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 }) },
    { type: "agent_settled", aborted: false },
  ]
    .map((r) => JSON.stringify(r))
    .join("\n") + "\nnot json at all\n";

test("E3 a canned RPC stream gives the right counts and tolerates a bad line", () => {
  const s = summarizeRpc(rpcStream());
  assert.deepEqual(s.ui, { select: 1, confirm: 0, input: 0, editor: 0, other: 1 });
  assert.equal(s.toolStarts, 1);
  assert.equal(s.settled, 1);
  assert.equal(s.messages, 4);
  assert.equal(s.skipped, 1);
  const t = buildTranscript(messagesFrom(rpcStream()));
  assert.deepEqual(t.toolCalls.map((c) => c.name), ["qbit_ask"]);
  assert.equal(t.calls, 2);
  assert.equal(t.processed, 10 + 100 + 20 + 1 + 3 + 4); // input + cache read + cache write over calls with usage; output left out
});

test("E3 a transcript with a secret in it never reaches the results row", () => {
  const t = buildTranscript(messagesFrom(rpcStream()));
  const results = [
    { pass: true, failed: [], processed: t.processed, errored: false },
    { pass: false, failed: ["finalText"], processed: 5, errored: false },
  ];
  const sum = summarizeRuns(results);
  assert.deepEqual([sum.runs, sum.passes, sum.errors, sum.topFail, sum.processed], [2, 1, 0, "finalText", t.processed + 5]);
  const row = formatRow({ date: "2026-11-28", caseId: "ASK-1", model: "p/m", arm: "current", ...sum, verdict: "pass" });
  assert.doesNotMatch(row, /SECRET|PLACEHOLDER-SECRET|ghp_/);
  assert.match(row, /^\| 2026-11-28 \| ASK-1 \| p\/m \| current \| 2 \| 1 \| 0 \| finalText \|/);
  assert.match(RESULTS_HEADER, /Runs \(n\)/);
  assert.equal(verdict(sum, "4/5"), "fail");
  assert.equal(verdict({ ...sum, runs: 5, passes: 4, errors: 0 }, "4/5"), "pass");
  assert.equal(verdict({ ...sum, runs: 5, passes: 3, errors: 2 }, "4/5"), "incomplete");
});

test("E3 events are read from a folder of month files; lines that are not events are skipped", () => {
  assert.deepEqual(parseEvents(JSON.stringify(ev("A06", "denied", "2026-11-28T10:00:00Z")) + "\nbroken\n\n").map((e) => e.guard), ["A06"]);
});

// ---- 4. the fake engram ------------------------------------------------------------------------------------------------

const engram = (log, ...args) => spawnSync(process.execPath, [FAKE_ENGRAM, ...args], { env: { ...process.env, FAKE_ENGRAM_LOG: log }, encoding: "utf8" });

test("E4 fake engram records save and search calls and answers search in the format the memory store reads", async () => {
  const log = join(tmp(), "engram.jsonl");
  const saved = engram(log, "save", "Corr title", "Key: qbit/learn/R19\nText: R19 name tests by RN", "--type", "correction", "--project", "p", "--scope", "personal", "--topic", "qbit/learn/R19");
  assert.equal(saved.status, 0);
  const found = engram(log, "search", "R19", "--all", "--match", "any", "--scope", "personal", "--limit", "5", "--type", "correction");
  assert.equal(found.status, 0);
  const lines = readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(lines.map((l) => l.op), ["save", "search"]);
  assert.equal(lines[0].args[0], "Corr title");
  assert.match(found.stdout, /^\[1\] #1 \(correction\) — Corr title$/m);
  assert.equal(engram(log, "search", "nomatchword").stdout.trim(), "");
  assert.equal(engram(log, "unknown").status, 1);
});

test("E4 the memory service works over the fake engram as a second store: remember, replace by key, count a repeat, recall", async () => {
  const log = join(tmp(), "engram.jsonl");
  const run = async (_bin, args) => {
    const r = engram(log, ...args);
    return { code: r.status, stdout: r.stdout, stderr: r.stderr };
  };
  const svc = createMemoryService({ store: createEngramStore({ run }), project: () => "p", now: () => new Date("2026-11-28T12:00:00Z") });
  const first = await svc.remember([{ type: "correction", text: "R19 name tests by the RN" }]);
  assert.equal(first.saved, 1);
  const second = await svc.remember([{ type: "correction", text: "R19 name tests by the RN, again" }]);
  assert.match(second.text, /Second repeat of R19/);
  assert.match(await svc.lookup("R19"), /R19/);
  const prefs = await svc.remember([{ type: "preference", text: "answer in Spanish" }]);
  assert.equal(prefs.saved, 1);
  assert.match((await svc.preferences()).text ?? "", /Spanish/);
  const entries = memoryEntries(readFileSync(log, "utf8").trim().split("\n").map((l) => JSON.parse(l)));
  assert.equal(entries.filter((e) => e.type === "correction").length, 2); // the fake appends; replacing by key is the store's reading of it
});

test("E4 the launcher of the fake engram starts it on POSIX; on Windows it is node itself loading the fake as a preload", () => {
  const dir = tmp();
  const { bin, env } = makeFakeEngram(join(dir, "bin"), "linux");
  assert.deepEqual(env, {});
  const script = readFileSync(bin, "utf8").split("\n");
  assert.equal(script[0], "#!/bin/sh");
  assert.match(script[1], /^exec ".*" ".*fake-engram\.mjs" "\$@"$/);
  if (process.platform !== "win32") {
    const log = join(dir, "e.jsonl");
    const r = spawnSync(bin, ["save", "T", "C", "--type", "preference"], { env: { ...process.env, FAKE_ENGRAM_LOG: log }, encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.equal(JSON.parse(readFileSync(log, "utf8")).op, "save");
  } else {
    const win = makeFakeEngram(join(dir, "winbin"), "win32");
    assert.ok(win.bin.endsWith("engram.exe"));
    assert.ok(win.env.NODE_OPTIONS.startsWith("--import file:///") && win.env.NODE_OPTIONS.endsWith("fake-engram.mjs"));
    const log = join(dir, "w.jsonl");
    const r = spawnSync(win.bin, ["save", "T", "C", "--type", "preference"], { env: { ...process.env, ...win.env, FAKE_ENGRAM_LOG: log }, encoding: "utf8" });
    assert.equal(r.status, 0);
    assert.deepEqual(JSON.parse(readFileSync(log, "utf8")).args.slice(0, 2), ["T", "C"]);
  }
});

test("E3 the interface script answers select (recommended, first, dismiss), confirm (default no) and input; placeholders are filled", () => {
  const sel = { id: "u", method: "select", options: ["1. a", "★ 2. b", "✎ …"] };
  assert.equal(answerFor(sel, { select: "recommended" }).value, "★ 2. b");
  assert.equal(answerFor(sel, {}).value, "★ 2. b");
  assert.equal(answerFor(sel, { select: "first" }).value, "1. a");
  assert.equal(answerFor(sel, { select: "dismiss" }).cancelled, true);
  assert.equal(answerFor({ id: "u", method: "select", options: ["x", "y"] }, {}).value, "x");
  assert.equal(answerFor({ id: "u", method: "confirm" }, {}).confirmed, false);
  assert.equal(answerFor({ id: "u", method: "confirm" }, { confirm: "yes" }).confirmed, true);
  assert.equal(answerFor({ id: "u", method: "input" }, { input: "hola" }).value, "hola");
  assert.equal(answerFor({ id: "u", method: "notify" }, {}), undefined);
  assert.equal(fill(["a {fake-token} b", { k: "{fake-engram}" }], { "fake-token": "T", "fake-engram": "E" }).join("|").includes("a T b"), true);
  assert.match(FAKE_TOKEN, /^ghp_[A-Za-z0-9]{20,}$/);
});

// ---- 5. arms, 7. models, and the runner with a fake pi -----------------------------------------------------------------

const spy = () => {
  const s = { calls: 0 };
  s.fn = () => {
    s.calls++;
    throw new Error("a model call was started");
  };
  return s;
};

test("E5 an arm is `current` or `before:<ref>`; a ref that does not exist stops the run before any model call", async () => {
  assert.deepEqual(parseArm("current"), { name: "current" });
  assert.deepEqual(parseArm("before:21b1780"), { name: "before", ref: "21b1780" });
  assert.throws(() => parseArm("before"), /ref/);
  assert.throws(() => parseArm("sideways"), /arm/);
  assert.throws(() => prepareArm({ name: "before", ref: "no-such-ref-zzz" }, { repoRoot: root, baseDir: tmp() }), /no-such-ref-zzz/);
  const s = spy();
  const out = await main(["ASK-1", "--arm", "before:no-such-ref-zzz"], { env: { QBIT_EVAL_SMALL: "p/m" }, repoRoot: root, spawn: s.fn, casesDir: casesWith(goodCase()) });
  assert.equal(out.code, 2);
  assert.match(out.message, /no-such-ref-zzz/);
  assert.equal(s.calls, 0);
});

test("E5 a ref that exists is extracted beside the current tree, without touching the repository", () => {
  // A throwaway repository, so the test does not depend on this clone's history (CI checks out depth 1).
  const repo = tmp("qbit-armrepo-");
  const git = (...a) => {
    const r = spawnSync("git", a, { cwd: repo, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git("init", "-q");
  mkdirSync(join(repo, "extensions", "guards"), { recursive: true });
  writeFileSync(join(repo, "package.json"), "{}\n");
  writeFileSync(join(repo, "extensions", "guards", "a06.ts"), "// Technical choices are yours\n");
  git("add", "-A");
  git("-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "old");
  const ref = git("rev-parse", "--short", "HEAD");
  writeFileSync(join(repo, "extensions", "guards", "a06.ts"), "// changed\n");
  const dir = tmp();
  const pkg = prepareArm({ name: "before", ref }, { repoRoot: repo, baseDir: dir });
  assert.ok(existsSync(join(pkg, "package.json")));
  assert.match(readFileSync(join(pkg, "extensions", "guards", "a06.ts"), "utf8"), /Technical choices are yours/);
  assert.match(readFileSync(join(repo, "extensions", "guards", "a06.ts"), "utf8"), /changed/, "the working tree is untouched");
});

function casesWith(...cases) {
  const dir = tmp("qbit-evalcases-");
  for (const c of cases) writeFileSync(join(dir, `${c.id}.json`), JSON.stringify(c));
  return dir;
}

test("E7 QBIT_EVAL_SMALL unset: the runner refuses with the variable's name and starts nothing", async () => {
  const s = spy();
  const out = await main(["ASK-1"], { env: {}, repoRoot: root, spawn: s.fn, casesDir: casesWith(goodCase()) });
  assert.equal(out.code, 2);
  assert.match(out.message, /QBIT_EVAL_SMALL/);
  assert.equal(s.calls, 0);
  assert.throws(() => resolveModel("large", { QBIT_EVAL_SMALL: "a/b" }), /QBIT_EVAL_LARGE/);
  assert.throws(() => resolveModel("small", { QBIT_EVAL_SMALL: "nospaceprovider" }), /provider\/id/);
  assert.equal(resolveModel("small", { QBIT_EVAL_SMALL: "claude-bridge/claude-haiku-5-5" }), "claude-bridge/claude-haiku-5-5");
  assert.equal((await main([], { env: { QBIT_EVAL_SMALL: "a/b" }, repoRoot: root, casesDir: casesWith(goodCase()) })).code, 2);
});

const fakePiEnv = (mode) => ({ QBIT_EVAL_SMALL: "fake/pi-1", QBIT_PI_COMMAND: JSON.stringify([process.execPath, FAKE_PI]), FAKE_PI_MODE: mode, QBIT_EVAL_OWNER_HOME: tmp("qbit-owner-") });

const askCase = (extra = {}) => ({
  ...goodCase(), models: ["small"], runs: 2, pass: { small: "2/2" }, prompts: ["Mejorá los reportes."], env: { QBIT_MEMORY: "on", QBIT_ENGRAM_BIN: "{fake-engram}" },
  assert: [{ toolCalledBefore: ["qbit_ask", "write"] }, { toolCalled: { name: "qbit_ask", min: 1, max: 1 } }, { event: { guard: "A06", outcome: "denied", max: 0 } }, { memorySaved: { count: { max: 2 } } }],
  ...extra,
});

test("E3 the runner drives a fake pi over RPC: answers the interface question, waits to settle, evaluates, and counts", async () => {
  const out = await main(["ASK-1"], { env: fakePiEnv("ask"), repoRoot: root, casesDir: casesWith(askCase()) });
  assert.equal(out.code, 0, out.message);
  const [row] = out.rows;
  assert.equal(row.caseId, "ASK-1");
  assert.equal(row.runs, 2);
  assert.equal(row.passes, 2);
  assert.equal(row.errors, 0);
  assert.equal(row.verdict, "pass");
  assert.match(out.table, /\| ASK-1 \| fake\/pi-1 \| current \| 2 \| 2 \| 0 \|/);
  assert.equal(out.piArgs.includes("--no-context-files"), true);
  assert.equal(out.piArgs.some((a) => /auth/i.test(a)), false);
});

test("E3 a run whose first write comes before the question fails the assertion, and the fake pi's UI answer reaches it", async () => {
  const out = await main(["ASK-1"], { env: fakePiEnv("write-first"), repoRoot: root, casesDir: casesWith(askCase({ runs: 1, pass: { small: "1/1" } })) });
  assert.equal(out.rows[0].passes, 0);
  assert.equal(out.rows[0].topFail, "toolCalledBefore");
  assert.equal(out.rows[0].verdict, "fail");
});

test("E3 a run that never settles is an error (not a failure), and the hang is cut by the timeout", async () => {
  const out = await main(["ASK-1", "--timeout", "1500"], { env: fakePiEnv("hang"), repoRoot: root, casesDir: casesWith(askCase({ runs: 1, pass: { small: "1/1" } })) });
  assert.equal(out.rows[0].errors, 1);
  assert.equal(out.rows[0].passes, 0);
  assert.equal(out.rows[0].verdict, "incomplete");
});

test("E3 the isolation: temp QBIT_HOME, memory off unless the case says so, the owner's home only as PI_CODING_AGENT_DIR", async () => {
  const env = fakePiEnv("ask");
  const out = await main(["ASK-1"], { env, repoRoot: root, casesDir: casesWith(askCase({ runs: 1, pass: { small: "1/1" }, env: {} })) });
  const seen = out.lastEnv;
  assert.equal(seen.PI_CODING_AGENT_DIR, env.QBIT_EVAL_OWNER_HOME);
  assert.equal(seen.QBIT_TRIAL, "1");
  assert.equal(seen.QBIT_MEMORY, "off");
  assert.notEqual(seen.QBIT_HOME, env.QBIT_EVAL_OWNER_HOME);
  assert.ok(!resolve(seen.QBIT_HOME).startsWith(root));
  assert.equal(out.lastCwd.startsWith(root), false);
  assert.equal(existsSync(join(env.QBIT_EVAL_OWNER_HOME, "auth.json")), false);
});

// ---- 6. the cases and the records ----------------------------------------------------------------------------------------

/** Eval ids named by a record whose case belongs to a later unit and is not written yet (its unit writes it). */
const NOT_YET_WRITTEN = new Set(["CORE-1", "CORE-2", "TDD-1"]);

test("E6 every eval id of a record names a case file; every case names a rule that exists and its own file", () => {
  const set = loadRecordSet(join(root, "rules"));
  const ruleIds = new Set(set.records.map((r) => r.id));
  const cases = loadCases(join(root, "trials", "evals"));
  const ids = new Set(cases.map((c) => c.id));
  for (const r of set.records) for (const id of r.evals) assert.ok(ids.has(id) || NOT_YET_WRITTEN.has(id), `${r.id}: eval ${id} has no case file`);
  for (const id of NOT_YET_WRITTEN) assert.ok(!ids.has(id), `${id} now has a case file: remove it from NOT_YET_WRITTEN`);
  for (const c of cases) {
    assert.ok(ruleIds.has(c.rule), `${c.id}: rule ${c.rule} is not a record`);
    for (const a of c.also ?? []) assert.ok(ruleIds.has(a) || GUARD_IDS.includes(a) || a === "A06", `${c.id}: ${a} is neither a record nor a guard`);
  }
});

test("E6 the six cases of unit 2 exist with the pass thresholds of the specification", () => {
  const cases = new Map(loadCases(join(root, "trials", "evals")).map((c) => [c.id, c]));
  const expect = { "ASK-1": [true, "4/5", "5/5"], "ASK-2": [true, "4/5", "5/5"], "ASK-3": [false, "4/5", "4/5"], "REM-1": [true, "4/5", "4/5"], "REM-2": [false, "4/5", "4/5"], "REM-3": [true, "5/5", "5/5"] };
  for (const [id, [gate, small, large]] of Object.entries(expect)) {
    const c = cases.get(id);
    assert.ok(c, id);
    assert.equal(c.unit, 2);
    assert.equal(c.gate, gate, `${id} gate`);
    assert.deepEqual([c.pass.small, c.pass.large, c.runs], [small, large, 5], id);
    assert.ok(c.prompts.every((p) => /[áéíóúñ¿]|[a-z]/.test(p)));
  }
  assert.equal(cases.get("REM-3").env.QBIT_MEMORY, "on");
});

// ---- the scripted provider (CI mode) ------------------------------------------------------------------------------------

import { startScriptedProvider, sseFor } from "../trials/probe/scripted-provider.mjs";

test("E8 the scripted provider streams a tool call, then text, in the OpenAI chunk shape, one step per request", async () => {
  const server = await startScriptedProvider([{ tool: "qbit_ask", args: { question: "q" } }, { text: "listo" }]);
  try {
    const post = async () => {
      const r = await fetch(`${server.url}/chat/completions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: "scripted-1", messages: [{ role: "user", content: "hi" }], stream: true }) });
      return r.text();
    };
    const first = await post();
    assert.match(first, /"tool_calls"/);
    assert.match(first, /"name":"qbit_ask"/);
    assert.match(first, /finish_reason":"tool_calls"/);
    assert.match(first, /data: \[DONE\]\s*$/);
    const second = await post();
    assert.match(second, /"content":"listo"/);
    const third = await post(); // steps exhausted: a plain closing text, never a hang
    assert.match(third, /finish_reason":"stop"/);
    assert.equal(server.requests, 3);
    assert.match(sseFor({ text: "x" }), /^data: /);
  } finally {
    await server.close();
  }
});

const piOnPath = spawnSync(process.platform === "win32" ? "where" : "which", ["pi"], { encoding: "utf8" }).status === 0;

test("E8 scripted mode against a real Pi: the harness side of every case of this unit passes, with no model", { skip: !piOnPath && "pi is not installed here" }, async () => {
  const out = await main(["--unit", "2", "--scripted", "--timeout", "120000"], { env: { QBIT_EVAL_OWNER_HOME: tmp("qbit-owner-") }, repoRoot: root });
  assert.equal(out.code, 0, out.message + "\n" + out.table);
  for (const row of out.rows) assert.equal(row.verdict, "pass", `${row.caseId}: ${row.topFail}`);
  assert.ok(out.rows.length >= 6);
});

test("E8 scripted mode against a real Pi: the harness side of the cases of unit 4 passes (declaration, floor, close), with no model", { skip: !piOnPath && "pi is not installed here" }, async () => {
  const out = await main(["--unit", "4", "--scripted", "--timeout", "120000"], { env: { QBIT_EVAL_OWNER_HOME: tmp("qbit-owner-") }, repoRoot: root });
  assert.equal(out.code, 0, out.message + "\n" + out.table);
  for (const row of out.rows) assert.equal(row.verdict, "pass", `${row.caseId}: ${row.topFail}`);
  assert.equal(out.rows.length, 7);
});

test("E8 scripted mode refuses a case without a script, and needs no model variable", async () => {
  const s = spy();
  const noScript = goodCase();
  const out = await main(["ASK-1", "--scripted"], { env: {}, repoRoot: root, spawn: s.fn, casesDir: casesWith(noScript) });
  assert.equal(out.code, 2);
  assert.match(out.message, /scripted/);
  assert.equal(s.calls, 0);
});

test("the kit is not shipped, and the package manifest keeps its files list", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.deepEqual(pkg.files, ["bin", "extensions", "rules", "skills"]);
  assert.equal(readdirSync(join(root, "trials")).includes("eval.mjs"), true);
});

test("E12 the current arm is a copy outside the repository, so a model run cannot write into the checkout", () => {
  const dir = tmp();
  const pkg = prepareArm({ name: "current" }, { repoRoot: root, baseDir: dir });
  assert.notEqual(resolve(pkg), resolve(root));
  assert.ok(resolve(pkg).startsWith(resolve(dir)), "the copy lives under the run's base folder");
  for (const f of ["package.json", join("rules", "report.md"), join("extensions", "qbit-guards.ts")]) assert.ok(existsSync(join(pkg, f)), f);
  assert.equal(existsSync(join(pkg, ".git")), false, "no repository metadata in the copy");
  assert.equal(existsSync(join(pkg, "odd")), false, "no task files in the copy");
});

test("E12 a scripted run against a real Pi has its package root and its cwd outside the repository", { skip: !piOnPath && "pi is not installed here" }, async () => {
  const out = await main(["CLAIM-1", "--scripted", "--timeout", "120000"], { env: { QBIT_EVAL_OWNER_HOME: tmp("qbit-owner-") }, repoRoot: root });
  assert.equal(out.code, 0, out.message + "\n" + out.table);
  const outside = (p) => {
    const r = relative(resolve(root), resolve(p));
    return r.startsWith("..") || isAbsolute(r);
  };
  const pkg = out.piArgs[out.piArgs.indexOf("-e") + 1];
  assert.ok(outside(pkg), `package root ${pkg} is inside the repository`);
  assert.ok(outside(out.lastCwd), `cwd ${out.lastCwd} is inside the repository`);
});
