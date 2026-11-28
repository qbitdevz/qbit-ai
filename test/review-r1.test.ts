// R1: trial tag on events (docs/build/review/01-review.md sections 3 and 8, tests 1-2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";

const DENY = { id: "X1", run: () => ({ kind: "deny" as const, id: "X1", reason: "no", detail: "d" }) };

async function deniedRecord(env: Record<string, string>) {
  const base = mkdtempSync(join(tmpdir(), "qbit-r1-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(project, { recursive: true });
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
  };
  const g = createGuards({
    guards: [DENY],
    env: { QBIT_HOME: home, ...env },
    userHome: base,
    now: () => new Date("2026-11-27T19:40:12.345Z"),
    git: () => undefined,
  });
  await g.toolCall({ toolName: "write", toolCallId: "c", input: { path: "a.txt" } }, ctx as any);
  const f = join(home, "events", "2026-11.jsonl");
  assert.ok(existsSync(f));
  return JSON.parse(readFileSync(f, "utf8").trim().split("\n")[0]);
}

test("R1-1 with QBIT_TRIAL=1 a denied call writes trial: true and v: 1", async () => {
  const rec = await deniedRecord({ QBIT_TRIAL: "1" });
  assert.equal(rec.trial, true);
  assert.equal(rec.v, 1);
  assert.equal(rec.outcome, "denied");
});

test("R1-2 without QBIT_TRIAL, or with QBIT_TRIAL=0, the record has no trial field", async () => {
  for (const env of [{}, { QBIT_TRIAL: "0" }]) {
    const rec = await deniedRecord(env);
    assert.equal("trial" in rec, false);
  }
});

test("R1-3 trials/run.sh sets QBIT_TRIAL=1 on the qbit arm only", () => {
  const sh = readFileSync(new URL("../trials/run.sh", import.meta.url), "utf8");
  const qbitLine = sh.split("\n").find((l) => l.includes("bin/qbit.mjs"));
  const currentLine = sh.split("\n").find((l) => l.includes("pi -p"));
  assert.match(qbitLine ?? "", /QBIT_TRIAL=1 /);
  assert.doesNotMatch(currentLine ?? "", /QBIT_TRIAL/);
});
