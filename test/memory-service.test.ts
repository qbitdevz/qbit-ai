// Memory (docs/build/memory/01-memory.md): the service over a fake store, and the Pi wiring over a fake pi.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createMemoryService } from "../extensions/memory/service.ts";
import { registerMemory } from "../extensions/memory/register.ts";
import { MemoryUnavailable, type Found, type MemoryStore, type SaveRequest } from "../extensions/memory/types.ts";

class FakeStore implements MemoryStore {
  entries: (Found & { saveKey: string })[] = [];
  saves: SaveRequest[] = [];
  searches: { text: string; type?: string; limit: number }[] = [];
  fail: string | undefined;
  failOnSave: number[] = [];
  private n = 0;
  async save(r: SaveRequest) {
    const idx = this.n++;
    if (this.fail) throw new MemoryUnavailable(this.fail);
    if (this.failOnSave.includes(idx)) throw new MemoryUnavailable("save failed");
    this.saves.push(r);
    const entry = { type: r.type, key: r.key, title: r.title, content: r.content, project: r.project, date: `2026-11-28 10:00:${String(this.saves.length).padStart(2, "0")}`, saveKey: `${r.project}|${r.key}` };
    const at = this.entries.findIndex((e) => e.saveKey === entry.saveKey);
    if (at >= 0) this.entries[at] = entry;
    else this.entries.push(entry);
  }
  async search(q: { text: string; type?: "preference" | "decision" | "correction"; limit: number }) {
    this.searches.push(q);
    if (this.fail) throw new MemoryUnavailable(this.fail);
    const words = q.text.toLowerCase().split(/\s+/).filter(Boolean);
    return this.entries
      .filter((e) => (!q.type || e.type === q.type) && words.some((w) => (e.title + "\n" + e.content).toLowerCase().includes(w)))
      .slice(0, q.limit);
  }
}

const NOW = () => new Date("2026-11-28T12:00:00Z");
const svc = (store: MemoryStore, project = "qbit-ai") => createMemoryService({ store, project: () => project, now: NOW });
const decl = { rules: ["RN-05"], taskFile: "odd/tasks/login.md" };

// 8
test("M8 remember: nothing, and the mechanical refusals", async () => {
  const store = new FakeStore();
  const s = svc(store);
  const none = await s.remember([], decl);
  assert.equal(none.saved, 0);
  assert.doesNotMatch(none.text, /^Memory:/m);
  assert.equal(store.saves.length, 0);
  for (const items of [
    [1, 2, 3].map((i) => ({ type: "preference", text: `p${i}` })),
    [{ type: "note", text: "x" }],
    [{ type: "preference", text: "  " }],
    [{ type: "correction", text: "you forgot the test" }],
  ]) {
    const r = await s.remember(items as any, decl);
    assert.equal(r.refused, true);
    assert.equal(r.saved, 0);
  }
  assert.equal(store.saves.length, 0);
});

// 9
test("M9 a correction counts its repeats across projects; a decision is replaced", async () => {
  const store = new FakeStore();
  const shop = svc(store, "shop");
  const first = await shop.remember([{ type: "correction", text: "R19 skipped the failing test" }], { rules: [] });
  assert.equal(first.saved, 1);
  assert.match(store.saves[0].content, /^Seen: 1 \| 2026-11-28 shop$/m);
  assert.doesNotMatch(first.text, /Second repeat/);
  assert.match(first.text, /^Memory: correction: R19 skipped the failing test/m);

  const second = await svc(store, "qbit-ai").remember([{ type: "correction", text: "R19 skipped the test again" }], decl);
  assert.equal(store.entries.length, 1, "one entry per key");
  assert.equal(store.saves[1].project, "shop", "updated under the project that owns the key");
  assert.match(store.saves[1].content, /^Seen: 2 \| 2026-11-28 shop; 2026-11-28 qbit-ai$/m);
  assert.match(store.saves[1].content, /^RN: RN-05$/m);
  assert.match(store.saves[1].content, /^Task: odd\/tasks\/login\.md$/m);
  assert.match(second.text, /Second repeat of R19: offer in Next: "Proposed rule: .+\. Add to your rules\?"/);

  const third = await svc(store, "qbit-ai").remember([{ type: "correction", text: "R19 once more" }], decl);
  assert.match(store.saves[2].content, /^Seen: 3 \|/m);
  assert.doesNotMatch(third.text, /Second repeat/);

  await shop.remember([{ type: "decision", text: "Use SQLite because it is simple", topic: "store" }], decl);
  await shop.remember([{ type: "decision", text: "Use Postgres because of concurrency", topic: "store" }], decl);
  const decisions = store.entries.filter((e) => e.type === "decision");
  assert.equal(decisions.length, 1);
  assert.match(decisions[0].content, /Text: Use Postgres/);
  assert.doesNotMatch(decisions[0].content, /^Seen:/m);
});

