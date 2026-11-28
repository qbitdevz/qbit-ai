// Memory (docs/build/memory/01-memory.md): redaction, keys and content, queries, the Engram store.
// The Engram binary is never run: the transport is injected (the one test of the default runner
// uses a binary name that does not exist).
import { test } from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { redact } from "../extensions/memory/redact.ts";
import {
  buildContent,
  buildKey,
  parseContent,
  queryTerms,
  resolveProject,
  slugOf,
} from "../extensions/memory/format.ts";
import { createEngramStore, defaultRun, parseSearch, type Run } from "../extensions/memory/engram.ts";
import { MemoryUnavailable } from "../extensions/memory/types.ts";

// 1
test("M1 redact removes secrets and leaves prose alone", () => {
  const secrets = [
    "-----BEGIN RSA PRIVATE" + " KEY-----\nMIIabc\n-----END RSA PRIVATE KEY-----",
    "key " + "s" + "k-" + "abcdefghijklmnopqrstuvwx1234",
    "token " + "gh" + "p_" + "abcdefghijklmnopqrstuvwxyz0123456789",
    "export password=hunter2hunter2",
    "Authorization: Bearer abc.def.ghi-123",
    "postgres://admin:s3cretpass" + "@db.local/app",
    "hash 0123456789abcdef0123456789abcdef01234567",
    "see C:/Users/x/.env for it",
    "AK" + "IA" + "IOSFODNN7EXAMPLE",
  ];
  for (const s of secrets) {
    const r = redact(s);
    assert.equal(r.redacted, true, s);
    assert.doesNotMatch(r.text, /hunter2|s3cretpass|sk-abcdef|ghp_abc|MIIabc|0123456789abcdef0123|AKIAIOSF|\.env|abc\.def\.ghi/, s);
  }
  const prose = "Use tabs, not spaces; keep the report in Spanish. See odd/tasks/login-flow.md and RN-05.";
  assert.deepEqual(redact(prose), { text: prose, redacted: false });
});

// 2
test("M2 keys: correction by rule ID, decision slug, topic, conflict", () => {
  assert.deepEqual(buildKey({ type: "correction", text: "R19 skipped the failing test" }), { key: "qbit/learn/R19" });
  assert.deepEqual(buildKey({ type: "correction", text: "P1 was ignored" }), { key: "qbit/learn/P1" });
  const bad = buildKey({ type: "correction", text: "you skipped the test" });
  assert.ok("refusal" in bad && /rule ID/.test(bad.refusal));
  assert.deepEqual(buildKey({ type: "decision", text: "Use SQLite for the orders store because it is simple" }), {
    key: "qbit/decision/use-sqlite-for-the-orders-store",
  });
  assert.deepEqual(buildKey({ type: "decision", text: "anything", topic: "Orders Store!" }), { key: "qbit/decision/orders-store" });
  assert.deepEqual(buildKey({ type: "preference", text: "Reports in Spanish" }), { key: "qbit/pref/reports-in-spanish" });
  assert.deepEqual(buildKey({ type: "decision", text: "conflict R26 R02: ask only for real decisions" }), {
    key: "qbit/conflict/R02-R26",
  });
  assert.ok(slugOf("x".repeat(100) + " b c").length <= 48);
  assert.equal(slugOf("  ¡¡ ---  "), "note");
});

// 3
test("M3 content: Key first, Seen for corrections only, RN and Task only when declared, lines short", () => {
  const a = buildContent({ key: "qbit/learn/R19", text: "R19 skipped the test", seen: { count: 2, items: ["2026-11-20 shop", "2026-11-28 qbit-ai"] }, rules: ["RN-05"], taskFile: "odd/tasks/x.md" });
  assert.deepEqual(a.split("\n"), [
    "Key: qbit/learn/R19",
    "Seen: 2 | 2026-11-20 shop; 2026-11-28 qbit-ai",
    "RN: RN-05",
    "Task: odd/tasks/x.md",
    "Text: R19 skipped the test",
  ]);
  const b = buildContent({ key: "qbit/pref/x", text: "t" });
  assert.deepEqual(b.split("\n"), ["Key: qbit/pref/x", "Text: t"]);
  const long = buildContent({ key: "qbit/pref/x", text: "y".repeat(900) });
  for (const line of long.split("\n")) assert.ok(line.length <= 300, `${line.length}`);
  const parsed = parseContent(a);
  assert.equal(parsed.key, "qbit/learn/R19");
  assert.equal(parsed.seen?.count, 2);
  assert.deepEqual(parsed.seen?.items, ["2026-11-20 shop", "2026-11-28 qbit-ai"]);
  assert.equal(parsed.text, "R19 skipped the test");
  const many = buildContent({ key: "k", text: "t", seen: { count: 6, items: ["a", "b", "c", "d", "e"] } });
  assert.match(many, /^Seen: 6 \| c; d; e$/m);
});

// 4
test("M4 project name is the folder of the git top level, else of the working folder", () => {
  assert.equal(resolveProject("D:/Proyectos/Mi App", () => undefined), "mi-app");
  assert.equal(resolveProject("D:/Proyectos/Mi App/src/x", () => "D:/Proyectos/Mi App"), "mi-app");
  assert.equal(resolveProject("C:\\work\\Shop_API.v2", () => undefined), "shop_api.v2");
  assert.equal(resolveProject("/", () => undefined), "qbit-ai");
});

