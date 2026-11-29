// Phase 4 unit 4b: qbit_close, the close declaration (docs/build/phase4/04-size-risk-close.md, tests 4 and 6 to 9).
// The tool is registered by memory/register.ts (it keeps the memory step of A07) and is checked by the guards runner through a bridge.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { FINAL_REMINDER, registerMemory } from "../extensions/memory/register.ts";
import { createGuards } from "../extensions/guards/runner.ts";
import { A14 } from "../extensions/guards/a14.ts";
import { DOC_EXTENSIONS, isDocumentation } from "../extensions/guards/a16.ts";
import { loadRecordSet } from "../extensions/core/records.ts";
import { renderTool } from "../extensions/core/render.ts";
import { MemoryUnavailable, type Found, type MemoryStore, type SaveRequest } from "../extensions/memory/types.ts";

const root = resolve(import.meta.dirname, "..");
const set = loadRecordSet(join(root, "rules"));
const NOW = () => new Date("2026-11-28T12:00:00Z");
const PREFIX = "[qbit-ai harness notice - not from the user]";

class FakeStore implements MemoryStore {
  saves: SaveRequest[] = [];
  entries: Found[] = [];
  async save(r: SaveRequest) {
    this.saves.push(r);
    this.entries.push({ type: r.type, key: r.key, title: r.title, content: r.content, project: r.project, date: "2026-11-28 10:00:00" });
  }
  async search(q: { text: string; limit: number }) {
    return this.entries.filter((e) => q.text.split(/\s+/).some((w) => w && (e.title + e.content).toLowerCase().includes(w.toLowerCase()))).slice(0, q.limit);
  }
}

function setup(opts: { env?: Record<string, string>; bcdd?: boolean; settings?: unknown; store?: MemoryStore } = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-close-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  if (opts.bcdd) {
    mkdirSync(join(project, "bcdd"));
    writeFileSync(join(project, "bcdd", "contrato.md"), "x");
  }
  if (opts.settings) writeFileSync(join(home, "settings.json"), JSON.stringify(opts.settings));
  const env = { QBIT_HOME: home, ...(opts.env ?? {}) };
  const ctx: any = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
  };
  const g = createGuards({ guards: [A14], env, userHome: base, now: NOW, git: () => undefined, markNotices: true });
  const store = opts.store ?? new FakeStore();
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
  const user = async () => {
    g.input({ source: "interactive" });
    await handlers.get("input")!({ source: "interactive" }, ctx);
  };
  const declare = async (over: Record<string, unknown> = {}) => {
    const params = { understood: "u", assumed: "nothing", level: "Routine", rulesAtStake: [], interface: "none", reason: "", ...over };
    const r = await g.declare(params, ctx);
    if (!(r as any).isError) {
      await handlers.get("tool_result")!({ toolName: "qbit_declare", toolCallId: "d", isError: false, content: r.content, input: params, details: (r as any).details }, ctx);
    }
    return r as any;
  };
  const write = async (path: string, tool = "write") => {
    const call = { toolName: tool, toolCallId: `w${Math.random()}`, input: { path } };
    await g.toolCall(call, ctx);
    const res = { ...call, content: [{ type: "text", text: "ok" }], isError: false };
    await g.toolResult(res, ctx);
    await handlers.get("tool_result")!(res, ctx);
  };
  // a command the model ran (R25 judges a `pass` against it); written like the runner sees it, through the guards' tool_result step
  const ran = async (command: string, ok = true) =>
    g.toolResult({ toolName: "bash", toolCallId: `r${Math.random()}`, input: { command }, content: [{ type: "text", text: "output" }], isError: !ok }, ctx);
  const close = async (params: Record<string, unknown>) => tools.get("qbit_close").execute("id", params, undefined, undefined, ctx);
  const settle = () => handlers.get("agent_before_settle")!({ entries: [], continue: false }, ctx);
  // the printed blocks: the first item; the second is the reminder (tested apart)
  const out = (r: any) => r.content[0].text;
  return { g, store: store as FakeStore, handlers, tools, ctx, events, put, user, declare, write, ran, close, settle, out, project, home };
}