// 10
test("M10 a secret in the text is never stored and the result says so", async () => {
  const store = new FakeStore();
  const r = await svc(store).remember([{ type: "preference", text: "deploy with token " + "gh" + "p_" + "abcdefghijklmnopqrstuvwxyz0123456789 always" }], {});
  assert.equal(r.saved, 1);
  assert.doesNotMatch(JSON.stringify(store.saves), /ghp_abc/);
  assert.match(r.text, /redacted/i);
});

// 11
test("M11 an unavailable store gives a normal result, and never throws", async () => {
  const down = new FakeStore();
  down.fail = "engram not found on PATH";
  const r = await svc(down).remember([{ type: "preference", text: "tabs" }], {});
  assert.equal(r.saved, 0);
  assert.equal(r.unavailable, "engram not found on PATH");
  assert.match(r.text, /Memory is not available \(engram not found on PATH\)\. Nothing was saved/);
});

// 12
test("M12 recall: corrections at Routine, plus decisions at Tracked, at most 3, corrections first", async () => {
  const store = new FakeStore();
  const s = svc(store);
  await s.remember([{ type: "correction", text: "R19 login test skipped" }], { rules: ["RN-05"] });
  await s.remember([{ type: "decision", text: "login lockout after five tries", topic: "lockout" }, { type: "decision", text: "login form is a modal", topic: "modal" }], { rules: ["RN-05"] });
  await s.remember([{ type: "decision", text: "login uses cookies", topic: "cookies" }], {});
  const q = { rules: ["RN-05"], taskFile: "odd/tasks/login.md", understood: "add login lockout" };

  store.searches.length = 0;
  const routine = await s.recall({ ...q, level: "Routine" });
  assert.deepEqual(store.searches.map((x) => x.type), ["correction"]);
  assert.match(routine!, /^\[qbit-ai harness notice - not from the user]/);
  assert.match(routine!, /correction qbit\/learn\/R19: /);
  assert.doesNotMatch(routine!, /decision /);

  store.searches.length = 0;
  const tracked = (await s.recall({ ...q, level: "Tracked" }))!;
  assert.deepEqual(store.searches.map((x) => x.type).sort(), ["correction", "decision"]);
  const lines = tracked.split("\n").slice(1);
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^correction /);
  for (const l of lines) assert.ok(l.length <= 200, l);
  assert.match(lines[1], /^decision qbit\/decision\//);

  assert.equal(await s.recall({ rules: [], understood: "a b", level: "Routine" }), undefined);
  assert.equal(await s.recall({ rules: ["RN-99"], understood: "nothing matches xyzzy", level: "Tracked" }), undefined);
  const down = new FakeStore();
  down.fail = "x";
  assert.equal(await svc(down).recall({ ...q, level: "Tracked" }), undefined);
});

