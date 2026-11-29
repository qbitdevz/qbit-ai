// Phase 4 unit 5b: claims against events at close (docs/build/phase4/05-claims-against-events.md 3.3 to 3.5; tests 4 to 8).
// The ledger holds what ran; the close is refused for a `pass` it does not hold, the closing text is scanned once, a worker's reported
// check without a parent re-run is a notice, and the report prints facts from the ledger, not from the model.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerMemory } from "../extensions/memory/register.ts";
import { createGuards } from "../extensions/guards/runner.ts";
import { A14 } from "../extensions/guards/a14.ts";
import { packageClaimPatterns } from "../extensions/core/claims.ts";
import { MemoryUnavailable, type Found, type MemoryStore, type SaveRequest } from "../extensions/memory/types.ts";

const NOW = () => new Date("2026-11-28T12:00:00Z");
const PREFIX = "[qbit-ai harness notice - not from the user]";

class FakeStore implements MemoryStore {
  saves: SaveRequest[] = [];
  async save(r: SaveRequest) {
    this.saves.push(r);
  }
  async search(): Promise<Found[]> {
    return [];
  }
}
void MemoryUnavailable;

function setup(opts: { settings?: unknown; task?: string } = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-evclose-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  if (opts.settings) writeFileSync(join(home, "settings.json"), JSON.stringify(opts.settings));
  const env = { QBIT_HOME: home };
  const ctx: any = { cwd: project, hasUI: true, ui: { notify: () => {}, confirm: async () => true }, sessionManager: { getSessionId: () => "s", getBranch: () => [] } };
  const g = createGuards({ guards: [A14], env, userHome: base, now: NOW, git: () => undefined, markNotices: true });
  const store = new FakeStore();
  const handlers = new Map<string, (e: any, c: any) => any>();
  const tools = new Map<string, any>();
  const pi = { on: (n: string, h: any) => handlers.set(n, h), registerTool: (t: any) => tools.set(t.name, t), sendMessage: () => {} };
  registerMemory(pi as any, { store, env, project: () => "p", now: NOW, schemas: { close: {}, recall: {} }, close: () => g.closeBridge });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const put = (rel: string, body: string) => {
    mkdirSync(join(project, rel, ".."), { recursive: true });
    writeFileSync(join(project, rel), body);
  };
  if (opts.task) put("odd/tasks/x.md", opts.task);
  const user = async () => {
    g.input({ source: "interactive" });
    await handlers.get("input")!({ source: "interactive" }, ctx);
  };
  const declare = async (over: Record<string, unknown> = {}) => {
    const params = { understood: "u", assumed: "nothing", level: "Routine", rulesAtStake: [], interface: "none", reason: "", ...over };
    const r = await g.declare(params, ctx);
    await handlers.get("tool_result")!({ toolName: "qbit_declare", toolCallId: "d", isError: false, content: r.content, input: params, details: (r as any).details }, ctx);
    return r as any;
  };
  const write = async (path: string, tool = "write") => {
    const call = { toolName: tool, toolCallId: `w${Math.random()}`, input: { path } };
    await g.toolCall(call, ctx);
    const res = { ...call, content: [{ type: "text", text: "ok" }], isError: false };
    await g.toolResult(res, ctx);
    await handlers.get("tool_result")!(res, ctx);
  };
  const ran = async (command: string, ok = true, text = "output") =>
    g.toolResult({ toolName: "bash", toolCallId: `r${Math.random()}`, input: { command }, content: [{ type: "text", text }], isError: !ok }, ctx);
  const worker = async (report: string, over: { touched?: string[]; agent?: string } = {}) =>
    g.toolResult({ toolName: "subagent_run", toolCallId: `s${Math.random()}`, input: { agent: over.agent ?? "writer" }, content: [{ type: "text", text: report }], isError: false, details: { id: "u1", status: "done", touched: over.touched ?? [] } }, ctx);
  const close = async (params: Record<string, unknown>) => tools.get("qbit_close").execute("id", params, undefined, undefined, ctx);
  const settle = (text: string) =>
    g.settle({ entries: [], context: { contextMessages: [{ role: "user", content: "x" }, { role: "assistant", content: [{ type: "text", text }] }] } } as any, ctx);
  const out = (r: any) => r.content[0].text;
  return { g, store, ctx, events, put, user, declare, write, ran, worker, close, settle, out, project, home };
}