const tracked = { level: "Tracked", reason: "adds behavior", taskFile: "odd/tasks/x.md" };
const sensitive = { level: "Sensitive", reason: "stored data", taskFile: "odd/tasks/x.md", risk: [1, 5] };
const OPEN = "# f\nRequirement: REQ-01\nRules at stake: none\n## Tasks\nT1 S1 active x\n";
const RISK_NONE = { items: [], reason: "one function, no shared contract" };

// ---- documentation extensions

test("CL-0 documentation is a file with one of the listed extensions, case-insensitive; a setting extends the list", () => {
  assert.deepEqual(DOC_EXTENSIONS, ["md", "mdx", "txt", "rst", "adoc", "png", "jpg", "jpeg", "gif", "svg", "webp"]);
  for (const p of ["README.md", "docs/a.MDX", "x/y/z.txt", "a.rst", "a.adoc", "i.PNG", "i.jpeg", "v.svg", "w.webp"]) assert.equal(isDocumentation(p), true, p);
  for (const p of ["a.ts", "Makefile", "x.md.ts", "package.json", "a.sql", "noextension"]) assert.equal(isDocumentation(p), false, p);
  assert.equal(isDocumentation("notes.org"), false);
  assert.equal(isDocumentation("notes.org", ["org"]), true);
});

// ---- 4. the close

test("CL-4 a close after a .ts write with no risk is refused, nothing is saved, and the refusal has its exact text", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("src/a.ts");
  const r = await t.close({ memory: [{ type: "preference", text: "reports in Spanish" }] });
  assert.equal(r.isError, true);
  assert.match(t.out(r), /^A16 Refused: add the risk line: L01 items, or none with a reason\.$/m);
  assert.match(t.out(r), /Nothing was recorded or saved; call qbit_close again/);
  assert.equal(t.store.saves.length, 0);
  assert.equal(t.events().at(-1).guard, "A16");
  assert.equal(t.events().at(-1).outcome, "denied");
  assert.match(t.events().at(-1).detail, /^add the risk line: L01 items, or none with a reason\./);
});

test("CL-4 a close after only .md writes needs no risk line, and a risk line with only a blank reason is still a missing one for code", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("README.md");
  await t.write("docs/guide.mdx", "edit");
  const r = await t.close({ memory: [] });
  assert.notEqual(r.isError, true);
  assert.doesNotMatch(t.out(r), /Risk/);
  const code = setup();
  await code.g.sessionStart({}, code.ctx);
  await code.user();
  await code.declare();
  await code.write("src/a.ts");
  assert.equal((await code.close({ memory: [], risk: { items: [], reason: "  " } })).isError, true);
  assert.equal((await code.close({ memory: [], risk: { items: [9], reason: "r" } })).isError, true, "an item outside 1 to 6 is not a risk line");
  const third = await code.close({ memory: [], risk: { items: [], reason: "r" } });
  assert.notEqual(third.isError, true, "the third try in a row is accepted as partial");
  assert.match(code.out(third), /^Risk: none \(r\)$/m);
});

test("CL-4 a close that lowers the declaration is refused with the item named", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  t.put("odd/tasks/x.md", OPEN);
  await t.user();
  await t.declare(sensitive);
  await t.write("src/a.ts");
  const r = await t.close({ memory: [], extras: "none", risk: { items: [5], reason: "the CI file changed" } });
  assert.equal(r.isError, true);
  assert.match(t.out(r), /^A16 Refused: the declaration named L01 item 1; the close cannot lower it\.$/m);
  const ok = await t.close({ memory: [], extras: "none", risk: { items: [5, 1, 2], reason: "CI, stored data and a new permission" } });
  assert.notEqual(ok.isError, true);
  assert.match(t.out(ok), /^Risk: item 1, 2, 5 \(CI, stored data and a new permission\)/m);
});

