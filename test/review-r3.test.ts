// R3: due notice (docs/build/review/01-review.md sections 5 and 8, tests 11-13).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dueNotice } from "../extensions/review/due.ts";

const NOW = new Date("2026-12-29T12:00:00.000Z");

function home(proposals: string[], eventTs: string[]) {
  const h = mkdtempSync(join(tmpdir(), "qbit-r3-"));
  if (proposals.length) {
    mkdirSync(join(h, "proposals"), { recursive: true });
    for (const p of proposals) writeFileSync(join(h, "proposals", p), "# Review\n");
  }
  if (eventTs.length) {
    mkdirSync(join(h, "events"), { recursive: true });
    const byMonth = new Map<string, string[]>();
    for (const ts of eventTs) {
      const line = JSON.stringify({ v: 1, ts, guard: "A14", outcome: "denied", tool: "write", project: "D:/p", session: "s", child: false, detail: "x" });
      byMonth.set(ts.slice(0, 7), [...(byMonth.get(ts.slice(0, 7)) ?? []), line]);
    }
    for (const [m, lines] of byMonth) writeFileSync(join(h, "events", `${m}.jsonl`), lines.join("\n") + "\n");
  }
  return h;
}

const times = (n: number, day: string) => Array.from({ length: n }, (_, i) => `${day}T10:${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}.000Z`);

test("R3-11 31 days since the newest proposal prints the exact line", () => {
  const h = home(["2026-10-01.md", "2026-11-28.md"], times(2, "2026-12-01"));
  assert.equal(dueNotice(h, NOW, false), "qbit: review due (31 days, 2 events). Run /qbit-review.");
});

test("R3-11b 29 days and 50 events print nothing; 51 events print it", () => {
  const fifty = home(["2026-11-30.md"], times(50, "2026-12-05"));
  assert.equal(dueNotice(fifty, NOW, false), undefined);
  const more = home(["2026-11-30.md"], times(51, "2026-12-05"));
  assert.equal(dueNotice(more, NOW, false), "qbit: review due (29 days, 51 events). Run /qbit-review.");
});

test("R3-11c with no proposal the clock starts at the first event", () => {
  const h = home([], ["2026-11-20T08:00:00.000Z", "2026-12-01T08:00:00.000Z"]);
  assert.equal(dueNotice(h, NOW, false), "qbit: review due (39 days, 2 events). Run /qbit-review.");
});

test("R3-12 no proposal and no events: nothing; in a worker session: nothing", () => {
  assert.equal(dueNotice(home([], []), NOW, false), undefined);
  const h = home(["2026-10-01.md"], times(2, "2026-12-01"));
  assert.equal(dueNotice(h, NOW, true), undefined);
});

test("R3-13 an unreadable events folder prints nothing and writes no event", () => {
  const h = mkdtempSync(join(tmpdir(), "qbit-r3-"));
  writeFileSync(join(h, "events"), "not a folder");
  mkdirSync(join(h, "proposals"));
  writeFileSync(join(h, "proposals", "2026-10-01.md"), "x");
  // 89 days since the proposal, but the count cannot be read: the notice still uses the days.
  assert.equal(dueNotice(h, NOW, false), "qbit: review due (89 days, 0 events). Run /qbit-review.");
  const broken = mkdtempSync(join(tmpdir(), "qbit-r3-"));
  writeFileSync(join(broken, "events"), "not a folder");
  assert.equal(dueNotice(broken, NOW, false), undefined);
  assert.deepEqual(readdirSync(broken), ["events"]);
  assert.equal(existsSync(join(h, "events", "2026-12.jsonl")), false);
});
