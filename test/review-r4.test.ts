// R4: /qbit-review, the proposal file and the A14 exemption
// (docs/build/review/01-review.md sections 6 and 8, tests 14-18).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REVIEW_RULES, registerReview, runReview } from "../extensions/review/command.ts";
import { createGuards } from "../extensions/guards/runner.ts";
import { A14 } from "../extensions/guards/a14.ts";

const NOW = new Date("2026-12-28T15:00:00.000Z");
const rec = (over: Record<string, unknown>) =>
  JSON.stringify({ v: 1, ts: "2026-12-01T10:00:00.000Z", guard: "A14", outcome: "denied", tool: "write", project: "D:/p", session: "s1", child: false, detail: "no declaration", ...over });

function home(lines: string[], proposals: string[] = []) {
  const h = mkdtempSync(join(tmpdir(), "qbit-r4-"));
  mkdirSync(join(h, "events"), { recursive: true });
  writeFileSync(join(h, "events", "2026-12.jsonl"), lines.join("\n") + (lines.length ? "\n" : ""));
  if (proposals.length) {
    mkdirSync(join(h, "proposals"), { recursive: true });
    for (const p of proposals) writeFileSync(join(h, "proposals", p), "# old\n");
  }
  return h;
}

const matching = () => [
  rec({}),
  rec({ ts: "2026-12-02T10:00:00.000Z" }),
  rec({ ts: "2026-12-03T10:00:00.000Z", session: "s2" }),
  rec({ ts: "2026-12-04T10:00:00.000Z", guard: "A15", outcome: "error", detail: "boom" }),
  rec({ ts: "2026-12-05T10:00:00.000Z", trial: true }),
];

test("R4-14 with matching events the file has one section per pattern, pending, with TO WRITE", () => {
  const h = home(matching());
  const r = runReview(h, NOW);
  assert.equal(r.path, join(h, "proposals", "2026-12-28.md"));
  assert.equal(r.proposals, 2);
  const text = readFileSync(r.path, "utf8");
  assert.match(text, /^# Review 2026-12-28\n/);
  assert.match(text, /Events read: all to 2026-12-28T15:00:00.000Z, 4 records \(1 trial records skipped, 0 unreadable lines\)\./);
  const sections = text.split("\n## P").slice(1);
  assert.equal(sections.length, 2);
  assert.match(sections[0], /^1\. Error: A15 boom\n/);
  assert.match(sections[1], /^2\. Repeated denial: A14 no declaration\n/);
  for (const s of sections) {
    assert.match(s, /\nStatus: pending\n/);
    assert.match(s, /\nChange: TO WRITE\n/);
    assert.match(s, /\nConfirm with: TO WRITE\n/);
    assert.match(s, /\nApplies to: qbit-ai package\n/);
    assert.doesNotMatch(s, /"session"/);
  }
  assert.match(sections[1], /\nRule: A14\n/);
  assert.match(sections[1], /\nEvidence: 3 records in 2 sessions, 1 projects, 2026-12-01T10:00:00.000Z to 2026-12-03T10:00:00.000Z\. Examples:\n/);
});

test("R4-15 with no pattern the file says No proposals. and no message is made", () => {
  const h = home([rec({})]);
  const r = runReview(h, NOW);
  assert.equal(r.proposals, 0);
  assert.equal(r.message, undefined);
  assert.match(readFileSync(r.path, "utf8"), /\nNo proposals\.\n/);
});

test("R4-16 a second run on the same day writes <today>-2.md", () => {
  const h = home(matching());
  const a = runReview(h, NOW);
  const b = runReview(h, NOW);
  assert.equal(a.path, join(h, "proposals", "2026-12-28.md"));
  assert.equal(b.path, join(h, "proposals", "2026-12-28-2.md"));
  assert.equal(readFileSync(a.path, "utf8").includes("# Review 2026-12-28"), true);
});

test("R4-17 the user message names the file and rules/review.md", () => {
  const h = home(matching());
  const r = runReview(h, NOW);
  assert.ok(r.message);
  assert.ok(r.message!.includes(r.path));
  assert.ok(r.message!.includes(REVIEW_RULES));
  assert.match(REVIEW_RULES.replace(/\\/g, "/"), /\/rules\/review\.md$/);
  assert.ok(existsSync(REVIEW_RULES));
});

test("R4-18 the next review reads only events after the newest proposal date", () => {
  const h = home(matching(), ["2026-12-03.md"]);
  const r = runReview(h, NOW);
  const text = readFileSync(r.path, "utf8");
  assert.match(text, /Events read: 2026-12-03T00:00:00.000Z to 2026-12-28T15:00:00.000Z, 2 records/);
  assert.equal(r.proposals, 1);
});

test("R4-19 rules/review.md is at most 2,000 bytes and states the limits", () => {
  const text = readFileSync(REVIEW_RULES, "utf8");
  assert.ok(Buffer.byteLength(text, "utf8") <= 2000, `${Buffer.byteLength(text, "utf8")} bytes`);
  for (const must of ["TO WRITE", "approved", "rejected", "Change: none, because", "trials/"]) assert.ok(text.includes(must), must);
});

// The A14 exemption (section 6): exactly <home>/proposals/*.md.
function guards() {
  const base = mkdtempSync(join(tmpdir(), "qbit-r4g-"));
  const h = join(base, "home");
  const project = join(base, "project");
  mkdirSync(project, { recursive: true });
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
  };
  const g = createGuards({ guards: [A14], env: { QBIT_HOME: h }, userHome: base, now: () => NOW, git: () => undefined });
  const edit = (path: string) => g.toolCall({ toolName: "edit", toolCallId: "c", input: { path } }, ctx as any);
  const call = (toolName: string, input: Record<string, unknown>) => g.toolCall({ toolName, toolCallId: "c", input }, ctx as any);
  return { h, project, edit, call };
}