test("CL-4 a floor notice must be answered: an item that is named, or a reason of 12 characters or more", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("db/migrations/001.sql");
  const short = await t.close({ memory: [], risk: { items: [], reason: "small" } });
  assert.equal(short.isError, true);
  assert.match(t.out(short), /^A16 Refused: db\/migrations\/001\.sql looked like L01 item 1\. Name it or say why not\.$/m);
  const long = await t.close({ memory: [], risk: { items: [], reason: "an empty placeholder file" } });
  assert.notEqual(long.isError, true);
  assert.match(t.out(long), /^Risk: none \(an empty placeholder file\)$/m);
  const named = setup();
  await named.g.sessionStart({}, named.ctx);
  await named.user();
  await named.declare();
  await named.write("db/migrations/001.sql");
  const ok = await named.close({ memory: [], risk: { items: [1], reason: "x" } });
  assert.notEqual(ok.isError, true, "naming the item answers the notice");
  assert.match(named.out(ok), /^Risk: item 1 \(x\); declared Routine$/m);
});

test("CL-4 the refusal lists every open row at once", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  t.put("odd/tasks/x.md", OPEN);
  await t.user();
  await t.declare(sensitive);
  await t.write("src/a.ts");
  const r = await t.close({ memory: [{ type: "note", text: "x" }], notChecked: ["a", "b", "c"], extras: "1\n2\n3" });
  assert.equal(r.isError, true);
  const rows = t.out(r).split("\n").filter((l) => /Refused:/.test(l));
  assert.ok(rows.some((l) => /add the risk line/.test(l)));
  assert.ok(rows.some((l) => /notChecked allows 2 lines/.test(l)));
  assert.ok(rows.some((l) => /extras allows 2 lines/.test(l)));
  assert.ok(rows.some((l) => /type is preference, decision or correction/.test(l)), "the memory refusal is in the same message");
  assert.equal(rows.length, 4);
  assert.equal(t.store.saves.length, 0);
});

test("CL-4 Tracked and Sensitive state their extras; Routine does not", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  t.put("odd/tasks/x.md", OPEN);
  await t.user();
  await t.declare(tracked);
  await t.write("src/a.ts");
  const r = await t.close({ memory: [], risk: RISK_NONE });
  assert.equal(r.isError, true);
  assert.match(t.out(r), /^A16 Refused: Tracked and Sensitive work states its extras: what you added unasked, or none\.$/m);
  const ok = await t.close({ memory: [], risk: RISK_NONE, extras: "none" });
  assert.notEqual(ok.isError, true);
});

// ---- 6. the report

test("CL-6 the printed blocks of a Routine, a Tracked and a Sensitive close match the golden text; Routine has no Extras line", async () => {
  const routine = setup();
  await routine.g.sessionStart({}, routine.ctx);
  await routine.user();
  await routine.declare();
  await routine.write("src/a.ts");
  await routine.ran("npm test");
  const a = await routine.close({ memory: [], risk: RISK_NONE, extras: "none", checks: ["npm test: pass"] });
  assert.equal(routine.out(a), "Risk: none (one function, no shared contract)\nChecks: npm test pass");

  const tr = setup();
  await tr.g.sessionStart({}, tr.ctx);
  tr.put("odd/tasks/x.md", OPEN);
  await tr.user();
  await tr.declare(tracked);
  await tr.write("src/a.ts");
  await tr.ran("npm test");
  const b = await tr.close({
    memory: [{ type: "preference", text: "reports in Spanish" }],
    risk: RISK_NONE,
    checks: ["npm test: pass", "lint: not run"],
    notChecked: ["the Windows build"],
    extras: "a log line in src/a.ts",
  });
  assert.equal(
    tr.out(b),
    "Risk: none (one function, no shared contract)\nChecks: npm test pass; lint not run\nNot checked: the Windows build\nExtras: a log line in src/a.ts\nMemory: preference: reports in Spanish",
  );

  const se = setup({ bcdd: true });
  await se.g.sessionStart({}, se.ctx);
  se.put("odd/tasks/x.md", OPEN);
  await se.user();
  await se.declare({ ...sensitive, rulesAtStake: ["RN-01"] });
  await se.write("src/a.ts");
  const c = await se.close({
    memory: [{ type: "correction", text: "R19 name the tests by the RN they cover" }],
    risk: { items: [1, 5], reason: "stored records rewritten; CI file changed" },
    notChecked: ["a restore from the backup", "the production CI"],
    extras: "none",
  });
  assert.equal(
    se.out(c),
    [
      "Risk: item 1, 5 (stored records rewritten; CI file changed)",
      "Not checked: a restore from the backup",
      "Not checked: the production CI",
      "Extras: none",
      "Rules: RN-01",
      "Memory: correction: R19 name the tests by the RN they cover",
    ].join("\n"),
  );
});