// 5
test("M5 query terms: RN IDs, task file words, understood words, filtered and capped", () => {
  const terms = queryTerms({
    rules: ["RN-05", "RN-06"],
    taskFile: "odd/tasks/login-flow.md",
    understood: "Add the lockout after five failed logins to the login form, and show a message",
  });
  assert.ok(terms.includes("RN-05") && terms.includes("RN-06"));
  assert.ok(terms.includes("login") && terms.includes("flow"));
  assert.ok(terms.includes("lockout") && terms.includes("failed"));
  assert.ok(!terms.includes("the") && !terms.includes("and") && !terms.includes("add"));
  assert.ok(terms.length <= 12);
  assert.equal(new Set(terms).size, terms.length);
  const weird = queryTerms({ rules: [], understood: "--force 'quoted' \"double\" a*b weird;word -dash" });
  for (const t of weird) assert.match(t, /^[A-Za-z0-9_][A-Za-z0-9_-]*$/);
  assert.deepEqual(queryTerms({ rules: [], understood: "to be or" }), []);
  assert.equal(queryTerms({ rules: [], understood: Array.from({ length: 40 }, (_, i) => `word${i}x`).join(" ") }).length, 12);
});

// 6
const SEARCH_OUT = `Found 2 memories:

[1] #2 (decision) — decision: use sqlite
    Key: qbit/decision/use-sqlite
RN: RN-05
Text: What: use sqlite
Why: simple...
    2026-11-28 04:54:05 | project: qbit-ai-smoke | scope: personal

[2] #3 (correction) — correction: R19 skipped
    Key: qbit/learn/R19
Seen: 1 | 2026-11-28 qbit-ai
    2026-11-27 10:00:00 | project: shop | scope: personal

`;

test("M6 the Engram store builds the exact commands and parses the output", async () => {
  const calls: { bin: string; args: string[] }[] = [];
  const run: Run = async (bin, args) => {
    calls.push({ bin, args });
    return { code: 0, stdout: args[0] === "save" ? 'Memory saved: #1 "t" (decision)\n' : SEARCH_OUT, stderr: "" };
  };
  const store = createEngramStore({ run, bin: "engram" });
  await store.save({ type: "decision", key: "qbit/decision/x", title: "decision: x", content: "Key: qbit/decision/x\nText: x", project: "shop" });
  assert.deepEqual(calls[0], {
    bin: "engram",
    args: ["save", "decision: x", "Key: qbit/decision/x\nText: x", "--type", "decision", "--project", "shop", "--scope", "personal", "--topic", "qbit/decision/x"],
  });
  const found = await store.search({ text: "RN-05 login", type: "decision", limit: 3 });
  assert.deepEqual(calls[1].args, ["search", "RN-05 login", "--all", "--match", "any", "--scope", "personal", "--limit", "3", "--type", "decision"]);
  assert.equal(found.length, 2);
  assert.equal(found[0].type, "decision");
  assert.equal(found[0].project, "qbit-ai-smoke");
  assert.equal(found[0].date, "2026-11-28 04:54:05");
  assert.equal(found[0].key, "qbit/decision/use-sqlite");
  assert.equal(found[0].title, "decision: use sqlite");
  assert.match(found[0].content, /^Key: qbit\/decision\/use-sqlite\nRN: RN-05\nText: What: use sqlite\nWhy: simple\.\.\.$/);
  assert.equal(found[1].project, "shop");
  await store.search({ text: "x", limit: 5 });
  assert.ok(!calls[2].args.includes("--type"));
  assert.deepEqual(parseSearch('No memories found for: "zzz"\n'), []);
  assert.deepEqual(parseSearch("garbage\nmore garbage"), []);
  assert.deepEqual(parseSearch(""), []);
});

// 7
test("M7 the Engram store maps every failure to MemoryUnavailable", async () => {
  const save = { type: "preference", key: "k", title: "t", content: "c", project: "p" } as const;
  const cases: [Awaited<ReturnType<Run>>, RegExp][] = [
    [{ code: null, stdout: "", stderr: "", failure: "missing" }, /engram not found/],
    [{ code: null, stdout: "", stderr: "", failure: "timeout" }, /timed out/],
    [{ code: 1, stdout: "", stderr: "boom\nsecond", failure: undefined }, /exited 1: boom/],
  ];
  for (const [result, pattern] of cases) {
    const store = createEngramStore({ run: async () => result, bin: "engram" });
    await assert.rejects(store.save(save), (e: unknown) => e instanceof MemoryUnavailable && pattern.test(e.message));
    await assert.rejects(store.search({ text: "x", limit: 1 }), (e: unknown) => e instanceof MemoryUnavailable && pattern.test(e.message));
  }
  const thrower = createEngramStore({ run: async () => { throw new Error("spawn exploded"); }, bin: "engram" });
  await assert.rejects(thrower.save(save), MemoryUnavailable);
  // the real default runner, with a binary that does not exist: no real Engram runs
  const real = createEngramStore({ run: defaultRun, bin: "qbit-no-such-binary-for-tests" });
  await assert.rejects(real.search({ text: "x", limit: 1 }), (e: unknown) => e instanceof MemoryUnavailable && /not found/.test(e.message));
});

// R4 settle-latency-sync-git
test("gitTopLevel is async (does not block the event loop) and answers the git top level", async () => {
  const { gitTopLevel } = await import("../extensions/memory/git.ts");
  const p = gitTopLevel(process.cwd());
  assert.ok(p instanceof Promise);
  assert.equal(typeof (await p), "string");
  assert.equal(await gitTopLevel(tmpdir()), undefined);
});
