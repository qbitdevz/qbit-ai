// R2: event reader and pattern finder (docs/build/review/01-review.md sections 4 and 8, tests 3-10).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findPatterns, readEvents } from "../extensions/review/patterns.ts";
import { EVENT_CAP_BYTES } from "../extensions/guards/events.ts";

type Rec = Record<string, unknown>;
let n = 0;
const ev = (over: Rec = {}): Rec => ({
  v: 1,
  ts: `2026-11-27T10:00:${String(n++ % 60).padStart(2, "0")}.000Z`,
  guard: "A14",
  outcome: "denied",
  tool: "write",
  project: "D:/work/app",
  session: "s1",
  child: false,
  detail: "no declaration",
  ...over,
});

function home(files: Record<string, (Rec | string)[]>) {
  const h = mkdtempSync(join(tmpdir(), "qbit-r2-"));
  mkdirSync(join(h, "events"), { recursive: true });
  for (const [name, lines] of Object.entries(files)) {
    writeFileSync(join(h, "events", name), lines.map((l) => (typeof l === "string" ? l : JSON.stringify(l))).join("\n") + "\n");
  }
  return h;
}

test("R2-3 trial records and older records under a qbit-trial-run- folder are skipped and counted", () => {
  const h = home({
    "2026-11.jsonl": [
      ev({ trial: true }),
      ev({ project: "C:/Users/x/AppData/Local/Temp/qbit-trial-run-abc/copy" }),
      ev(),
    ],
  });
  const r = readEvents(h);
  assert.equal(r.events.length, 1);
  assert.equal(r.trialsSkipped, 2);
});

test("R2-4 a non-JSON line and a line without guard are counted in badLines; reading does not throw", () => {
  const bad = ev();
  delete bad.guard;
  const h = home({ "2026-11.jsonl": ["{not json", bad, ev()] });
  const r = readEvents(h);
  assert.equal(r.badLines, 2);
  assert.equal(r.events.length, 1);
  assert.deepEqual(readEvents(join(h, "missing")).events, []);
});

test("R2-5 since excludes earlier records, across two month files", () => {
  const h = home({
    "2026-10.jsonl": [ev({ ts: "2026-10-30T10:00:00.000Z" })],
    "2026-11.jsonl": [ev({ ts: "2026-11-02T10:00:00.000Z" }), ev({ ts: "2026-11-20T10:00:00.000Z" })],
  });
  assert.equal(readEvents(h).events.length, 3);
  const r = readEvents(h, new Date("2026-11-10T00:00:00.000Z"));
  assert.deepEqual(r.events.map((e) => e.ts), ["2026-11-20T10:00:00.000Z"]);
  assert.equal(readEvents(h, new Date("2026-10-01T00:00:00.000Z")).events.length, 3);
});

test("R2-6 repeated denial needs 3 records in 2 sessions", () => {
  const two = [ev(), ev(), ev({ session: "s2" })];
  const p = findPatterns(two as any, []);
  assert.equal(p.length, 1);
  assert.equal(p[0].id, "repeated-denial");
  assert.equal(p[0].key, "A14 no declaration");
  assert.equal(p[0].count, 3);
  assert.equal(p[0].sessions, 2);
  assert.equal(p[0].examples.length, 3);
  assert.deepEqual(findPatterns([ev(), ev(), ev()] as any, []), []);
  assert.deepEqual(findPatterns([ev(), ev({ session: "s2" })] as any, []), []);
});

test("R2-7 three R44 declined for one rule make declined-confirmation", () => {
  const d = (c: string) => ev({ guard: "R44", outcome: "declined", detail: `git-push ${c}` });
  const p = findPatterns([d("git push"), d("git push origin"), d("git push -f")] as any, []);
  assert.deepEqual(p.map((x) => [x.id, x.key, x.count]), [["declined-confirmation", "R44 git-push", 3]]);
});

test("R2-8 ten R44 confirmed and no declined make always-confirmed; one declined stops it", () => {
  const c = Array.from({ length: 10 }, () => ev({ guard: "R44", outcome: "confirmed", detail: "rm-rf rm -rf dist" }));
  const p = findPatterns(c as any, []);
  assert.deepEqual(p.map((x) => [x.id, x.key, x.count]), [["always-confirmed", "R44 rm-rf", 10]]);
  const withNo = [...c, ev({ guard: "R44", outcome: "declined", detail: "rm-rf rm -rf src" })];
  assert.deepEqual(findPatterns(withNo as any, []).filter((x) => x.id === "always-confirmed"), []);
});

test("R2-8b three identical A03 notices make recurring-notice", () => {
  const a = () => ev({ guard: "A03", outcome: "notice", detail: "odd/tasks/x.md: no Requirement" });
  const p = findPatterns([a(), a(), a()] as any, []);
  assert.deepEqual(p.map((x) => x.id), ["recurring-notice"]);
});

test("R2-9 one error makes a pattern and sorts first", () => {
  const many = [ev(), ev(), ev({ session: "s2" }), ev(), ev({ guard: "A15", outcome: "error", detail: "boom" })];
  const p = findPatterns(many as any, []);
  assert.deepEqual(p.map((x) => x.id), ["error", "repeated-denial"]);
});

test("R2-10 a month file at the cap makes cap-reached", () => {
  const h = home({ "2026-11.jsonl": [ev()] });
  writeFileSync(join(h, "events", "2026-10.jsonl"), Buffer.alloc(EVENT_CAP_BYTES, 0x20));
  const r = readEvents(h);
  assert.deepEqual(r.capped, ["2026-10.jsonl"]);
  const p = findPatterns(r.events, r.capped);
  assert.deepEqual(p.map((x) => [x.id, x.key]), [["cap-reached", "2026-10.jsonl"]]);
  // a capped month entirely before `since` is not reported again
  assert.deepEqual(readEvents(h, new Date("2026-11-01T00:00:00.000Z")).capped, []);
});