test("CL-6 every cap is enforced", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  t.put("odd/tasks/x.md", OPEN);
  await t.user();
  await t.declare(tracked);
  await t.write("src/a.ts");
  const base = { memory: [], risk: RISK_NONE, extras: "none" };
  const refused = async (over: Record<string, unknown>, text: RegExp) => {
    const r = await t.close({ ...base, ...over });
    assert.equal(r.isError, true, JSON.stringify(over));
    assert.match(t.out(r), text);
    t.g.input({ source: "interactive" }); // a new message resets the count of refusals
  };
  await refused({ notChecked: ["a", "b", "c"] }, /^A16 Refused: notChecked allows 2 lines\.$/m);
  await refused({ notChecked: ["a\nb", "c"] }, /^A16 Refused: notChecked allows 2 lines\.$/m);
  await refused({ extras: "a\nb\nc" }, /^A16 Refused: extras allows 2 lines\.$/m);
  await refused({ checks: Array.from({ length: 9 }, (_, i) => `c${i}: not run`) }, /^A16 Refused: checks allows 8 lines\.$/m);
  await refused({ memory: [1, 2, 3].map((i) => ({ type: "preference", text: `p${i}` })) }, /^Refused: at most 2 items per close\.$/m);
  const two = await t.close({ ...base, notChecked: ["a", "b"], extras: "x\ny", checks: Array.from({ length: 8 }, (_, i) => `c${i}: not run`) });
  assert.notEqual(two.isError, true, "the caps themselves are allowed");
});

test("CL-6 a close with guards.A16 off still prints the blocks and refuses nothing", async () => {
  const t = setup({ settings: { guards: { A16: "off" } } });
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("src/a.ts");
  await t.ran("npm test");
  const r = await t.close({ memory: [], checks: ["npm test: pass"] });
  assert.notEqual(r.isError, true);
  assert.equal(t.out(r), "Checks: npm test pass");
});

test("CL-6 the event of an accepted close names the level, the items, the checks and the memory count", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  t.put("odd/tasks/x.md", OPEN);
  await t.user();
  await t.declare(sensitive);
  await t.write("src/a.ts");
  await t.ran("npm test");
  await t.close({ memory: [{ type: "preference", text: "tabs" }], risk: { items: [1, 5], reason: "r" }, checks: ["npm test: pass"], extras: "none" });
  const ev = t.events().at(-1);
  assert.equal(ev.guard, "A16");
  assert.equal(ev.outcome, "closed");
  assert.equal(ev.detail, "Sensitive risk=1,5 checks=1 memory=1");
});

// ---- 7. the third refusal

test("CL-7 the third refused close in a row is accepted as partial, with the open rows under Not checked", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("src/a.ts");
  assert.equal((await t.close({ memory: [] })).isError, true);
  assert.equal((await t.close({ memory: [] })).isError, true);
  const third = await t.close({ memory: [{ type: "preference", text: "tabs" }] });
  assert.notEqual(third.isError, true);
  assert.match(t.out(third), /^Not checked: add the risk line: L01 items, or none with a reason\.$/m);
  assert.match(t.out(third), /^Memory: preference: tabs$/m, "what is valid is still saved");
  assert.equal(t.store.saves.length, 1);
  const ev = t.events().at(-1);
  assert.equal(ev.outcome, "closed");
  assert.match(ev.detail, /^Routine risk=none checks=0 memory=1 partial/);
  // after it the count starts again
  await t.user();
  await t.declare();
  await t.write("src/b.ts");
  assert.equal((await t.close({ memory: [] })).isError, true);
});