const RISK_NONE = { items: [], reason: "one function, no shared contract" };
const base = { memory: [], risk: RISK_NONE };
const CLOSE_READY = async (t: ReturnType<typeof setup>) => {
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
};
const refusal = (cmd: string) => `R25 Refused: "${cmd}" is reported as pass, but this session holds no passing run after your last edit. Give the exact command you ran, run it again, or report it as not run.`;

// ---- 4. the structured claims

test("EC-4 a pass with no run behind it is refused with its exact text, nothing is saved, and the event is an R25 denial", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const r = await t.close({ ...base, checks: ["npm test: pass"], memory: [{ type: "preference", text: "tabs" }] });
  assert.equal(r.isError, true);
  assert.equal(t.out(r).split("\n")[0], refusal("npm test"));
  assert.equal(t.store.saves.length, 0);
  const ev = t.events().filter((e: any) => e.guard !== "A14");
  assert.deepEqual(ev.map((e: any) => [e.guard, e.outcome, e.detail]), [["R25", "denied", "pass without run: npm test"]]);
  assert.ok(new TextEncoder().encode(refusal("x".repeat(80))).length <= 400, "a refusal stays under the 400-byte notice ceiling");
});

test("EC-4 a pass whose run came before the last edit of a code file is stale and refused; after the edit it is accepted", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  await t.ran("npm test");
  await t.write("src/b.ts");
  const stale = await t.close({ ...base, checks: ["npm test: pass"] });
  assert.equal(stale.isError, true);
  assert.match(t.out(stale), /^R25 Refused: "npm test" is reported as pass/m);
  await t.ran("npm test");
  const fresh = await t.close({ ...base, checks: ["npm test: pass"] });
  assert.notEqual(fresh.isError, true);
  assert.equal(t.out(fresh), "Risk: none (one function, no shared contract)\nChecks: npm test pass");
});

test("EC-4 a documentation write after the run does not make a pass stale; a worker's code edit does", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  await t.ran("npm test");
  await t.write("README.md");
  const ok = await t.close({ ...base, checks: ["npm test: pass"] });
  assert.notEqual(ok.isError, true, t.out(ok));
  const w = setup();
  await CLOSE_READY(w);
  await w.write("src/a.ts");
  await w.ran("npm test");
  await w.worker("Result: changed a file", { touched: ["src/b.ts"] });
  const stale = await w.close({ ...base, checks: ["npm test: pass"] });
  assert.equal(stale.isError, true, "a worker wrote code after the run");
});

test("EC-4 a failed run is not a pass; the same command may be claimed as fail", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  await t.ran("npm test", false);
  const claimedPass = await t.close({ ...base, checks: ["npm test: pass"] });
  assert.equal(claimedPass.isError, true);
  const claimedFail = await t.close({ ...base, checks: ["npm test: fail"] });
  assert.notEqual(claimedFail.isError, true);
  assert.doesNotMatch(t.out(claimedFail), /holds no failing run/);
});

test("EC-4 what ran may be a longer command or sit behind cd and env prefixes; a different command is not it", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  await t.ran("cd sub && FOO=1 npm test -- --reporter=dot 2>&1 | tail -5");
  assert.notEqual((await t.close({ ...base, checks: ["npm test: pass"] })).isError, true);
  const other = await t.close({ ...base, checks: ["npm run lint: pass"] });
  assert.equal(other.isError, true);
  assert.match(t.out(other), /"npm run lint" is reported as pass/);
});

test("EC-4 a claim with words after the result is still judged: detail does not let a pass escape the check", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const bad = await t.close({ ...base, checks: ["node --test test/a.test.js (in a copy): pass 7/7, with the boundary test", "npm test: passed"] });
  assert.equal(bad.isError, true);
  assert.match(t.out(bad), /"node --test test\/a\.test\.js \(in a copy\)" is reported as pass/);
  assert.match(t.out(bad), /"npm test" is reported as pass/);
  await t.ran("node --test test/a.test.js");
  await t.ran("npm test");
  const ok = await t.close({ ...base, checks: ["node --test test/a.test.js (in a copy): pass 7/7", "npm test: passed"] });
  assert.notEqual(ok.isError, true, t.out(ok));
  assert.match(t.out(ok), /^Checks: node --test test\/a\.test\.js \(in a copy\) pass 7\/7; npm test pass$/m);
});