// 13
test("M13 preferences: newest first, one per key, capped; none gives nothing", async () => {
  const store = new FakeStore();
  const s = svc(store);
  assert.deepEqual(await s.preferences(), {});
  for (let i = 0; i < 14; i++) await s.remember([{ type: "preference", text: `preference number ${i} ${"x".repeat(60)}`, topic: `p${i}` }], {});
  await s.remember([{ type: "preference", text: "preference number 3 changed", topic: "p3" }], {});
  const { text } = await s.preferences();
  const lines = text!.split("\n").slice(1);
  assert.equal(lines.length, 10);
  assert.ok(Buffer.byteLength(text!) <= 1600);
  assert.match(lines[0], /^- preference number 3 changed/);
  assert.equal(new Set(lines).size, lines.length);
  for (const l of lines) assert.ok(l.length <= 164);
  const down = new FakeStore();
  down.fail = "engram timed out";
  assert.deepEqual(await svc(down).preferences(), { unavailable: "engram timed out" });
});

// ---- wiring --------------------------------------------------------------------------------------

function fakePi() {
  const handlers = new Map<string, (e: any, c: any) => any>();
  const tools = new Map<string, any>();
  const messages: { message: any; options: any }[] = [];
  const pi = {
    on: (name: string, h: any) => handlers.set(name, h),
    registerTool: (t: any) => tools.set(t.name, t),
    sendMessage: (message: any, options: any) => messages.push({ message, options }),
  };
  return { pi, handlers, tools, messages };
}
function ctxOf() {
  const notes: string[] = [];
  return { notes, ctx: { cwd: "D:/Proyectos/Mi App", hasUI: true, ui: { notify: (m: string) => notes.push(m) } } };
}
function wire(store: MemoryStore, env: Record<string, string | undefined> = {}) {
  const f = fakePi();
  registerMemory(f.pi as any, { store, env, project: () => "mi-app", now: NOW, schemas: { close: {}, recall: {} } });
  return f;
}
const withPref = async (store: FakeStore) => svc(store).remember([{ type: "preference", text: "reports in Spanish" }], {});

// 14
test("M14 registers two tools and the four hooks", () => {
  const f = wire(new FakeStore());
  assert.deepEqual([...f.tools.keys()].sort(), ["qbit_close", "qbit_recall"]);
  for (const h of ["session_start", "input", "tool_result", "agent_before_settle"]) assert.ok(f.handlers.has(h), h);
});

// 15
test("M15 session start: preferences queued for the next prompt; resume, off and child do nothing", async () => {
  const store = new FakeStore();
  await withPref(store);
  const f = wire(store);
  const { ctx, notes } = ctxOf();
  await f.handlers.get("session_start")!({ reason: "startup" }, ctx);
  assert.equal(f.messages.length, 1);
  assert.equal(f.messages[0].message.customType, "qbit-memory");
  assert.equal(f.messages[0].message.display, false);
  assert.match(f.messages[0].message.content, /reports in Spanish/);
  assert.deepEqual(f.messages[0].options, { deliverAs: "nextTurn" });
  assert.deepEqual(notes, []);

  for (const reason of ["resume", "fork", "reload"]) await f.handlers.get("session_start")!({ reason }, ctx);
  assert.equal(f.messages.length, 1);

  const empty = wire(new FakeStore());
  await empty.handlers.get("session_start")!({ reason: "new" }, ctx);
  assert.equal(empty.messages.length, 0);

  const down = new FakeStore();
  down.fail = "engram not found on PATH";
  const d = wire(down);
  await d.handlers.get("session_start")!({ reason: "startup" }, ctx);
  await d.handlers.get("session_start")!({ reason: "startup" }, ctx);
  assert.deepEqual(notes, ["qbit memory: engram not found on PATH; memory is off for this session."]);
  assert.equal(d.messages.length, 0);

  for (const env of [{ QBIT_MEMORY: "off" }, { QBIT_AI_CHILD: "1" }]) {
    const s = new FakeStore();
    await withPref(s);
    s.searches.length = 0;
    const o = wire(s, env);
    await o.handlers.get("session_start")!({ reason: "startup" }, ctx);
    assert.equal(o.messages.length, 0);
    assert.equal(s.searches.length, 0);
    const r = await o.tools.get("qbit_close").execute("id", { memory: [{ type: "preference", text: "x" }] }, undefined, undefined, ctx);
    assert.match(r.content[0].text, /off/i);
    assert.equal(s.saves.length, 1, "nothing new saved");
  }
});