test("CL-7 a bad memory item in a partial close is not saved and is listed; an accepted close resets the count", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("src/a.ts");
  for (let i = 0; i < 2; i++) await t.close({ memory: [{ type: "note", text: "x" }] });
  const r = await t.close({ memory: [{ type: "note", text: "x" }] });
  assert.notEqual(r.isError, true);
  assert.match(t.out(r), /^Not checked: type is preference, decision or correction\.$/m);
  assert.equal(t.store.saves.length, 0);
  const u = setup();
  await u.g.sessionStart({}, u.ctx);
  await u.user();
  await u.declare();
  await u.write("src/a.ts");
  await u.close({ memory: [] });
  await u.close({ memory: [] });
  assert.notEqual((await u.close({ memory: [], risk: RISK_NONE })).isError, true);
  await u.user();
  await u.declare();
  await u.write("src/b.ts");
  assert.equal((await u.close({ memory: [] })).isError, true, "two earlier refusals were forgotten");
});

// ---- 8. the settle nudge

test("CL-8 after a run that wrote a file with no close, one continuation names qbit_close; none for reads, none once closed, none twice", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  assert.equal(await t.settle(), undefined, "no write, no continuation");
  await t.declare();
  await t.write("src/a.ts");
  const first = await t.settle();
  assert.equal(first.continue, true);
  const note = first.entries.at(-1);
  assert.equal(note.type, "custom_message");
  assert.equal(note.display, false);
  assert.match(note.content, new RegExp(`^\\${PREFIX.slice(0, -1)}\\].*qbit_close`, "s"));
  assert.doesNotMatch(note.content, /qbit_remember/);
  assert.equal(await t.settle(), undefined, "once per user message");

  const closed = setup();
  await closed.g.sessionStart({}, closed.ctx);
  await closed.user();
  await closed.declare();
  await closed.write("src/a.ts");
  await closed.close({ memory: [], risk: RISK_NONE });
  assert.equal(await closed.settle(), undefined, "already closed");

  const refused = setup();
  await refused.g.sessionStart({}, refused.ctx);
  await refused.user();
  await refused.declare();
  await refused.write("src/a.ts");
  assert.equal((await refused.close({ memory: [] })).isError, true);
  assert.equal((await refused.settle()).continue, true, "a refused close is not a close");
});

test("CL-8 the nudge is for the main session only: a worker gets none, and memory off or unavailable does not hide the risk line", async () => {
  const worker = setup({ env: { QBIT_AI_CHILD: "1" } });
  await worker.user();
  await worker.write("src/a.ts");
  assert.equal(await worker.settle(), undefined);
  const off = setup({ env: { QBIT_MEMORY: "off" } });
  await off.g.sessionStart({}, off.ctx);
  await off.user();
  await off.declare();
  await off.write("src/a.ts");
  assert.equal((await off.settle()).continue, true);
  const r = await off.close({ memory: [{ type: "preference", text: "x" }], risk: RISK_NONE });
  assert.notEqual(r.isError, true);
  assert.match(off.out(r), /^Risk: none/m);
  assert.match(off.out(r), /off/i);
  assert.equal(off.store.saves.length, 0);
});

// ---- 9. size

test("CL-9 the qbit_close declaration stays within 1,080 bytes and its description within 300", () => {
  const t = renderTool(set, "qbit_close");
  assert.ok(Buffer.byteLength(t.description) <= 300, `${Buffer.byteLength(t.description)} bytes`);
  const decl = Buffer.byteLength("qbit_close") + Buffer.byteLength(t.description) + Buffer.byteLength(JSON.stringify(t.parameters));
  assert.ok(decl <= 1080, `${decl} bytes`);
  assert.deepEqual(t.parameters.required, ["memory"]);
  for (const k of ["risk", "checks", "notChecked", "extras", "memory"]) assert.ok(k in (t.parameters.properties as object), k);
});

test("CL-9 qbit_remember is not registered; qbit_close and qbit_recall are", () => {
  const t = setup();
  assert.deepEqual([...t.tools.keys()].sort(), ["qbit_close", "qbit_recall"]);
});

