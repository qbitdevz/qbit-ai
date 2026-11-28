// Phase 4 unit 4a: task size and the one shared high-risk list L01 (docs/build/phase4/04-size-risk-close.md, tests 1 to 3 and 9).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { loadRecordSet, parseRecord } from "../extensions/core/records.ts";
import { contextFor, renderCore, renderRole, renderTool } from "../extensions/core/render.ts";
import { floorMatches, globToRegExp, riskItems } from "../extensions/core/l01.ts";
import { createGuards } from "../extensions/guards/runner.ts";
import { A14 } from "../extensions/guards/a14.ts";
import { parseHeader } from "../extensions/guards/task-state.ts";

const root = resolve(import.meta.dirname, "..");
const set = loadRecordSet(join(root, "rules"));
const bytes = (s: string) => Buffer.byteLength(s, "utf8");
const text = (r: { content: { text: string }[] }) => r.content.map((c) => c.text).join("\n");
const PREFIX = "[qbit-ai harness notice - not from the user]";

function fixture(env: Record<string, string> = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-risk-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] as unknown[] },
  };
  const g = createGuards({ guards: [A14], env: { QBIT_HOME: home, ...env }, userHome: base, now: () => new Date("2026-11-28T10:00:00.000Z"), git: () => undefined, markNotices: true });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const put = (rel: string, body: string) => {
    mkdirSync(join(project, rel, ".."), { recursive: true });
    writeFileSync(join(project, rel), body);
  };
  const declare = (over: Record<string, unknown> = {}) =>
    g.declare({ understood: "u", assumed: "nothing", level: "Routine", rulesAtStake: [], interface: "none", reason: "", ...over }, ctx);
  const wrote = async (path: string, tool = "write", id = `w${Math.random()}`) => {
    const call = { toolName: tool, toolCallId: id, input: { path } };
    await g.toolCall(call, ctx);
    return g.toolResult({ ...call, content: [{ type: "text", text: "ok" }], isError: false }, ctx);
  };
  return { base, home, project, g, ctx, events, put, declare, wrote, user: () => g.input({ source: "interactive" }) };
}

const sensitive = { level: "Sensitive", reason: "money", taskFile: "odd/tasks/x.md" };
const OPEN = "# f\nRequirement: REQ-01\nRules at stake: none\n## Tasks\nT1 S1 active x\n";

// ---- 1. the declaration

test("RL-1 a risk item with a level that is not Sensitive is refused, with its exact text", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  for (const level of ["Routine", "Tracked"]) {
    const r: any = await f.declare({ level, reason: "r", taskFile: "odd/tasks/x.md", risk: [3, 5] });
    assert.equal(r.isError, true);
    assert.equal(text(r), "A14 Refused: L01 item(s) 3, 5 make the level Sensitive.");
  }
  assert.equal(f.events().at(-1).detail, "risk without Sensitive");
  assert.equal(f.events().at(-1).outcome, "denied");
});

test("RL-1 Sensitive with no item is refused unless the reason starts with unclear:", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ ...sensitive, risk: [] });
  assert.equal(r.isError, true);
  assert.equal(text(r), 'A14 Refused: Sensitive needs an L01 item, or a reason that starts with "unclear:".');
  assert.equal(f.events().at(-1).detail, "Sensitive without item");
  const omitted: any = await f.declare(sensitive);
  assert.equal(omitted.isError, true, "an omitted risk is none");
  const odd: any = await f.declare({ ...sensitive, reason: "not unclear: money" });
  assert.equal(odd.isError, true, "the reason must start with unclear:");
  const ok: any = await f.declare({ ...sensitive, reason: "unclear: cannot tell what the job touches" });
  assert.notEqual(ok.isError, true);
  assert.equal(ok.details.declaration.level, "Sensitive");
  assert.deepEqual(ok.details.declaration.risk, []);
});

