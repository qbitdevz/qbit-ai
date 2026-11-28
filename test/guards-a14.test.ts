import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { A14, DECLINED_ASSUMPTION } from "../extensions/guards/a14.ts";

const BLOCK_NO_DECL = "A14 Blocked: call qbit_declare before the first write of this task.";

function fixture(env: Record<string, string> = {}, branch: unknown[] = []) {
  const base = mkdtempSync(join(tmpdir(), "qbit-a14-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  // these tests declare rules at stake and read the contract: the BCDD module is on (a bcdd/ folder with a file)
  mkdirSync(join(project, "bcdd"), { recursive: true });
  writeFileSync(join(project, "bcdd", "contrato.md"), "x");
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => branch },
  };
  const g = createGuards({
    guards: [A14],
    env: { QBIT_HOME: home, ...env },
    userHome: base,
    now: () => new Date("2026-11-27T19:40:12.345Z"),
    git: () => undefined,
  });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const put = (rel: string, text: string) => {
    mkdirSync(join(project, rel, ".."), { recursive: true });
    writeFileSync(join(project, rel), text);
  };
  const write = (path: string, tool = "write") =>
    g.toolCall({ toolName: tool, toolCallId: "c", input: { path } }, ctx);
  const declare = (over: Record<string, unknown> = {}) =>
    g.declare(
      {
        understood: "add a button",
        assumed: "nothing",
        level: "Routine",
        rulesAtStake: [],
        interface: "none",
        reason: "",
        ...over,
      },
      ctx,
    );
  const user = () => g.input({ source: "interactive" });
  return { base, home, project, g, ctx, events, put, write, declare, user };
}

const OPEN = "# f\nRequirement: REQ-01\nRules at stake: none\n## Tasks\nT1 S1 active x\n";
const tracked = { level: "Tracked", reason: "needs a file", taskFile: "odd/tasks/x.md" };
const text = (r: { content: { text: string }[] }) => r.content.map((c) => c.text).join("\n");

test("1 write with no declaration is blocked; after a Routine declaration it is allowed", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  assert.deepEqual(await f.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
  assert.equal(f.events()[0].guard, "A14");
  assert.equal(f.events()[0].detail, "no declaration");
  await f.declare();
  assert.equal(await f.write("src/a.ts"), undefined);
  assert.equal(await f.write("src/a.ts", "edit"), undefined);
});

test("2 a new user message ends a Routine declaration; an extension input does not count", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  await f.declare();
  f.g.input({ source: "extension" });
  assert.equal(await f.write("src/a.ts"), undefined);
  f.user();
  assert.deepEqual(await f.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
});

test("3 a Tracked declaration on an open task file lasts across messages until every T line is done", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md", OPEN);
  f.user();
  await f.declare(tracked);
  f.user();
  assert.equal(await f.write("src/a.ts"), undefined);
  f.put("odd/tasks/x.md", "# f\n## Tasks\nT1 S1 done x\nT2 S2 dropped y\n## Log\n");
  f.user();
  assert.deepEqual(await f.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
  // a file with no T line is not closed
  f.put("odd/tasks/x.md", "# f\n## Tasks\n## Log\n");
  assert.equal(await f.write("src/a.ts"), undefined);
});

test("4 a missing task file blocks writes outside odd/ until it exists", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r = await f.declare(tracked);
  assert.notEqual(r.isError, true);
  assert.deepEqual(await f.write("src/a.ts"), {
    block: true,
    reason: "A14 Blocked: the task file odd/tasks/x.md does not exist yet. Write it first.",
  });
  assert.equal(f.events().find((e) => e.outcome === "denied").detail, "missing task file");
  assert.equal(await f.write("odd/tasks/x.md"), undefined);
  f.put("odd/tasks/x.md", OPEN);
  assert.equal(await f.write("src/a.ts"), undefined);
});

test("5 each refusal returns isError with its exact text and records nothing", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const cases: [Record<string, unknown>, string][] = [
    [{ rulesAtStake: ["RN-01", "RN-02"] }, "A14 Refused: business rules are at stake (RN-01, RN-02), so the level is at least Tracked."],
    [{ interface: "new screen" }, "A14 Refused: a new screen adds behavior a person can see, so the level is at least Tracked."],
    [{ level: "Tracked", reason: "", taskFile: "odd/tasks/x.md" }, "A14 Refused: a Tracked or Sensitive task needs a reason for its level."],
    [{ level: "Sensitive", reason: "r" }, "A14 Refused: a Tracked or Sensitive task names its task file under odd/tasks/."],
    [{ level: "Tracked", reason: "r", taskFile: "src/x.md" }, "A14 Refused: a Tracked or Sensitive task names its task file under odd/tasks/."],
    [{ level: "Tracked", reason: "r", taskFile: "odd/tasks/../../x.md" }, "A14 Refused: a Tracked or Sensitive task names its task file under odd/tasks/."],
  ];
  for (const [over, reason] of cases) {
    const r = await f.declare(over);
    assert.equal(r.isError, true);
    assert.equal(text(r), reason);
  }
  assert.deepEqual(await f.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
});