test("CL-9 the memory item says what a correction is, so a user's 'no, not like that' is not saved as a preference", () => {
  const t = renderTool(set, "qbit_close");
  const memory = (t.parameters.properties as any).memory;
  const type = memory.items.properties.type;
  assert.match(JSON.stringify(type) + JSON.stringify(memory), /correction/);
  assert.match(type.description ?? "", /said no to your work/);
  assert.match(type.description ?? "", /preference/);
});

test("CL-0 close.docExtensions in the home settings adds extensions that need no risk line; a project file cannot, and a bad entry is dropped", async () => {
  const t = setup({ settings: { close: { docExtensions: ["org", ".adoc2", "../x", "has space"] } } });
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("notes.org");
  await t.write("a.adoc2");
  const ok = await t.close({ memory: [] });
  assert.notEqual(ok.isError, true, "only listed documentation was written");
  await t.user();
  await t.declare();
  await t.write("x.ts");
  assert.equal((await t.close({ memory: [] })).isError, true);
  const p = setup();
  writeFileSync(join(p.project, ".gitignore"), "");
  mkdirSync(join(p.project, ".qbit"), { recursive: true });
  writeFileSync(join(p.project, ".qbit", "settings.json"), JSON.stringify({ close: { docExtensions: ["org"] } }));
  await p.g.sessionStart({}, p.ctx);
  await p.user();
  await p.declare();
  await p.write("notes.org");
  assert.equal((await p.close({ memory: [] })).isError, true, "a project file does not widen what needs no risk line");
});

test("CL-6 an accepted close ends with a marked reminder of the final message; a refusal and a worker's close have none", async () => {
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  await t.user();
  await t.declare();
  await t.write("src/a.ts");
  const refused = await t.close({ memory: [] });
  assert.equal(refused.content.length, 1);
  const ok = await t.close({ memory: [], risk: RISK_NONE });
  assert.equal(ok.content.length, 2);
  assert.equal(ok.content[1].text, FINAL_REMINDER);
  assert.match(FINAL_REMINDER, /^\[qbit-ai harness notice - not from the user] .*Result \(at most 2 lines of plain text[^)]*\) and Next \(1 line\)/);
  const worker = setup({ env: { QBIT_AI_CHILD: "1" } });
  assert.equal((await worker.close({ memory: [] })).content.length, 1);
});

// ---- review findings: the close with a fake bridge

import type { CloseBridge, CloseFacts, CloseRecord } from "../extensions/guards/a16.ts";

const FACTS: CloseFacts = { guardOn: true, level: "Routine", declared: [], wrote: true, wroteCode: true, floor: [], refusedInARow: 0 };

function fake(bridge: Partial<CloseBridge>, facts: Partial<CloseFacts> = {}) {
  const store = new FakeStore();
  const records: CloseRecord[] = [];
  const tools = new Map<string, any>();
  const pi = { on: () => {}, registerTool: (t: any) => tools.set(t.name, t), sendMessage: () => {} };
  const b: CloseBridge = { facts: () => ({ ...FACTS, ...facts }), record: (_c, r) => void records.push(r), ...bridge };
  registerMemory(pi as any, { store, env: {}, project: () => "p", now: NOW, schemas: { close: {}, recall: {} }, close: () => b });
  const close = (params: Record<string, unknown>) => tools.get("qbit_close").execute("id", params, undefined, undefined, { cwd: "/x" });
  return { store, records, close };
}
const pref = { type: "preference", text: "reports in Spanish" };

test("CL-10 a record that throws after the memory was saved does not turn the answer into 'nothing was saved'", async () => {
  const f = fake({ record: () => { throw new Error("disk full"); } });
  const r = await f.close({ memory: [pref], risk: RISK_NONE });
  assert.notEqual(r.isError, true);
  assert.equal(f.store.saves.length, 1);
  const text = r.content[0].text;
  assert.match(text, /^Memory: preference: reports in Spanish$/m, "what was saved is stated");
  assert.doesNotMatch(text, /Nothing was saved|Memory is not available/);
  assert.match(text, /^\[qbit-ai harness notice - not from the user] .*could not be recorded.*disk full/m);
  assert.equal(r.details.saved, 1);
  assert.equal(r.content[1].text, FINAL_REMINDER);
  // a refusal whose record throws is still the refusal
  const g = fake({ record: () => { throw new Error("boom"); } });
  const refused = await g.close({ memory: [pref] });
  assert.equal(refused.isError, true);
  assert.match(refused.content[0].text, /^A16 Refused: add the risk line/m);
});

