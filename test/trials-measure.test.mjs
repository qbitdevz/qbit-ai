import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { measureSession, formatRow, HEADER } from "../trials/measure.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = join(projectRoot, "trials", "measure.mjs");

const usage = (input, output, cacheRead, cacheWrite) => ({ input, output, cacheRead, cacheWrite, totalTokens: input + output + cacheRead + cacheWrite });
const entry = (type, t, extra) => JSON.stringify({ type, id: "x", parentId: null, timestamp: t, ...extra });
const msg = (t, message) => entry("message", t, { message });
const text = (s) => [{ type: "text", text: s }];

function session() {
  return [
    JSON.stringify({ type: "session", version: 3, id: "s", timestamp: "2026-11-25T14:00:00.000Z", cwd: "/x" }),
    msg("2026-11-25T14:00:01.000Z", { role: "system", content: "", sections: { preamble: "SECRET-PROMPT" } }),
    msg("2026-11-25T14:00:02.000Z", { role: "user", content: "SECRET-FIRST" }),
    msg("2026-11-25T14:00:10.000Z", { role: "assistant", content: text("one\ntwo\n\nthree"), provider: "anthropic", model: "m1", usage: usage(10, 20, 0, 5000) }),
    msg("2026-11-25T14:00:11.000Z", { role: "toolResult", toolCallId: "c", toolName: "bash", content: text("out"), isError: false }),
    msg("2026-11-25T14:00:20.000Z", { role: "assistant", content: [{ type: "toolCall", id: "c", name: "bash", arguments: {} }], provider: "anthropic", model: "m1", usage: usage(2, 30, 5000, 100) }),
    msg("2026-11-25T14:00:30.000Z", { role: "user", content: "SECRET-SECOND" }),
    msg("2026-11-25T14:01:00.000Z", { role: "assistant", content: text("done\nok\n"), provider: "anthropic", model: "m1", usage: usage(1, 10, 5100, 50) }),
  ].join("\n") + "\n";
}

test("S1 measureSession counts calls, first call tokens, totals, time, text and follow-ups", () => {
  const m = measureSession(session());
  assert.equal(m.provider, "anthropic");
  assert.equal(m.model, "m1");
  assert.equal(m.calls, 3);
  assert.deepEqual(m.first, { input: 10, cacheRead: 0, cacheWrite: 5000 });
  assert.deepEqual(m.totals, { input: 13, cacheRead: 10100, cacheWrite: 5150, output: 60 });
  assert.equal(m.wallSeconds, 60);
  assert.equal(m.textMessages, 2);
  assert.equal(m.textLines, 5); // 3 non-blank + 2 non-blank
  assert.equal(m.userFollowUps, 1);
  assert.equal(m.skippedLines, 0);
});

test("S1 measureSession skips malformed lines and counts them", () => {
  const lines = session().trimEnd().split("\n");
  lines.splice(3, 0, "{not json", "", "[1,2]");
  const m = measureSession(lines.join("\n"));
  assert.equal(m.calls, 3);
  assert.equal(m.skippedLines, 2); // blank lines are ignored, not counted
  assert.equal(m.totals.output, 60);
});

test("S1 measureSession on a file with no usage records reports nulls, not zeros", () => {
  const raw = [
    JSON.stringify({ type: "session", version: 3, id: "s", timestamp: "2026-11-25T14:00:00.000Z" }),
    msg("2026-11-25T14:00:05.000Z", { role: "user", content: "hi" }),
    msg("2026-11-25T14:00:09.000Z", { role: "assistant", content: text("hello"), provider: "p", model: "m" }),
  ].join("\n");
  const m = measureSession(raw);
  assert.equal(m.calls, 0);
  assert.equal(m.first, null);
  assert.equal(m.totals, null);
  assert.equal(m.wallSeconds, 9);
  assert.equal(m.textMessages, 1);
  assert.equal(m.userFollowUps, 0);
  assert.ok(formatRow(m).includes("| - |"));
});

test("S1 measureSession adds usage entries to the totals but not to the call count", () => {
  const raw = session() + entry("usage", "2026-11-25T14:01:01.000Z", { kind: "cache_warm", provider: "anthropic", model: "m1", usage: usage(0, 0, 777, 0) }) + "\n";
  const m = measureSession(raw);
  assert.equal(m.calls, 3);
  assert.equal(m.totals.cacheRead, 10100 + 777);
});

test("S1 measureSession on an empty file does not throw", () => {
  const m = measureSession("");
  assert.equal(m.calls, 0);
  assert.equal(m.wallSeconds, null);
  assert.equal(m.provider, null);
});

