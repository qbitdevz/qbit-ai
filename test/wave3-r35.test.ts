// docs/build/wave3/01-wave3.md section 3 and tests 8 to 13.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { reviewState } from "../extensions/guards/r35.ts";
import { NOTICE_PREFIX } from "../extensions/guards/a09.ts";

function header(level = "Sensitive", rules = "RN-01") {
  return `# x\nObjective: o\nRequirement: REQ-01\nLevel: ${level} - r        Rules at stake: ${rules}\n## Specs\nS1 "a" [RN-01]\nS2 "b"\n## Tasks\nT1 S1 done ok\n## Log\n`;
}

function fx(opts: { env?: Record<string, string>; settings?: unknown; log?: string[]; level?: string } = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-r35-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(join(project, "odd", "tasks"), { recursive: true });
  mkdirSync(home, { recursive: true });
  if (opts.settings !== undefined) writeFileSync(join(home, "settings.json"), JSON.stringify(opts.settings));
  const ctx: any = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
  };
  const g = createGuards({ guards: [], env: { QBIT_HOME: home, ...(opts.env ?? {}) }, userHome: base, now: () => new Date("2026-11-28T10:00:00.000Z"), git: () => undefined, markNotices: true });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const task = (log: string[] = opts.log ?? [], level = opts.level ?? "Sensitive") =>
    writeFileSync(join(project, "odd", "tasks", "x.md"), header(level) + log.join("\n") + "\n");
  let n = 0;
  const wrote = () => g.toolResult({ toolCallId: `w${++n}`, toolName: "write", input: { path: "src/a.ts" }, content: [{ type: "text", text: "ok" }], isError: false }, ctx);
  const declare = (over: Record<string, unknown> = {}) =>
    g.declare({ understood: "u", assumed: "nothing", level: "Sensitive", reason: "r", risk: [1], rulesAtStake: ["RN-01"], interface: "none", taskFile: "odd/tasks/x.md", ...over }, ctx);
  const settle = (entries: unknown[] = []) => g.settle({ entries }, ctx) as Promise<any>;
  const user = () => g.input({ source: "interactive" });
  const ready = async () => {
    await g.sessionStart({}, ctx);
    task();
    user();
    await declare();
    await wrote();
  };
  return { base, home, project, g, ctx, events, task, wrote, declare, settle, user, ready };
}

const R35_FILE = "odd/tasks/x.md";

test("8 Sensitive, a file written, no review line: one entry, continue, an event", async () => {
  const f = fx();
  await f.ready();
  const r = await f.settle();
  assert.equal(r.continue, true);
  assert.equal(r.entries.length, 1);
  const e = r.entries[0];
  assert.equal(e.type, "custom_message");
  assert.equal(e.customType, "qbit-guards");
  assert.equal(e.display, false);
  assert.ok(e.content.startsWith(NOTICE_PREFIX + " R35: odd/tasks/x.md is Sensitive"));
  assert.match(e.content, /subagent_run agent "review", Spec: odd\/tasks\/x\.md/);
  const ev = f.events().find((x) => x.guard === "R35");
  assert.equal(ev.outcome, "notice");
  assert.equal(ev.detail, `${R35_FILE} unreviewed`);
});

test("9 a valid review line silences it; 'not run' does not", async () => {
  const ok = fx({ log: ["L1 request", "L3 2026-11-28 verified: RN-01 met; reviewed: approved, 0 blockers"] });
  await ok.ready();
  ok.task(["L1 request", "L3 2026-11-28 verified: RN-01 met; reviewed: approved, 0 blockers"]);
  assert.equal(await ok.settle(), undefined);
  for (const bad of ["reviewed: not run", "reviewed:", "reviewed: none", "reviewed: pending"]) {
    const f = fx();
    await f.ready();
    f.task([`L3 2026-11-28 verified: RN-01 met; ${bad}`]);
    assert.ok(await f.settle(), bad);
  }
});