test("RL-1 Sensitive with an item is accepted; the event and the declaration show it; a missing risk is not a parameter error", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ ...sensitive, risk: [3, 1, 3] });
  assert.notEqual(r.isError, true);
  assert.deepEqual(r.details.declaration.risk, [1, 3]);
  assert.match(text(r), /^Risk: L01 item 1, 3$/m);
  assert.equal(f.events().at(-1).outcome, "declared");
  assert.equal(f.events().at(-1).detail, "Sensitive none risk=1,3");
  const routine: any = await f.declare({});
  assert.notEqual(routine.isError, true);
  assert.deepEqual(routine.details.declaration.risk, []);
  assert.doesNotMatch(text(routine), /Risk/);
  assert.equal(f.events().at(-1).detail, "Routine none risk=none");
});

test("RL-1 an item-1 declaration says where the Data change line goes; other items add nothing", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const one: any = await f.declare({ ...sensitive, risk: [1] });
  assert.match(text(one), /^Item 1: put the Data change line \(backup \| dry run \| rollback, see task\.md\) in odd\/tasks\/x\.md before the first write to stored data\.$/m);
  const five: any = await f.declare({ ...sensitive, risk: [5] });
  assert.doesNotMatch(text(five), /Data change/);
});

test("RL-1 an item outside 1 to 6, or not a whole number, is an invalid declaration", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  for (const risk of [[7], [0], ["3"], [1.5], "3", null]) {
    const r: any = await f.declare({ ...sensitive, risk });
    assert.equal(r.isError, true, JSON.stringify(risk));
    assert.match(text(r), /^A14 Refused: understood, assumed, level/);
  }
});

test("RL-1 the header's Risk items line is unioned with the declaration and never lowered", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md", "# f\nRequirement: REQ-01\nLevel: Sensitive - money\nRisk items: 1, 5\nRules at stake: none\n## Tasks\nT1 active\n");
  f.user();
  const a: any = await f.declare({ ...sensitive, risk: [3] });
  assert.deepEqual(a.details.declaration.risk, [1, 3, 5]);
  assert.match(text(a), /Risk: L01 item 1, 3, 5/);
  assert.match(text(a), /from odd\/tasks\/x\.md: Sensitive \| none \| risk 1, 3, 5\./);
  const b: any = await f.declare({ ...sensitive, risk: [] });
  assert.notEqual(b.isError, true, "the header's items count: Sensitive has an item");
  assert.deepEqual(b.details.declaration.risk, [1, 5]);
  const c: any = await f.declare({ level: "Tracked", reason: "r", taskFile: "odd/tasks/x.md" });
  assert.notEqual(c.isError, true, "a header with items raises a lower declaration, as it does the level");
  assert.equal(c.details.declaration.level, "Sensitive");
  assert.deepEqual(c.details.declaration.risk, [1, 5]);
});

test("RL-1 parseHeader reads Risk items: numbers, none, and a template placeholder", () => {
  assert.deepEqual(parseHeader("# f\nRisk items: 2, 5\n## Tasks\n").risk, [2, 5]);
  assert.deepEqual(parseHeader("# f\nRisk items: none\n").risk, []);
  assert.deepEqual(parseHeader("# f\nRisk items: <n>, ... | none\n").risk, []);
  assert.deepEqual(parseHeader("# f\nLevel: Tracked\n").risk, []);
  assert.deepEqual(parseHeader("# f\n## Log\nRisk items: 4\n").risk, [], "only the header counts");
});

test("RL-1 the declaration in the session is rebuilt with its risk after a resume", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r: any = await f.declare({ ...sensitive, risk: [2] });
  f.put("odd/tasks/x.md", OPEN);
  const branch = [{ type: "message", message: { role: "toolResult", toolName: "qbit_declare", details: r.details } }];
  const g2 = fixture();
  (g2.ctx.sessionManager as any).getBranch = () => branch;
  await g2.g.sessionStart({ reason: "resume" }, g2.ctx);
  assert.deepEqual((g2.g.state().current as any).risk, [2]);
});

// ---- 2. the L01 record

test("RL-2 L01 holds six items numbered 1 to 6 with a label and floor patterns that compile", () => {
  const items = riskItems(set);
  assert.deepEqual(items.map((i) => i.n), [1, 2, 3, 4, 5, 6]);
  for (const i of items) {
    assert.ok(i.label.length > 5, `item ${i.n}`);
    assert.ok(Array.isArray(i.floor), `item ${i.n}`);
    for (const p of i.floor) assert.ok(globToRegExp(p) instanceof RegExp, p);
  }
  assert.deepEqual(items.filter((i) => i.floor.length === 0).map((i) => i.n), [3, 4, 6], "contracts, concurrency and silent regressions have no path signal");
});