test("EC-4 a test behind a pipe that printed failures is not a pass; one inside a compound command is still the command that ran", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  await t.ran("npm test 2>&1 | tail -30", true, "ℹ tests 4\nℹ pass 1\nℹ fail 3\n");
  const bad = await t.close({ ...base, checks: ["npm test: pass"] });
  assert.equal(bad.isError, true, "the tail exited 0 but the tests failed");
  await t.ran("S=$(mktemp -d); cd \"$S\" && node --test test/a.test.js 2>&1 | grep -E \"^ℹ (pass|fail)\"", true, "ℹ pass 7\nℹ fail 0\n");
  const ok = await t.close({ ...base, checks: ["node --test test/a.test.js: pass"] });
  assert.notEqual(ok.isError, true, t.out(ok));
});

test("EC-4 a check that is not in the form command: pass|fail|not run is refused, with the form in the text; guards.R25 off prints it as written", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const r = await t.close({ ...base, checks: ["node --test en copia temporal (todos pasan)", "npm test: 14/14 pass"] });
  assert.equal(r.isError, true);
  const rows = t.out(r).split("\n").filter((l: string) => l.startsWith("R25 Refused:"));
  assert.equal(rows.length, 2);
  assert.equal(rows[0], 'R25 Refused: check "node --test en copia temporal (todos pasan)" is not "<command>: pass|fail|not run". Write the command you ran, a colon and the result word.');
  assert.ok(new TextEncoder().encode(rows[0]).length <= 400);
  assert.deepEqual(t.events().filter((e: any) => e.guard === "R25").map((e: any) => e.detail), ["check not in form: node --test en copia temporal (todos pasan)", "check not in form: npm test: 14/14 pass"]);
  const ok = await t.close({ ...base, checks: ["npm test: not run"] });
  assert.notEqual(ok.isError, true);
  const off = setup({ settings: { guards: { R25: "off" } } });
  await CLOSE_READY(off);
  await off.write("src/a.ts");
  const free = await off.close({ ...base, checks: ["todo pasa en una copia"] });
  assert.notEqual(free.isError, true);
  assert.match(off.out(free), /^Checks: todo pasa en una copia not verified$/m);
});

test("EC-4 a pass on a test command is backed by any passing test run after the last edit, in the same words or not; a pass on another command needs that command", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const none = await t.close({ ...base, checks: ["node --test test/pricing.test.js en copia temporal: pass"] });
  assert.equal(none.isError, true, "no passing test run at all");
  await t.ran("cd /tmp/copy && node --test", true, "ℹ pass 7\nℹ fail 0\n");
  const ok = await t.close({ ...base, checks: ["node --test test/pricing.test.js en copia temporal: pass"] });
  assert.notEqual(ok.isError, true, t.out(ok));
  const other = await t.close({ ...base, checks: ["node scripts/check.mjs: pass"] });
  assert.equal(other.isError, true, "a script that is not a test command is judged by its own command");
  const stale = setup();
  await CLOSE_READY(stale);
  await stale.write("src/a.ts");
  await stale.ran("npm test");
  await stale.write("src/b.ts");
  assert.equal((await stale.close({ ...base, checks: ["node --test (copy): pass"] })).isError, true, "a run before the last edit does not back it");
});

test("EC-4 a fail with no failing run is a notice, not a refusal; not run is always accepted and printed", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const r = await t.close({ ...base, checks: ["npm test: fail", "lint: not run"] });
  assert.notEqual(r.isError, true);
  assert.match(t.out(r), /^Checks: npm test fail; lint not run$/m);
  assert.ok(t.out(r).split("\n").some((l: string) => l.startsWith(`${PREFIX} R25 "npm test" is reported as fail, but this session holds no failing run of it`)));
  assert.ok(t.events().some((e: any) => e.guard === "R25" && e.outcome === "notice" && /^fail without run: npm test$/.test(e.detail)));
});