test("10 a later client change that touches what the review covers voids it", async () => {
  const review = "L3 2026-11-28 reviewed: S1 approved";
  const cases: [string[], boolean][] = [
    [[review, "L4 2026-11-28 client change, contract v2, touches S1/RN-02: changed"], true],
    [[review, "L4 2026-11-28 client change, contract v2, touches S2: changed"], false],
    [["L4 2026-11-28 client change, contract v2, touches S1: changed", review], false],
    [["L3 2026-11-28 reviewed: approved", "L4 2026-11-28 client change, contract v2, touches S2: changed"], true],
    [[review, "L4 2026-11-28 client change, contract v2: changed"], true],
    [["L3 2026-11-28 reviewed: RN-01 approved", "L4 client change touches RN-01/S2: x"], true],
  ];
  for (const [log, notice] of cases) {
    const f = fx();
    await f.ready();
    f.task(log);
    assert.equal(!!(await f.settle()), notice, log.join(" | "));
  }
});

test("11 other levels, the switches, a child and no write give nothing", async () => {
  const tracked = fx({ level: "Tracked" });
  await tracked.g.sessionStart({}, tracked.ctx);
  tracked.task([], "Tracked");
  tracked.user();
  await tracked.declare({ level: "Tracked", risk: [] });
  await tracked.wrote();
  assert.equal(await tracked.settle(), undefined);

  // declared Routine in the session, header says Sensitive: the higher level counts
  const high = fx();
  await high.g.sessionStart({}, high.ctx);
  high.task();
  high.user();
  await high.declare({ level: "Tracked", risk: [], rulesAtStake: [], reason: "r" });
  await high.wrote();
  assert.ok(await high.settle());

  const off = fx({ settings: { review: "off" } });
  await off.ready();
  assert.equal(await off.settle(), undefined);
  const on = fx({ settings: { review: "on" } });
  await on.ready();
  assert.ok(await on.settle());
  const guardOff = fx({ settings: { guards: { R35: "off" } } });
  await guardOff.ready();
  assert.equal(await guardOff.settle(), undefined);
  const child = fx({ env: { QBIT_AI_CHILD: "1" } });
  await child.ready();
  assert.equal(await child.settle(), undefined);
  const none = fx();
  await none.g.sessionStart({}, none.ctx);
  none.task();
  none.user();
  await none.declare();
  assert.equal(await none.settle(), undefined);
  const badSettings = fx();
  writeFileSync(join(badSettings.home, "settings.json"), "{not json");
  await badSettings.ready();
  assert.ok(await badSettings.settle());
});

test("12 once per task file and client-change count; a new user message resets the write flag", async () => {
  const f = fx();
  await f.ready();
  assert.ok(await f.settle());
  assert.equal(await f.settle(), undefined);
  f.task(["L3 2026-11-28 client change, contract v2, touches S1: x"]);
  assert.ok(await f.settle());
  assert.equal(await f.settle(), undefined);
  f.user();
  assert.equal(await f.settle(), undefined); // nothing written in this request
  await f.wrote();
  f.task(["L3 2026-11-28 client change, contract v2, touches S1: x", "L4 2026-11-28 client change, contract v3, touches S2: y"]);
  assert.ok(await f.settle());
});

test("13 an entry proposed earlier stays first; the notice follows it", async () => {
  const f = fx();
  await f.ready();
  const mem = { type: "custom_message", customType: "qbit-memory", content: "m", display: false };
  const r = await f.settle([mem]);
  assert.equal(r.entries[0], mem);
  assert.equal(r.entries.length, 2);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const list: string[] = pkg.pi.extensions;
  assert.ok(list.indexOf("./extensions/qbit-memory.ts") < list.indexOf("./extensions/qbit-guards.ts"));
});

test("14 reviewState reads the Log shapes of rules/task.md", () => {
  const t = (log: string) => header() + log + "\n";
  assert.deepEqual(reviewState(t("")), { reviewed: false, changes: 0 });
  assert.deepEqual(reviewState(t("L3 d verified: RN-01 met; reviewed: approved")), { reviewed: true, changes: 0 });
  assert.deepEqual(reviewState(t("L2 d client change, contract v2, touches S1: x")), { reviewed: false, changes: 1 });
  // text before the Log is never read as a log line
  assert.equal(reviewState(["L3 reviewed: approved", "## Log", ""].join("\n")).reviewed, false);
});