test("6 the task file header raises the level and the rules at stake, and the result says so", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md", "# f\nRequirement: REQ-01\nLevel: Sensitive - money\nRules at stake: RN-02\n## Tasks\nT1 active\n");
  f.user();
  const r = await f.declare(tracked);
  assert.match(text(r), /Level and rules at stake from odd\/tasks\/x\.md: Sensitive \| RN-02\./);
  assert.match(text(r), /Level Sensitive \| RN RN-02 \|/);
  assert.equal(r.details.declaration.level, "Sensitive");
  assert.deepEqual(r.details.declaration.rulesAtStake, ["RN-02"]);
});

test("7 the start line only at Tracked and Sensitive; Interface only when not none", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const a = text(await f.declare({ understood: "U", assumed: "A" }));
  assert.equal(a, "Understood: U  Assumed: A");
  const b = text(await f.declare({ interface: "existing screen" }));
  assert.equal(b.split("\n")[1], "Interface: existing screen");
  assert.ok(!b.includes("Level "));
  const c = text(await f.declare({ ...tracked, rulesAtStake: ["RN-01"], reason: "why" }));
  assert.equal(c.split("\n").at(-1), "Level Tracked | RN RN-01 | why");
  assert.ok(!c.includes("Interface:"));
  const d = text(await f.declare({ ...tracked, reason: "why" }));
  assert.match(d, /Level Tracked \| RN none \| why/);
});

test("8 in a child process the guard does not run", async () => {
  const f = fixture({ QBIT_AI_CHILD: "1" });
  await f.g.sessionStart({}, f.ctx);
  f.user();
  assert.equal(await f.write("src/a.ts"), undefined);
});

test("9 subagent_run is blocked for a writer agent and not for another", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const run = (agent: string) =>
    f.g.toolCall({ toolName: "subagent_run", toolCallId: "c", input: { agent, task: "x" } }, f.ctx);
  assert.deepEqual(await run("worker"), { block: true, reason: BLOCK_NO_DECL });
  assert.equal(await run("explore"), undefined);
  await f.declare();
  assert.equal(await run("worker"), undefined);
});

test("10 writing a task file with no Requirement/Exempt adds the A03 notice and an event", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  await f.declare();
  f.put("odd/tasks/y.md", "# y\nObjective: o\nRequirement: <REQ>\n## Tasks\n");
  const call = { toolName: "write", toolCallId: "w1", input: { path: "odd/tasks/y.md" } };
  assert.equal(await f.g.toolCall(call, f.ctx), undefined);
  const out = await f.g.toolResult({ ...call, content: [{ type: "text", text: "ok" }], isError: false }, f.ctx);
  const added = (out!.content as { text: string }[]).at(-1)!.text;
  assert.match(added, /^Notice: odd\/tasks\/y\.md names no Requirement or Exempt line/);
  assert.match(added, /has no "Rules at stake:" line/);
  const ev = f.events().find((e) => e.guard === "A03");
  assert.equal(ev.outcome, "notice");
  f.put("odd/tasks/z.md", "# z\nExempt: bug fix - x\nRules at stake: none\n");
  const z = { toolName: "edit", toolCallId: "w2", input: { path: "odd/tasks/z.md" } };
  assert.equal(await f.g.toolResult({ ...z, content: [], isError: false }, f.ctx), undefined);
  assert.equal(await f.g.toolResult({ ...call, content: [], isError: true }, f.ctx), undefined);
});

test("11 after a resumed session_start an earlier declaration on an open task file is still valid", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md", OPEN);
  f.user();
  const r = await f.declare(tracked);
  const branch = [
    { type: "message", message: { role: "toolResult", toolName: "qbit_declare", details: r.details } },
    { type: "message", message: { role: "toolResult", toolName: "qbit_declare", details: { refused: true } } },
  ];
  const f2 = fixture({}, branch);
  f2.put("odd/tasks/x.md", OPEN);
  await f2.g.sessionStart({ reason: "resume" }, f2.ctx);
  assert.equal(await f2.write("src/a.ts"), undefined);
  const f3 = fixture({}, []);
  f3.put("odd/tasks/x.md", OPEN);
  await f3.g.sessionStart({}, f3.ctx);
  assert.deepEqual(await f3.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
});