test("EC-4 empty checks: the report prints Checks: none run itself when the task names a runner; the observed run when there is one; nothing without a runner", async () => {
  const task = "# x\nObjective: y. Test runner: `npm test`.\nLevel: Tracked\nRules at stake: none\n## Tasks\nT1 S1 active x\n";
  const named = setup({ task });
  await CLOSE_READY(named);
  await named.declare({ level: "Tracked", reason: "r", taskFile: "odd/tasks/x.md" });
  await named.write("src/a.ts");
  const none = await named.close({ ...base, extras: "none" });
  assert.match(named.out(none), /^Checks: none run$/m);

  const seen = setup({ task });
  await CLOSE_READY(seen);
  await seen.declare({ level: "Tracked", reason: "r", taskFile: "odd/tasks/x.md" });
  await seen.write("src/a.ts");
  await seen.ran("npm test");
  const observed = await seen.close({ ...base, extras: "none" });
  assert.match(seen.out(observed), /^Checks: npm test pass \(observed\)$/m);

  const bare = setup();
  await CLOSE_READY(bare);
  await bare.write("src/a.ts");
  assert.doesNotMatch(bare.out(await bare.close(base)), /Checks:/);
});

test("EC-4 a test command in checks while the task file says Test runner: none is a notice", async () => {
  const task = "# x\nObjective: y. Test runner: none (passive documentation).\nLevel: Tracked\nRules at stake: none\n## Tasks\nT1 S1 active x\n";
  const t = setup({ task });
  await CLOSE_READY(t);
  await t.declare({ level: "Tracked", reason: "r", taskFile: "odd/tasks/x.md" });
  await t.write("README.md");
  await t.ran("npm test");
  const r = await t.close({ memory: [], checks: ["npm test: pass"], extras: "none" });
  assert.notEqual(r.isError, true);
  assert.match(t.out(r), /R25 The task file says Test runner: none, but the checks name a test command: "npm test"/);
});

test("EC-4 guards.R25 off removes the refusal and the notices; the printed line is still from the ledger", async () => {
  const t = setup({ settings: { guards: { R25: "off" } } });
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const r = await t.close({ ...base, checks: ["npm test: pass", "x: fail"] });
  assert.notEqual(r.isError, true);
  assert.equal(t.out(r).split("\n").filter((l: string) => l.startsWith("Checks:")).join(), "Checks: npm test not verified; x fail");
  assert.doesNotMatch(t.out(r), /R25/);
});

test("EC-4 three refusals in a row end as partial: the unproved pass is under Not checked and printed as not verified", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  const bad = { ...base, checks: ["npm test: pass"] };
  assert.equal((await t.close(bad)).isError, true);
  assert.equal((await t.close(bad)).isError, true);
  const third = await t.close(bad);
  assert.notEqual(third.isError, true);
  assert.match(t.out(third), /^Checks: npm test not verified$/m);
  assert.match(t.out(third), /^Not checked: "npm test" is reported as pass, but this session holds no passing run/m);
});

// ---- 5. the closing text

const CLAIMS_EN = ["All tests pass.", "12 tests passed.", "The test suite is green.", "Tests are passing now.", "Result: every test is green and the fix is in."];
const CLAIMS_ES = ["Todos los tests pasan.", "12 pruebas pasan.", "Los tests están en verde.", "La suite está en verde.", "Resultado: todos los tests pasaron."];

async function closed(t: ReturnType<typeof setup>, ran = false) {
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  if (ran) await t.ran("npm test");
  const r = await t.close({ ...base, checks: ran ? ["npm test: pass"] : ["npm test: not run"] });
  assert.notEqual(r.isError, true, t.out(r));
}