test("R4-20b the exemption covers write and edit only: a subagent_run writer naming a proposal path is still denied", async () => {
  const { h, call } = guards();
  const p = join(h, "proposals", "a.md");
  assert.equal((await call("subagent_run", { agent: "worker", task: "x", path: p }))?.block, true);
  assert.equal((await call("subagent_run", { agent: "worker", task: "x", paths: [p] }))?.block, true);
  // A backslash separates path parts on Windows only; on POSIX it is a file name character.
  if (process.platform === "win32") assert.equal(await call("write", { path: p.replace(/\//g, "\\") }), undefined);
  assert.equal(await call("write", { paths: [p, join(h, "proposals", "b.md")] }), undefined);
  assert.equal((await call("write", { paths: [p, join(h, "x.md")] }))?.block, true);
  assert.equal((await call("write", { path: join(h, "proposals", ".md") }))?.block, true);
  assert.equal((await call("write", { path: join(h, "proposals", "x.md:evil.md") }))?.block, true);
});

test("R4-20 A14 lets the agent edit a proposal file without a declaration, and nothing else", async () => {
  const { h, project, edit } = guards();
  assert.equal(await edit(join(h, "proposals", "2026-12-28.md")), undefined);
  for (const p of [join(h, "proposals", "x.txt"), join(h, "proposals", "sub", "a.md"), join(h, "rules.md"), join(project, "a.md"), join(h, "proposals", "..", "x.md")]) {
    const r = await edit(p);
    assert.equal(r?.block, true, p);
  }
});

// Wiring with a fake Pi (qbit-guards.ts passes the real one).
function fakePi() {
  const commands = new Map<string, { description: string; handler: (args: string, ctx: any) => unknown }>();
  const sent: string[] = [];
  return {
    commands,
    sent,
    api: {
      registerCommand: (name: string, o: any) => commands.set(name, o),
      sendUserMessage: (m: string) => sent.push(m),
    },
  };
}

test("R4-21 /qbit-review writes the file, notifies its path and sends the message once", async () => {
  const h = home(matching());
  const pi = fakePi();
  const review = registerReview(pi.api, { home: () => h, now: () => NOW, isChild: () => false });
  const cmd = pi.commands.get("qbit-review");
  assert.ok(cmd);
  const notes: string[] = [];
  await cmd!.handler("", { hasUI: true, ui: { notify: (m: string) => notes.push(m) } });
  assert.deepEqual(notes, [`qbit review: ${join(h, "proposals", "2026-12-28.md")} (2 proposals)`]);
  assert.equal(pi.sent.length, 1);
  assert.ok(readdirSync(join(h, "proposals")).includes("2026-12-28.md"));

  // session start: due notice only with a UI and not in a worker
  const shown: string[] = [];
  const old = home([rec({ ts: "2026-11-01T10:00:00.000Z" })]);
  const r2 = registerReview(fakePi().api, { home: () => old, now: () => NOW, isChild: () => false });
  r2.sessionStart({ hasUI: true, ui: { notify: (m: string) => shown.push(m) } });
  assert.deepEqual(shown, ["qbit: review due (57 days, 1 events). Run /qbit-review."]);
  const r3 = registerReview(fakePi().api, { home: () => old, now: () => NOW, isChild: () => true });
  r3.sessionStart({ hasUI: true, ui: { notify: (m: string) => shown.push(m) } });
  review.sessionStart({ hasUI: false, ui: { notify: (m: string) => shown.push(m) } });
  assert.equal(shown.length, 1);
});

test("R4-21b with no pattern the command notifies the file and sends no message", async () => {
  const h = home([rec({})]);
  const pi = fakePi();
  registerReview(pi.api, { home: () => h, now: () => NOW, isChild: () => false });
  const notes: string[] = [];
  await pi.commands.get("qbit-review")!.handler("", { hasUI: true, ui: { notify: (m: string) => notes.push(m) } });
  assert.deepEqual(notes, [`qbit review: ${join(h, "proposals", "2026-12-28.md")} (0 proposals)`]);
  assert.deepEqual(pi.sent, []);
});

test("R4-22 a failing review run notifies the error and sends nothing", async () => {
  const base = mkdtempSync(join(tmpdir(), "qbit-r4f-"));
  writeFileSync(join(base, "proposals"), "a file, not a folder");
  const pi = fakePi();
  registerReview(pi.api, { home: () => base, now: () => NOW, isChild: () => false });
  const notes: string[] = [];
  await pi.commands.get("qbit-review")!.handler("", { hasUI: true, ui: { notify: (m: string) => notes.push(m) } });
  assert.equal(notes.length, 1);
  assert.match(notes[0], /^qbit review failed: /);
  assert.deepEqual(pi.sent, []);
});
