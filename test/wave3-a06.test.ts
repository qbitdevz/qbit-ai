// docs/build/wave3/01-wave3.md section 4 and tests 14 to 20.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerAsk, NO_UI_TEXT } from "../extensions/guards/a06.ts";
import { defaultCore } from "../extensions/core/default.ts";

const OPTIONS = [
  { label: "Keep both", consequence: "two screens stay; more to maintain" },
  { label: "Merge them", consequence: "one screen; the old links redirect" },
];
const GOOD = { question: "Merge the two report screens?", options: OPTIONS, recommendation: "merge them", reason: "less to maintain" };

function fx(opts: { hasUI?: boolean; select?: (title: string, choices: string[]) => Promise<string | undefined>; input?: () => Promise<string | undefined>; branch?: () => unknown[] } = {}) {
  const home = mkdtempSync(join(tmpdir(), "qbit-a06-"));
  const tools: any[] = [];
  const handlers = new Map<string, (e: any, c: any) => unknown>();
  registerAsk(
    { registerTool: (t: any) => tools.push(t), on: (n: string, h: any) => handlers.set(n, h) } as any,
    { schema: { fake: true }, home: () => home, now: () => new Date("2026-11-28T10:00:00.000Z"), env: {} },
  );
  const calls = { select: [] as { title: string; choices: string[] }[], input: 0 };
  const ctx: any = {
    cwd: home,
    hasUI: opts.hasUI ?? true,
    ui: {
      select: async (title: string, choices: string[]) => {
        calls.select.push({ title, choices });
        return opts.select ? opts.select(title, choices) : choices[0];
      },
      input: async () => {
        calls.input += 1;
        return opts.input ? opts.input() : "my own";
      },
    },
    sessionManager: { getSessionId: () => "s", getBranch: opts.branch ?? (() => []) },
  };
  const tool = tools[0];
  const ask = (params: Record<string, unknown>, c: any = ctx) => tool.execute("id", params, undefined, undefined, c);
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  return { home, tools, handlers, ctx, calls, ask, events };
}

const text = (r: any) => r.content.map((c: any) => c.text).join("\n");

test("14 a complete call: the choice goes back with its number; title and choices carry the shape", async () => {
  const f = fx({ select: async (_t, c) => c[1] });
  assert.equal(f.tools.length, 1);
  assert.equal(f.tools[0].name, "qbit_ask");
  const r = await f.ask(GOOD);
  assert.equal(text(r), 'The user chose: "Merge them" (option 2).');
  assert.ok(!r.isError);
  const { title, choices } = f.calls.select[0];
  assert.match(title, /^Merge the two report screens\?\n→ Merge them: less to maintain$/);
  assert.equal(choices.length, 3);
  assert.equal(choices[0], "1. Keep both — two screens stay; more to maintain");
  assert.equal(choices[1], "★ 2. Merge them — one screen; the old links redirect");
  assert.equal(choices[2], "✎ …");
});

test("15 Other opens the input; an empty input or a dismissed select closes the question", async () => {
  const other = fx({ select: async (_t, c) => c[2], input: async () => "split by region" });
  assert.equal(text(await other.ask(GOOD)), "The user answered in their own words: split by region");
  assert.equal(other.calls.input, 1);
  const empty = fx({ select: async (_t, c) => c[2], input: async () => "   " });
  assert.equal(text(await empty.ask(GOOD)), "The user closed the question without an answer. Do not assume one.");
  const gone = fx({ select: async () => undefined });
  assert.equal(text(await gone.ask(GOOD)), "The user closed the question without an answer. Do not assume one.");
  const noInput = fx({ select: async (_t, c) => c[2], input: async () => undefined });
  assert.equal(text(await noInput.ask(GOOD)), "The user closed the question without an answer. Do not assume one.");
});

test("16 without an interface it is not asked, with the exact text and an event", async () => {
  const f = fx({ hasUI: false });
  const r = await f.ask(GOOD);
  assert.equal(r.isError, true);
  assert.equal(text(r), NO_UI_TEXT);
  assert.match(NO_UI_TEXT, /^No interface is available here, so the question was not asked\. Ask it in your reply as text/);
  assert.equal(f.calls.select.length, 0);
  const ev = f.events()[0];
  assert.equal(ev.guard, "A06");
  assert.equal(ev.outcome, "blocked-no-ui");
});