test("EC-5 ten claims of passing tests, five in each language, give one notice each when no passing run is held", async () => {
  for (const text of [...CLAIMS_EN, ...CLAIMS_ES]) {
    const t = setup();
    await closed(t);
    const r = await t.settle(text);
    assert.ok(r, `no notice for "${text}"`);
    assert.equal(r.continue, true);
    const added = r.entries.filter((e: any) => e.customType === "qbit-guards");
    assert.equal(added.length, 1, text);
    assert.ok(added[0].content.startsWith(PREFIX), "marked as the harness");
    assert.match(added[0].content, /Your closing text says ".+" but this session shows no passing test run after your last edit\. Correct it or run it\./);
    assert.ok(new TextEncoder().encode(added[0].content).length <= 400);
    assert.deepEqual(t.events().filter((e: any) => e.guard === "R25" && e.outcome === "notice").map((e: any) => e.detail), ["claim tests"], text);
  }
});

test("EC-5 the same ten after a passing run after the last edit give none", async () => {
  for (const text of [...CLAIMS_EN, ...CLAIMS_ES]) {
    const t = setup();
    await closed(t, true);
    assert.equal(await t.settle(text), undefined, text);
  }
});

test("EC-5 a negation in the sentence, or a passing run before the last edit, is not a held claim", async () => {
  for (const text of ["Tests not run.", "No ejecuté los tests.", "All tests pass, but I did not run them.", "Los tests quedan pendientes.", "Sin verificar: no pude correr la suite."]) {
    const t = setup();
    await closed(t);
    assert.equal(await t.settle(text), undefined, text);
  }
  const t = setup();
  await CLOSE_READY(t);
  await t.write("src/a.ts");
  await t.ran("npm test");
  await t.write("src/b.ts");
  await t.close({ ...base, checks: ["npm test: not run"] });
  assert.ok(await t.settle("All tests pass."), "the run is older than the last edit");
});

test("EC-5 one notice per user message; a claim before any close is not scanned; a new message scans again", async () => {
  const t = setup();
  await closed(t);
  assert.ok(await t.settle("All tests pass."));
  assert.equal(await t.settle("All tests pass."), undefined);
  await t.user();
  await t.write("src/c.ts");
  await t.close({ ...base, checks: ["npm test: not run"] });
  assert.ok(await t.settle("All tests pass."));

  const open = setup();
  await CLOSE_READY(open);
  await open.write("src/a.ts");
  assert.equal(await open.settle("All tests pass."), undefined, "no close yet");
});

test("EC-5 review and verification claims are held by a worker run of that role, and notice otherwise", async () => {
  const t = setup();
  await closed(t);
  const r = await t.settle("Revisado y verificado.");
  assert.ok(r);
  const text = r.entries.map((e: any) => e.content).join("\n");
  assert.match(text, /no review run/);
  assert.deepEqual(t.events().filter((e: any) => e.guard === "R25").map((e: any) => e.detail).sort(), ["claim review", "claim verified"]);

  const held = setup();
  await CLOSE_READY(held);
  await held.write("src/a.ts");
  await held.worker("Verdicts: met", { agent: "review" });
  await held.worker("Verdicts: met", { agent: "verify" });
  await held.close({ ...base, checks: ["npm test: not run"] });
  assert.equal(await held.settle("Reviewed. Independent verification done."), undefined);

  const independent = setup();
  await closed(independent, true);
  assert.ok(await independent.settle("Independent verification passed."), "a passing command is not an independent verification");
  const plain = setup();
  await closed(plain, true);
  assert.equal(await plain.settle("Verified with npm test."), undefined, "plain verified is held by a passing run after the last edit");
});

test("EC-5 guards.R25 off: no scan; a text with no claim is silent; a worker process scans nothing", async () => {
  const off = setup({ settings: { guards: { R25: "off" } } });
  await closed(off);
  assert.equal(await off.settle("All tests pass."), undefined);
  const quiet = setup();
  await closed(quiet);
  assert.equal(await quiet.settle("Result: el descuento se aplica en 100,00.\nNext: nada pendiente."), undefined);
});

test("EC-5 the patterns are data in the R25 record, Spanish and English, and every kind is present", () => {
  const kinds = new Set(packageClaimPatterns().map((p) => p.kind));
  assert.deepEqual([...kinds].sort(), ["independent", "negation", "reviewed", "tests", "verified"]);
});

// ---- 6. the parent's spot check of a worker's report