const declared = (over: Record<string, unknown> = {}) => ({
  toolName: "qbit_declare",
  toolCallId: "c1",
  isError: false,
  content: [{ type: "text", text: "Understood: x" }],
  input: { understood: "add login lockout", level: "Tracked", rulesAtStake: ["RN-05"], taskFile: "odd/tasks/login.md", interface: "none", assumed: "nothing", reason: "r" },
  details: { declaration: { level: "Tracked", rulesAtStake: ["RN-05"], taskFile: "odd/tasks/login.md", interface: "none" } },
  ...over,
});

// 16
test("M16 the declare result carries the recall; errors and other tools are untouched; the declaration is stored", async () => {
  const store = new FakeStore();
  await svc(store).remember([{ type: "decision", text: "login lockout after five tries", topic: "lockout" }], { rules: ["RN-05"] });
  const f = wire(store);
  const { ctx } = ctxOf();
  const patched = await f.handlers.get("tool_result")!(declared(), ctx);
  assert.equal(patched.content.length, 2);
  assert.equal(patched.content[0].text, "Understood: x");
  assert.match(patched.content[1].text, /^\[qbit-ai harness notice - not from the user][\s\S]*decision qbit\/decision\/lockout/);

  assert.equal(await f.handlers.get("tool_result")!(declared({ isError: true }), ctx), undefined);
  assert.equal(await f.handlers.get("tool_result")!(declared({ toolName: "read" }), ctx), undefined);

  const r = await f.tools.get("qbit_close").execute("id", { memory: [{ type: "preference", text: "tabs" }] }, undefined, undefined, ctx);
  assert.match(r.content[0].text, /^Memory: preference: tabs/);
  const saved = store.saves.at(-1)!;
  assert.match(saved.content, /^RN: RN-05$/m);
  assert.match(saved.content, /^Task: odd\/tasks\/login\.md$/m);
  assert.equal(saved.project, "mi-app");

  const down = new FakeStore();
  down.fail = "x";
  const d = wire(down);
  assert.equal(await d.handlers.get("tool_result")!(declared(), ctx), undefined);
});

test("M16b qbit_recall returns at most three lines and never throws", async () => {
  const store = new FakeStore();
  const s = svc(store);
  for (let i = 0; i < 5; i++) await s.remember([{ type: "decision", text: `conflict R0${i} R9${i} ask once`, topic: `c${i}` }], {});
  const f = wire(store);
  const { ctx } = ctxOf();
  const r = await f.tools.get("qbit_recall").execute("id", { query: "ask" }, undefined, undefined, ctx);
  assert.equal(r.content[0].text.split("\n").length, 3);
  const none = await f.tools.get("qbit_recall").execute("id", { query: "zzzzzz" }, undefined, undefined, ctx);
  assert.match(none.content[0].text, /Nothing found/);
  store.fail = "engram timed out";
  const bad = await f.tools.get("qbit_recall").execute("id", { query: "ask" }, undefined, undefined, ctx);
  assert.match(bad.content[0].text, /Memory is not available \(engram timed out\)/);
});