test("S1 several models are listed once each", () => {
  const raw = session() + msg("2026-11-25T14:02:00.000Z", { role: "assistant", content: text("x"), provider: "openai", model: "m2", usage: usage(1, 1, 1, 1) }) + "\n";
  const m = measureSession(raw);
  assert.equal(m.provider, "anthropic+openai");
  assert.equal(m.model, "m1+m2");
});

test("S1 formatRow gives one markdown row with as many cells as the header", () => {
  const row = formatRow(measureSession(session()));
  assert.equal(row.split("\n").length, 1);
  const cells = (s) => s.trim().replace(/^\||\|$/g, "").split("|").length;
  assert.equal(cells(row), cells(HEADER.split("\n")[0]));
});

test("S1 the command prints a row and never any message content, even for malformed lines", () => {
  const dir = mkdtempSync(join(tmpdir(), "qbit-measure-test-"));
  const file = join(dir, "s.jsonl");
  writeFileSync(file, session() + "{SECRET-BROKEN\n");
  const r = spawnSync(process.execPath, [script, file], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim().split(/\r?\n/).length, 1);
  assert.doesNotMatch(r.stdout + r.stderr, /SECRET/);
  const h = spawnSync(process.execPath, [script, "--header", file], { encoding: "utf8" });
  assert.equal(h.stdout.trim().split(/\r?\n/).length, 3);
});

test("S1 the command fails with a short message when the file is missing or no path is given", () => {
  const a = spawnSync(process.execPath, [script, join(tmpdir(), "does-not-exist-qbit.jsonl")], { encoding: "utf8" });
  assert.equal(a.status, 1);
  assert.match(a.stderr, /cannot read/);
  const b = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(b.status, 1);
  assert.match(b.stderr, /usage/i);
});

test("S1 reading measures: last text message chars, total text chars, seconds from first user message", () => {
  const m = measureSession(session());
  assert.equal(m.lastTextChars, "done\nok\n".length);
  assert.equal(m.totalTextChars, "one\ntwo\n\nthree".length + "done\nok\n".length);
  assert.equal(m.userSeconds, 58); // 14:00:02 to 14:01:00
});

test("S1 reading measures ignore blank and tool-only assistant messages and count accents once", () => {
  const raw = [
    msg("2026-11-25T14:00:00.000Z", { role: "user", content: "hola" }),
    msg("2026-11-25T14:00:05.000Z", { role: "assistant", content: text("¿Qué tal?") }),
    msg("2026-11-25T14:00:06.000Z", { role: "assistant", content: [{ type: "toolCall", id: "c", name: "bash", arguments: {} }] }),
    msg("2026-11-25T14:00:07.000Z", { role: "assistant", content: text("  \n") }),
  ].join("\n");
  const m = measureSession(raw);
  assert.equal(m.lastTextChars, 9);
  assert.equal(m.totalTextChars, 9);
  assert.equal(m.userSeconds, 7);
});

test("S1 userSeconds starts at the first user message, not at the first entry, however long the gap", () => {
  const raw = [
    JSON.stringify({ type: "session", version: 3, id: "s", timestamp: "2026-11-25T10:00:00.000Z" }),
    msg("2026-11-25T10:00:01.000Z", { role: "system", content: "" }),
    msg("2026-11-25T13:00:00.000Z", { role: "user", content: "late" }),
    msg("2026-11-25T13:00:30.000Z", { role: "assistant", content: text("ok") }),
  ].join("\n");
  const m = measureSession(raw);
  assert.equal(m.userSeconds, 30);
  assert.equal(m.wallSeconds, 3 * 3600 + 30); // the existing column is unchanged
});

test("S1 reading measures are null when there is nothing to measure", () => {
  const m = measureSession(msg("2026-11-25T14:00:00.000Z", { role: "assistant", content: [] }));
  assert.equal(m.lastTextChars, null);
  assert.equal(m.totalTextChars, null);
  assert.equal(m.userSeconds, null);
  assert.equal(measureSession("").userSeconds, null);
});

test("S1 the new columns come last, after the existing ones, in the header and in the row", () => {
  const head = HEADER.split("\n")[0].split("|").map((c) => c.trim()).filter(Boolean);
  assert.equal(head.length, 18);
  assert.equal(head[14], "Skipped lines");
  assert.deepEqual(head.slice(15), ["Last text chars", "Total text chars", "Since first user s"]);
  const cells = formatRow(measureSession(session())).split("|").map((c) => c.trim()).filter(Boolean);
  assert.deepEqual(cells.slice(15), ["8", "22", "58"]);
  assert.equal(cells[14], "0");
});