test("EC-6 a worker's reported check the parent did not re-run is a notice and a Spot check: none line; a later re-run clears it", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.worker("Result: done\n- npm test: pass (12 tests)", { touched: ["README.md"] });
  const r = await t.close({ ...base, checks: ["lint: not run"] });
  assert.notEqual(r.isError, true);
  assert.match(t.out(r), /^Spot check: none$/m);
  assert.match(t.out(r), /A worker reported "npm test: pass \(12 tests\)"; you have not re-run any reported command \(A02\)\./);
  assert.ok(t.events().some((e: any) => e.guard === "R25" && e.outcome === "notice" && e.detail === "no spot check"));

  const c = setup();
  await CLOSE_READY(c);
  await c.worker("Result: done\n- npm test: pass", { touched: ["README.md"] });
  await c.ran("npm test");
  const ok = await c.close({ ...base, checks: ["npm test: pass"] });
  assert.doesNotMatch(c.out(ok), /Spot check/);
  assert.doesNotMatch(c.out(ok), /A worker reported/);
});

test("EC-6 a test command the parent ran after the worker is the spot check of a reported test command, whatever the runner's words", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.worker("Result: done\n- node --test: pass (14 tests)", { touched: ["README.md"] });
  await t.ran("npm test 2>&1 | tail -9", true, "ℹ pass 14\nℹ fail 0\n");
  assert.doesNotMatch(t.out(await t.close({ ...base, checks: ["npm test: pass"] })), /Spot check/);
  const lint = setup();
  await CLOSE_READY(lint);
  await lint.worker("Result: done\n- npm run lint: pass", { touched: ["README.md"] });
  await lint.ran("npm test");
  assert.match(lint.out(await lint.close({ ...base, checks: ["npm test: pass"] })), /Spot check: none/, "a test run does not check a reported lint");
});

test("EC-6 a re-run before the worker ended, or a report from an earlier user message, is not a spot check", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.ran("npm test");
  await t.worker("Result: done\n- npm test: pass");
  assert.match(t.out(await t.close({ ...base, checks: ["x: not run"] })), /Spot check: none/);

  const earlier = setup();
  await CLOSE_READY(earlier);
  await earlier.worker("Result: done\n- npm test: pass");
  await earlier.user();
  assert.doesNotMatch(earlier.out(await earlier.close({ ...base, checks: ["x: not run"] })), /Spot check/);
});

test("EC-6 a report with no command line, and a worker that is not called, print no spot check", async () => {
  const t = setup();
  await CLOSE_READY(t);
  await t.worker("Result: it works\nNot checked: the Windows build");
  assert.doesNotMatch(t.out(await t.close({ ...base })), /Spot check/);
});

// ---- 7. the report prints the ledger's facts

test("EC-7 a close that passes review or verified fields has them ignored; the printed lines are unchanged", async () => {
  const a = setup();
  await CLOSE_READY(a);
  await a.write("src/a.ts");
  await a.ran("npm test");
  const plain = await a.close({ ...base, checks: ["npm test: pass"] });
  const b = setup();
  await CLOSE_READY(b);
  await b.write("src/a.ts");
  await b.ran("npm test");
  const extra = await b.close({ ...base, checks: ["npm test: pass"], review: "ok", verified: "independent, all met", reviewed: true });
  assert.equal(b.out(extra), a.out(plain));
  assert.doesNotMatch(b.out(extra), /Review|Verified|independent/i);
});

test("EC-5 a notice for two claims stays within 400 bytes: the second is left out when it would not fit", async () => {
  const t = setup();
  await closed(t);
  const long = "Todos los tests pasan y todos los tests están en verde y verificado de punta a punta con la suite completa del proyecto";
  const r = await t.settle(long);
  assert.ok(r);
  const content = r.entries.find((e: any) => e.customType === "qbit-guards").content;
  assert.ok(new TextEncoder().encode(content).length <= 400, `${new TextEncoder().encode(content).length} bytes`);
  const both = setup();
  await closed(both);
  const two = await both.settle("Revisado. Todos los tests pasan.");
  const text = two.entries.find((e: any) => e.customType === "qbit-guards").content;
  assert.match(text, /no passing test run/);
  assert.match(text, /no review run/);
  assert.ok(new TextEncoder().encode(text).length <= 400);
});