// 17
test("M17 settle: one continuation per user message when files were written and nothing was remembered", async () => {
  const f = wire(new FakeStore());
  const { ctx } = ctxOf();
  const settle = () => f.handlers.get("agent_before_settle")!({ entries: [], continue: false }, ctx);
  const user = () => f.handlers.get("input")!({ source: "interactive", text: "hi" }, ctx);
  const wrote = (over: Record<string, unknown> = {}) =>
    f.handlers.get("tool_result")!({ toolName: "write", toolCallId: "w", isError: false, content: [], input: { path: "a.ts" }, ...over }, ctx);

  await user();
  assert.equal(await settle(), undefined, "no write, no continuation");
  await wrote({ isError: true });
  assert.equal(await settle(), undefined, "a failed write does not count");
  await wrote({ toolName: "mcp__custom-tools__edit" });
  const first = await settle();
  assert.equal(first.continue, true);
  assert.equal(first.entries.at(-1).type, "custom_message");
  assert.equal(first.entries.at(-1).display, false);
  assert.match(first.entries.at(-1).content, /^\[qbit-ai harness notice - not from the user].*qbit_close/s);
  assert.equal(await settle(), undefined, "once per user message");

  await f.handlers.get("input")!({ source: "extension", text: "continuation" }, ctx);
  await wrote();
  assert.equal(await settle(), undefined, "an extension message does not re-arm");

  await user();
  await wrote();
  await f.tools.get("qbit_close").execute("id", { memory: [] }, undefined, undefined, ctx);
  assert.equal(await settle(), undefined, "after qbit_close none");

  await user();
  await wrote();
  assert.equal((await settle()).continue, true, "a new user message re-arms");
});

// Unit 4: the continuation asks for the close, which carries the risk line as well as memory, so memory being off or down no longer hides it.
test("M17b settle does nothing for a child; with memory off or the store failed it still asks for the close (the risk line)", async () => {
  const { ctx } = ctxOf();
  const armed = async (f: ReturnType<typeof wire>) => {
    await f.handlers.get("input")!({ source: "interactive" }, ctx);
    await f.handlers.get("tool_result")!({ toolName: "write", toolCallId: "w", isError: false, content: [], input: {} }, ctx);
    return f.handlers.get("agent_before_settle")!({ entries: [], continue: false }, ctx);
  };
  assert.equal(await armed(wire(new FakeStore(), { QBIT_AI_CHILD: "1" })), undefined);
  assert.equal((await armed(wire(new FakeStore(), { QBIT_MEMORY: "off" })))?.continue, true);
  const down = new FakeStore();
  down.fail = "engram not found on PATH";
  const f = wire(down);
  await f.handlers.get("session_start")!({ reason: "startup" }, ctx);
  assert.equal((await armed(f))?.continue, true);
});

// 18
import { existsSync, readFileSync } from "node:fs";
import { defaultCore } from "../extensions/core/default.ts";
test("M18 the extension is listed in package.json and the status paragraph no longer says memory is missing", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(pkg.pi.extensions.includes("./extensions/qbit-memory.ts"));
  assert.ok(existsSync(new URL("../extensions/qbit-memory.ts", import.meta.url)));
  assert.doesNotMatch(defaultCore(), /not built in this version/i); // the status paragraph is gone (unit 1)
});