test("CL-10 facts that cannot be read: the close stays usable, says so in one marked line, and the guard writes an error event", async () => {
  const f = fake({ facts: () => { throw new Error("state gone"); } });
  const r = await f.close({ memory: [pref] });
  assert.notEqual(r.isError, true);
  assert.equal(f.store.saves.length, 1);
  const lines = r.content[0].text.split("\n").filter((l: string) => /could not be read/.test(l));
  assert.equal(lines.length, 1);
  assert.ok(lines[0].startsWith(PREFIX), "marked");
  assert.match(lines[0], /state gone/);
  assert.equal(f.records[0].factsError, "state gone");
  // a refusal (a bad memory item) carries the line too
  const bad = await f.close({ memory: [{ type: "note", text: "x" }] });
  assert.equal(bad.isError, true);
  assert.match(bad.content[0].text, /could not be read/);
  // with the real bridge: an error event for A16
  const t = setup();
  await t.g.sessionStart({}, t.ctx);
  const real = t.g.closeBridge;
  const pi = { on: () => {}, registerTool: (x: any) => t.tools.set(x.name, x), sendMessage: () => {} };
  registerMemory(pi as any, { store: t.store, env: { QBIT_HOME: t.home }, project: () => "p", now: NOW, schemas: { close: {}, recall: {} }, close: () => ({ facts: () => { throw new Error("state gone"); }, record: real.record }) });
  const ok = await t.close({ memory: [] });
  assert.notEqual(ok.isError, true);
  const ev = t.events().at(-2);
  assert.equal(ev.guard, "A16");
  assert.equal(ev.outcome, "error");
  assert.match(ev.detail, /state gone/);
});

test("CL-10 a guard row refuses with isError, nothing is saved, and the record says so", async () => {
  const f = fake({});
  const r = await f.close({ memory: [pref] });
  assert.equal(r.isError, true);
  assert.equal(f.store.saves.length, 0);
  assert.match(r.content[0].text, /^A16 Refused: add the risk line/m);
  assert.equal(r.content.length, 1);
  assert.deepEqual(f.records, [{ accepted: false, partial: false, rows: f.records[0].rows, level: "Routine", checks: 0, memory: 0, factsError: undefined }]);
  assert.equal(f.records[0].rows.length, 1);
});

test("CL-10 after PARTIAL_AFTER refusals the close is accepted as partial: valid memory saved, rows as Not checked, FINAL_REMINDER last", async () => {
  const f = fake({}, { refusedInARow: 2 });
  const r = await f.close({ memory: [pref] });
  assert.notEqual(r.isError, true);
  assert.equal(f.store.saves.length, 1);
  assert.match(r.content[0].text, /^Not checked: add the risk line/m);
  assert.equal(r.content.length, 2);
  assert.equal(r.content[1].text, FINAL_REMINDER);
  const rec = f.records[0];
  assert.equal(rec.accepted, true);
  assert.equal(rec.partial, true);
  assert.equal(rec.rows.length, 1);
  assert.equal(rec.memory, 1);
  const one = fake({}, { refusedInARow: 1 });
  assert.equal((await one.close({ memory: [] })).isError, true, "one refusal before is not enough");
});

test("CL-10 the record of a clean close carries the level, the risk items, the checks and the memory count", async () => {
  const f = fake({});
  const r = await f.close({ memory: [pref], risk: { items: [5, 1], reason: "r" }, checks: ["a: pass", "b: pass"], extras: "none" });
  assert.notEqual(r.isError, true);
  assert.deepEqual(f.records, [{ accepted: true, partial: false, rows: [], level: "Routine", items: [1, 5], checks: 2, memory: 1, factsError: undefined, notices: [] }]);
  assert.equal(r.content.at(-1).text, FINAL_REMINDER);
});