test("17 every malformed call is refused and nothing is shown", async () => {
  const bad: Record<string, unknown>[] = [
    { ...GOOD, recommendation: undefined },
    { ...GOOD, recommendation: "Something else" },
    { ...GOOD, reason: "" },
    { ...GOOD, options: [OPTIONS[0]] },
    { ...GOOD, options: [...OPTIONS, { label: "Third", consequence: "c" }, { label: "Fourth", consequence: "c" }] },
    { ...GOOD, options: [OPTIONS[0], { label: "Keep both", consequence: "dup" }] },
    { ...GOOD, options: [OPTIONS[0], { label: "Merge them" }] },
    { ...GOOD, question: "line one\nline two" },
    { ...GOOD, question: "q".repeat(241) },
    { ...GOOD, options: [OPTIONS[0], { label: "L".repeat(61), consequence: "c" }], recommendation: "Keep both" },
    { ...GOOD, options: [OPTIONS[0], { label: "Merge them", consequence: "c".repeat(161) }] },
    { ...GOOD, reason: "a\nb" },
    { ...GOOD, question: "" },
    {},
  ];
  const f = fx();
  for (const params of bad) {
    const r = await f.ask(params);
    assert.equal(r.isError, true, JSON.stringify(params).slice(0, 80));
    assert.match(text(r), /^A06 Refused: /);
  }
  assert.equal(f.calls.select.length, 0);
  assert.equal(f.events().filter((e) => e.outcome === "denied" && e.guard === "A06").length, bad.length);
  // three options are fine
  const three = fx();
  const ok = await three.ask({ ...GOOD, options: [...OPTIONS, { label: "Neither", consequence: "drop it" }] });
  assert.ok(!ok.isError);
});

const asst = (id: string) => ({ type: "message", id, message: { role: "assistant", content: [] } });
const declared = (taskFile: string) => ({
  type: "message",
  id: `d-${taskFile}`,
  message: { role: "toolResult", toolName: "qbit_declare", details: { declaration: { taskFile, level: "Tracked", rulesAtStake: [], interface: "none" } } },
});

test("18 caps: 3 per message, 2 messages per feature, cutoff exempt, another task file starts at zero", async () => {
  let branch: unknown[] = [declared("odd/tasks/x.md"), asst("m1")];
  const f = fx({ branch: () => branch });
  for (let i = 0; i < 3; i++) assert.ok(!(await f.ask(GOOD)).isError, `q${i}`);
  const fourth = await f.ask(GOOD);
  assert.equal(fourth.isError, true);
  assert.match(text(fourth), /^A06 Refused: a question message has at most 3 questions\. Record what stays open in the task file \(Assumptions\) and go on with your recommendation\.$/);
  branch = [declared("odd/tasks/x.md"), asst("m1"), asst("m2")];
  assert.ok(!(await f.ask(GOOD)).isError);
  branch = [declared("odd/tasks/x.md"), asst("m1"), asst("m2"), asst("m3")];
  const third = await f.ask(GOOD);
  assert.equal(third.isError, true);
  assert.match(text(third), /^A06 Refused: this feature already had 2 question messages\. Record what stays open/);
  assert.ok(!(await f.ask({ ...GOOD, cutoff: true })).isError);
  branch = [declared("odd/tasks/y.md"), asst("m4")];
  assert.ok(!(await f.ask(GOOD)).isError);
  assert.ok(f.events().some((e) => e.guard === "A06" && e.outcome === "denied" && e.detail === "questions per message"));
  assert.ok(f.events().some((e) => e.guard === "A06" && e.outcome === "denied" && e.detail === "messages per feature"));
});

test("18b with no task file the request is the feature; with no readable branch, calls of one request are one message", async () => {
  const f = fx();
  const input = f.handlers.get("input")!;
  for (let i = 0; i < 3; i++) assert.ok(!(await f.ask(GOOD)).isError);
  assert.equal((await f.ask(GOOD)).isError, true);
  await input({ source: "interactive" }, f.ctx);
  assert.ok(!(await f.ask(GOOD)).isError);
  await input({ source: "extension" }, f.ctx);
  assert.ok(!(await f.ask(GOOD)).isError);
});

test("19 a dialog that throws gives a text, not an exception", async () => {
  const f = fx({
    select: async () => {
      throw new Error("tui gone");
    },
  });
  const r = await f.ask(GOOD);
  assert.equal(r.isError, true);
  assert.match(text(r), /^The question could not be shown \(tui gone\)\. No interface is available here/);
});

test("20 the extension is listed, exists, and the status paragraph no longer says the question tool is missing", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(pkg.pi.extensions.includes("./extensions/qbit-ask.ts"));
  assert.ok(existsSync(new URL("../extensions/qbit-ask.ts", import.meta.url)));
  assert.doesNotMatch(defaultCore(), /not built in this version/i); // the status paragraph is gone (unit 1)
});