// Redaction before the store (verification B1, M-a)
const JWT = ["ey" + "JhbGciOiJIUzI1NiJ9", "ey" + "JzdWIiOiIxMjM0NTY3ODkwIn0", "dBjftJeZ4CVPmB92K27uhbUJU1p1r"].join(".");
const SHAPES: [string, string][] = [
  ["DATABASE_PASSWORD=hunter2value", "hunter2value"],
  ["DB_PASS=hunter2value", "hunter2value"],
  ["AUTH_TOKEN=abc123def", "abc123def"],
  ["CLIENT_SECRET=abc123def", "abc123def"],
  ["OPENAI_API_KEY='abc123def'", "abc123def"],
  ["STRIPE_KEY=whsec" + "_abc123def456", "abc123def456"],
  ["AWS_ACCESS_KEY_ID=AK" + "IAIOSFODNN7EXAMPLE", "IOSFODNN7EXAMPLE"],
  ["APP_PWD=zzqq1234", "zzqq1234"],
  ['{"password": "hunter2value"}', "hunter2value"],
  ["{'api_key':'hunter2value'}", "hunter2value"],
  ["use sk" + "_live_51HabcdefGHIJ1234567890", "51HabcdefGHIJ1234567890"],
  ["use sk" + "_test_51HabcdefGHIJ1234567890", "51HabcdefGHIJ1234567890"],
  ["use rk" + "_live_51HabcdefGHIJ1234567890", "51HabcdefGHIJ1234567890"],
  ["hook whsec" + "_abcdef1234567890", "abcdef1234567890"],
  ["npm" + "_abcdefghijklmnopqrstuvwxyz0123456789", "abcdefghijklmnopqrstuvwxyz"],
  ["glpat" + "-abcdefghij1234567890", "abcdefghij1234567890"],
  ["hf" + "_abcdefghijklmnopqrstuvwxyz", "abcdefghijklmnopqrstuvwxyz"],
  ["Authorization: Basic dXNlcjpwYXNzd29yZA==", "dXNlcjpwYXNzd29yZA"],
  ["redis:" + "//:pw0rdsecret" + "@host:6379", "pw0rdsecret"],
  [`jwt ${JWT}`, "dBjftJeZ4CVPmB92K27uhbUJU1p1r"],
  [`jwt ${JWT}`, "eyJzdWIiOiIxMjM0NTY3ODkwIn0"],
  [`jwt ${JWT}`, "eyJhbGciOiJIUzI1NiJ9"],
];

for (const [input, needle] of SHAPES) {
  test(`redaction before store: ${input.slice(0, 30)}`, async () => {
    for (const where of ["text", "topic", "task", "rule"] as const) {
      const store = new FakeStore();
      const d = { rules: ["RN-05"], taskFile: "odd/tasks/login.md" } as { rules: string[]; taskFile: string };
      const item = { type: "preference", text: "prefer tabs", topic: undefined as string | undefined };
      if (where === "text") item.text = input;
      if (where === "topic") item.topic = input;
      if (where === "task") d.taskFile = input;
      if (where === "rule") d.rules = [input];
      const r = await svc(store).remember([item], d);
      assert.equal(r.refused, undefined, where);
      assert.equal(store.saves.length, 1, where);
      const s = store.saves[0];
      for (const f of [s.key, s.title, s.content]) assert.ok(!f.includes(needle), `${where}: ${f}`);
    }
  });
}

test("ordinary text is not redacted before the store", async () => {
  for (const t of ["prefer pnpm over npm", "use PascalCase for components", "the password reset screen needs a link", "keep the API key rotation note short"]) {
    const store = new FakeStore();
    await svc(store).remember([{ type: "preference", text: t }], decl);
    assert.ok(store.saves[0].content.endsWith(`Text: ${t}`), t);
    assert.ok(!store.saves[0].key.includes("redacted"), t);
  }
});

// ---- advisories (R3-001, R4) -------------------------------------------------------------------

// R3-001
test("M9b the existing-entry lookup is exact even with more than 10 entries of the type", async () => {
  const store = new FakeStore();
  const shop = svc(store, "shop");
  for (let i = 20; i < 34; i++) await shop.remember([{ type: "correction", text: `R${i} older mistake` }], {});
  await shop.remember([{ type: "correction", text: "R19 skipped the failing test" }], {});
  assert.equal(store.entries.length, 15);
  // the target is not among the first 10 a search by the shared words returns
  assert.ok(!store.entries.slice(0, 10).some(({ key }) => key === "qbit/learn/R19"));
  await svc(store, "qbit-ai").remember([{ type: "correction", text: "R19 skipped the test again" }], {});
  assert.equal(store.entries.filter(({ key }) => key === "qbit/learn/R19").length, 1, "one entry per key");
  const last = store.saves[store.saves.length - 1];
  assert.equal(last.project, "shop");
  assert.match(last.content, /^Seen: 2 \|/m);
  for (const q of store.searches) assert.doesNotMatch(q.text, /\b(qbit|learn)\b/i, "only the distinctive terms are searched");
});