test("RL-2 the core, the verify body and every review body contain the L01 text byte for byte", () => {
  const l01 = set.records.find((r) => r.id === "L01")!;
  const line = l01.sections.get("core")!;
  assert.match(line, /^L01 /);
  assert.ok(bytes(line) <= 340, `${bytes(line)} bytes`);
  assert.ok(renderCore(set, contextFor({})).includes(line));
  assert.ok(renderCore(set, contextFor({ modules: new Set(["bcdd"]) })).includes(line));
  assert.equal(l01.sections.get("role:verify"), line);
  assert.equal(l01.sections.get("role:review"), line);
  assert.ok(renderRole(set, "verify").includes(line));
  assert.ok(renderRole(set, "review").includes(line));
  for (const n of [1, 2, 3, 4, 5, 6]) assert.match(line, new RegExp(`\\b${n} `), `item ${n} is named`);
});

test("RL-2 the six items are written once: no other record repeats the list", () => {
  const line = set.records.find((r) => r.id === "L01")!.sections.get("core")!;
  const mark = "installers, CI, deploy, dependencies";
  assert.ok(line.includes(mark));
  for (const r of set.records) if (r.id !== "L01") for (const [name, t] of r.sections) assert.equal(t.includes(mark), false, `${r.id} ${name} repeats the list`);
});

test("RL-2 the level text keeps the resume test and derives the level from size and items", () => {
  const core = renderCore(set, contextFor({}));
  assert.match(core, /Routine: [^\n]*resum/);
  assert.match(core, /Tracked: [^\n]*(behavior I can see|resum)/);
  assert.match(core, /Sensitive: any L01 item/);
  assert.match(core, /unclear/);
});

test("RL-2 the front matter of a record reads a list of items, one JSON object per line", () => {
  const r = parseRecord('---\nid: X1\nkind: text\nlayer: core\norder: 5\nitems:\n  - { "n": 1, "label": "a", "floor": ["**/x/**"] }\n  - { "n": 2, "label": "b", "floor": [] }\n---\n## core\nX1 text\n', "X1.md");
  assert.deepEqual(r.items, [{ n: 1, label: "a", floor: ["**/x/**"] }, { n: 2, label: "b", floor: [] }]);
  assert.throws(() => parseRecord("---\nid: X1\nkind: text\nlayer: core\norder: 5\nitems:\n  - not json\n---\n## core\nX1 text\n", "X1.md"), /items/);
});

test("RL-2 floor patterns: a path with no slash matches at any depth, a ** pattern crosses folders, others are anchored at the root", () => {
  const items = riskItems(set);
  const hit = (p: string) => floorMatches(items, p);
  assert.deepEqual(hit("db/migrations/001.sql"), [1]);
  assert.deepEqual(hit("migrations/001.txt"), [1]);
  assert.deepEqual(hit("src/schema.ts"), [1]);
  assert.deepEqual(hit("src/auth/login.ts"), [2]);
  assert.deepEqual(hit("config/db-secrets.json"), [2]);
  assert.deepEqual(hit("package.json"), [5]);
  assert.deepEqual(hit("packages/web/package.json"), [5]);
  assert.deepEqual(hit("pnpm-lock.yaml"), [5]);
  assert.deepEqual(hit("package-lock.json"), [5]);
  assert.deepEqual(hit("backend/Cargo.lock"), [5]);
  assert.deepEqual(hit("src/clock.ts"), [], "a name that merely contains lock is not a lock file");
  assert.deepEqual(hit(".github/workflows/ci.yml"), [5]);
  assert.deepEqual(hit("Dockerfile.prod"), [5]);
  assert.deepEqual(hit("deploy/app.yml"), [5]);
  assert.deepEqual(hit("src/deploy/app.ts"), [], "deploy/** is anchored at the root");
  assert.deepEqual(hit("src/app.ts"), []);
  assert.deepEqual(hit("README.md"), []);
});

