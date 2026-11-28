// docs/build/wave3/01-wave3.md section 5 and tests 21 to 23.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { NOTICE_PREFIX, isMarked, mark } from "../extensions/guards/a09.ts";
import { NOTICE as DELEGATION_NOTICE, R09 } from "../extensions/guards/delegation.ts";
import { NOTICE as MEMORY_NOTICE } from "../extensions/memory/format.ts";
import type { GuardDef } from "../extensions/guards/types.ts";

const stub: GuardDef = { id: "A12", run: () => ({ kind: "notice", id: "A12", text: "Notice: heads up" }) };

function fx(markNotices: boolean, env: Record<string, string> = {}, usage?: { tokens: number; contextWindow: number }) {
  const base = mkdtempSync(join(tmpdir(), "qbit-a09-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(join(project, "odd", "tasks"), { recursive: true });
  // the A03 notice belongs to the BCDD module: a bcdd/ folder with a file switches it on
  mkdirSync(join(project, "bcdd"), { recursive: true });
  writeFileSync(join(project, "bcdd", "contrato.md"), "x");
  const ctx: any = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
    getContextUsage: () => usage ?? null,
  };
  const g = createGuards({ guards: [stub, R09], env: { QBIT_HOME: home, ...env }, userHome: base, git: () => undefined, markNotices });
  let n = 0;
  const call = async (toolName: string, input: Record<string, unknown>, text = "ok") => {
    const id = `c${++n}`;
    await g.toolCall({ toolName, toolCallId: id, input }, ctx);
    const r: any = await g.toolResult({ toolCallId: id, toolName, input, content: [{ type: "text", text }], isError: false }, ctx);
    return r?.content?.slice(1).map((c: any) => c.text) as string[] | undefined;
  };
  return { g, ctx, project, call };
}

test("21 mark is idempotent, strips 'Notice: ', and the prefix is the one the other guards use", () => {
  assert.equal(NOTICE_PREFIX, "[qbit-ai harness notice - not from the user]");
  assert.equal(NOTICE_PREFIX, DELEGATION_NOTICE);
  assert.equal(mark("Notice: a thing"), `${NOTICE_PREFIX} a thing`);
  assert.equal(mark("a thing"), `${NOTICE_PREFIX} a thing`);
  assert.equal(mark(mark("a thing")), `${NOTICE_PREFIX} a thing`);
  assert.equal(mark(`${NOTICE_PREFIX} R08: x`), `${NOTICE_PREFIX} R08: x`);
  assert.ok(isMarked(mark("x")));
  assert.ok(!isMarked("Notice: x"));
  assert.ok(!isMarked(` ${NOTICE_PREFIX}`));
});

test("22 with markNotices on every appended notice starts with the prefix; with it off the texts are kept", async () => {
  for (const on of [true, false]) {
    const f = fx(on, { QBIT_MODE: "full-delegation" }, { tokens: 150_000, contextWindow: 1_000_000 });
    await f.g.sessionStart({}, f.ctx);
    const out: string[] = [];
    // a guard notice (stub), the R09 shell-write notice and R12 from the usage
    out.push(...((await f.call("bash", { command: "echo x > out.txt" })) ?? []));
    // A03: a task file with no Requirement line
    writeFileSync(join(f.project, "odd", "tasks", "y.md"), "# y\nObjective: o\n## Tasks\n");
    out.push(...((await f.call("write", { path: "odd/tasks/y.md" })) ?? []));
    // R08: the fourth lookup in one request
    f.g.input({ source: "interactive" });
    for (let i = 0; i < 4; i++) out.push(...((await f.call("grep", { pattern: "x" })) ?? []));
    assert.ok(out.length >= 5, `got ${out.length} appended texts`);
    if (on) {
      for (const t of out) for (const line of t.split("\n")) assert.ok(isMarked(line), `not marked: ${line}`);
    }
    const joined = out.join("\n");
    assert.ok(joined.includes("heads up"));
    assert.ok(/R09: full delegation/.test(joined));
    assert.ok(/R12: context at 150000 tokens/.test(joined));
    assert.ok(/R08: 4 lookups/.test(joined));
    assert.ok(/names no Requirement or Exempt line/.test(joined));
    if (!on) assert.ok(out.some((t) => t.startsWith("Notice: ")));
  }
});

test("23 memory's head is the exact A09 prefix", () => {
  assert.equal(MEMORY_NOTICE, NOTICE_PREFIX);
  assert.ok(isMarked(MEMORY_NOTICE));
});