test("12 never lower: Sensitive stays, Routine naming a Tracked file becomes Tracked", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md", "# f\nLevel: Tracked - r\nRules at stake: none\n## Tasks\nT1 active\n");
  f.user();
  const s = await f.declare({ level: "Sensitive", reason: "money", risk: [1], taskFile: "odd/tasks/x.md" });
  assert.equal(s.details.declaration.level, "Sensitive");
  assert.ok(!text(s).includes("Level and rules at stake from"));
  const r = await f.declare({ level: "Routine", taskFile: "odd/tasks/x.md" });
  assert.equal(r.isError, undefined);
  assert.equal(r.details.declaration.level, "Tracked");
  assert.match(text(r), /Level and rules at stake from odd\/tasks\/x\.md: Tracked \| none\./);
});

test("13 a refused declaration writes one denied event with the refusal", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  await f.declare({ rulesAtStake: ["RN-01"] });
  const ev = f.events();
  assert.equal(ev.length, 1);
  assert.equal(ev[0].guard, "A14");
  assert.equal(ev[0].outcome, "denied");
  assert.equal(ev[0].detail, "rules at stake at Routine");
});

test("14 an accepted Tracked declaration with a new screen writes one declared event", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  await f.declare({ ...tracked, interface: "new screen" });
  const ev = f.events();
  assert.equal(ev.length, 1);
  assert.equal(ev[0].outcome, "declared");
  assert.equal(ev[0].detail, "Tracked new screen risk=none");
});

// D37: a declaration with assumptions waits for the user's confirmation.
test("15. a declaration with assumptions asks the user; yes records it, the write is allowed", async () => {
  const f = fixture();
  const asked: string[] = [];
  f.ctx.ui.confirm = async (title: string, question: string) => (asked.push(`${title}|${question}`), true);
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ assumed: "reports means the daily sales report" });
  assert.notEqual(r.isError, true);
  assert.equal(asked.length, 1);
  assert.match(asked[0], /^Assumptions\|Understood: add a button {2}Assumed: reports means the daily sales report\n\nGo on with these assumptions\?$/);
  assert.equal(await f.write("src/a.ts"), undefined);
  assert.deepEqual(f.events().map((e) => [e.outcome, e.detail]), [["declared", "Routine none risk=none confirmed"]]);
});

test("16. declined assumptions record nothing and the write stays blocked", async () => {
  const f = fixture();
  f.ctx.ui.confirm = async () => false;
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ assumed: "reports means the daily sales report" });
  assert.equal(r.isError, true);
  assert.equal(r.content[0].text, DECLINED_ASSUMPTION);
  assert.match(r.content[0].text, /technical/);
  assert.match(r.content[0].text, /another reasonable option, record it/);
  assert.match(r.content[0].text, /without asking/);
  assert.match(r.content[0].text, /business or the scope/);
  assert.match(r.content[0].text, /one question/);
  assert.deepEqual(await f.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
  assert.equal(f.events()[0].outcome, "declined");
});

test("17. assumptions with no interface are not declared and log blocked-no-ui", async () => {
  const f = fixture();
  (f.ctx as any).hasUI = false;
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ assumed: "reports means the daily sales report" });
  assert.equal(r.isError, true);
  assert.equal(r.content[0].text, 'Not declared: it assumes "reports means the daily sales report", which needs the user\'s confirmation, and no interface is available here. Ask the user what they meant, then declare again.');
  assert.deepEqual(await f.write("src/a.ts"), { block: true, reason: BLOCK_NO_DECL });
  assert.equal(f.events()[0].outcome, "blocked-no-ui");
});

test("18. assumed nothing (any case) does not ask", async () => {
  const f = fixture();
  let asked = 0;
  f.ctx.ui.confirm = async () => (asked++, true);
  await f.g.sessionStart({}, f.ctx);
  f.user();
  await f.declare({ assumed: " Nothing " });
  assert.equal(asked, 0);
  assert.equal(await f.write("src/a.ts"), undefined);
});

test("19. a refused declaration does not ask", async () => {
  const f = fixture();
  let asked = 0;
  f.ctx.ui.confirm = async () => (asked++, true);
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ assumed: "x", rulesAtStake: ["RN-01"] });
  assert.equal(r.isError, true);
  assert.equal(asked, 0);
});