// ---- 3. floor notices

test("RL-3 a write to a migration with item 1 undeclared appends one notice and an A16 event; the next write to that item has none", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  await f.declare({});
  const out: any = await f.wrote("db/migrations/001.sql");
  assert.equal(out.content.at(-1).text, `${PREFIX} db/migrations/001.sql looks like L01 item 1. Declare it or say in the close why not.`);
  const ev = f.events().find((e) => e.guard === "A16");
  assert.equal(ev.outcome, "notice");
  assert.equal(ev.detail, "floor item 1 db/migrations/001.sql");
  assert.equal(await f.wrote("db/migrations/002.sql", "edit"), undefined, "once per item per session");
  const other: any = await f.wrote(".github/workflows/ci.yml");
  assert.match(other.content.at(-1).text, /\.github\/workflows\/ci\.yml looks like L01 item 5\./);
  f.user();
  assert.equal(await f.wrote("db/migrations/003.sql"), undefined, "still once per session after a new message");
});

test("RL-3 with the item declared there is no notice; a path outside the project root has none; a failed write has none", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  await f.declare({ ...sensitive, reason: "stored data", risk: [1] });
  f.put("odd/tasks/x.md", OPEN);
  assert.equal(await f.wrote("db/migrations/001.sql"), undefined);
  const g = fixture();
  await g.g.sessionStart({}, g.ctx);
  g.user();
  await g.declare({});
  assert.equal(await g.wrote(join(g.base, "elsewhere", "migrations", "x.sql")), undefined, "outside the project");
  const call = { toolName: "write", toolCallId: "bad", input: { path: "db/migrations/9.sql" } };
  assert.equal(await g.g.toolResult({ ...call, content: [], isError: true }, g.ctx), undefined);
  assert.equal(await g.g.toolResult({ toolName: "read", toolCallId: "r", input: { path: "db/migrations/9.sql" }, content: [], isError: false }, g.ctx), undefined);
  assert.equal(g.events().filter((e) => e.guard === "A16").length, 0);
});

test("RL-3 guards.A16 off removes the floor notices", async () => {
  const f = fixture();
  writeFileSync(join(f.home, "settings.json"), JSON.stringify({ guards: { A16: "off" } }));
  await f.g.sessionStart({}, f.ctx);
  f.user();
  await f.declare({});
  assert.equal(await f.wrote("db/migrations/001.sql"), undefined);
});

test("RL-3 a worker process gets no floor notice", async () => {
  const f = fixture({ QBIT_AI_CHILD: "1" });
  await f.g.sessionStart({}, f.ctx);
  f.user();
  assert.equal(await f.wrote("db/migrations/001.sql"), undefined);
});

// ---- 9. size

test("RL-9 the qbit_declare declaration, with the new field, stays within its ceiling and its description within 300 bytes", () => {
  const t = renderTool(set, "qbit_declare");
  assert.ok(bytes(t.description) <= 300, `${bytes(t.description)}`);
  const decl = bytes("qbit_declare") + bytes(t.description) + bytes(JSON.stringify(t.parameters));
  assert.ok(decl <= 1340, `${decl} bytes`);
  assert.ok("risk" in (t.parameters.properties as object));
  assert.equal((t.parameters.required as string[]).includes("risk"), false, "risk is optional");
});

test("RL-3 relativeInside accepts a native Windows root with backslashes, case-insensitively on win32 only", async () => {
  const { relativeInside } = await import("../extensions/guards/runner.ts");
  assert.equal(relativeInside("C:\\Proj\\app", "c:/proj/app/db/migrations/001.sql", "win32"), "db/migrations/001.sql");
  assert.equal(relativeInside("C:\\Proj\\app\\", "C:\\Proj\\app\\db\\x.sql", "win32"), "db/x.sql");
  assert.equal(relativeInside("C:\\Proj\\app", "C:/Proj/other/x.sql", "win32"), undefined);
  assert.equal(relativeInside("C:\\Proj\\app", "c:/proj/app/x.sql", "linux"), undefined);
  assert.equal(relativeInside("/p/app", "/p/app/../x", "linux"), undefined);
});