// R4 remember-partial-failure-offline
test("M11b an unavailable store is tried once, not once per item", async () => {
  const down = new FakeStore();
  down.fail = "engram timed out";
  const r = await svc(down).remember([{ type: "preference", text: "first" }, { type: "preference", text: "second" }], {});
  assert.equal(r.saved, 0);
  assert.equal(r.unavailable, "engram timed out");
  assert.equal(down.searches.length, 1, "no further store call after the first MemoryUnavailable");
  const flaky = new FakeStore();
  flaky.failOnSave = [0];
  const two = await svc(flaky).remember([{ type: "preference", text: "first" }, { type: "preference", text: "second" }], {});
  assert.equal(two.saved, 0);
  assert.equal(flaky.searches.length, 1);
  assert.match(two.text, /Memory is not available \(save failed\)/);
});

// R4 tool-calls-ignore-unavailable
test("M15b after session start marked memory unavailable, the tools answer without calling the store", async () => {
  const down = new FakeStore();
  down.fail = "engram not found on PATH";
  const f = wire(down);
  const { ctx } = ctxOf();
  await f.handlers.get("session_start")!({ reason: "startup" }, ctx);
  const before = down.searches.length + down.saves.length;
  const r = await f.tools.get("qbit_close").execute("id", { memory: [{ type: "preference", text: "tabs" }] }, undefined, undefined, ctx);
  assert.match(r.content[0].text, /Memory is not available \(engram not found on PATH\)\. Nothing was saved/);
  assert.notEqual(r.isError, true);
  const q = await f.tools.get("qbit_recall").execute("id", { query: "tabs" }, undefined, undefined, ctx);
  assert.match(q.content[0].text, /Memory is not available \(engram not found on PATH\)/);
  assert.equal(down.searches.length + down.saves.length, before, "the store was not called");
});

// R3-remember-flag-before-refusal
test("M17c a refused or failed qbit_close keeps the settle continuation; a saved or empty one suppresses it", async () => {
  const { ctx } = ctxOf();
  const arm = async (f: ReturnType<typeof wire>) => {
    await f.handlers.get("input")!({ source: "interactive" }, ctx);
    await f.handlers.get("tool_result")!({ toolName: "write", toolCallId: "w", isError: false, content: [], input: {} }, ctx);
  };
  const settle = (f: ReturnType<typeof wire>) => f.handlers.get("agent_before_settle")!({ entries: [], continue: false }, ctx);
  const call = (f: ReturnType<typeof wire>, items: unknown) => f.tools.get("qbit_close").execute("id", { memory: items }, undefined, undefined, ctx);

  for (const bad of [
    [1, 2, 3].map((i) => ({ type: "preference", text: `p${i}` })),
    [{ type: "note", text: "x" }],
    [{ type: "correction", text: "you forgot the test" }],
  ]) {
    const f = wire(new FakeStore());
    await arm(f);
    assert.equal((await call(f, bad)).isError, true);
    assert.equal((await settle(f))?.continue, true, "a refused call leaves the continuation active");
  }

  const down = new FakeStore();
  const g = wire(down);
  await arm(g);
  down.fail = "engram timed out";
  await call(g, [{ type: "preference", text: "tabs" }]);
  down.fail = undefined;
  // store failure marks memory unavailable, which suppresses the settle on its own; the flag itself must stay unset
  assert.equal(await settle(g), undefined);

  const ok = wire(new FakeStore());
  await arm(ok);
  await call(ok, [{ type: "preference", text: "tabs" }]);
  assert.equal(await settle(ok), undefined, "a saved item suppresses it");

  const empty = wire(new FakeStore());
  await arm(empty);
  await call(empty, []);
  assert.equal(await settle(empty), undefined, "an explicit empty list is a legitimate close");
});
