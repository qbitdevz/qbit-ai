// docs/build/delegation/02-wave2-guards.md section 8.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { A14 } from "../extensions/guards/a14.ts";
import { GUARDS } from "../extensions/guards/registry.ts";
import { A08, R09, R15 } from "../extensions/guards/delegation.ts";
import { GUARD_IDS } from "../extensions/guards/types.ts";
import { unitKey } from "../extensions/delegation/unit.ts";

/** A directory link that always gets created: a symlink, else a junction (needs no privilege on Windows). */
function link(target: string, path: string) {
  mkdirSync(join(path, ".."), { recursive: true });
  try {
    symlinkSync(target, path, "dir");
  } catch (e) {
    if (process.platform === "win32" && /EPERM|EACCES/.test(String((e as Error).message))) symlinkSync(target, path, "junction");
    else throw e;
  }
  assert.ok(lstatSync(path).isSymbolicLink() || process.platform === "win32", "the link exists");
}

type Running = { id: string; agent: string; surfaces: string[] };
type Opts = {
  env?: Record<string, string>;
  running?: Running[];
  cut?: Record<string, { id: string; status: string }>;
  usage?: { tokens: number | null; contextWindow: number } | null;
  branch?: unknown[];
  guards?: any[];
  settings?: unknown;
};

function fx(opts: Opts = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-w2-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  // these tests declare rules at stake and read the contract: the BCDD module is on (a bcdd/ folder with a file)
  mkdirSync(join(project, "bcdd"), { recursive: true });
  writeFileSync(join(project, "bcdd", "contrato.md"), "x");
  if (opts.settings !== undefined) writeFileSync(join(home, "settings.json"), JSON.stringify(opts.settings));
  const usage = { current: opts.usage ?? null };
  const ctx: any = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => opts.branch ?? [] },
    getContextUsage: () => usage.current,
  };
  const g = createGuards({
    guards: opts.guards ?? [R09, R15, A08],
    env: { QBIT_HOME: home, ...(opts.env ?? {}) },
    userHome: base,
    now: () => new Date("2026-11-28T10:00:00.000Z"),
    git: () => undefined,
    delegation: () => ({
      running: () => opts.running ?? [],
      continuable: (unit: string) => opts.cut?.[unit],
    }),
  });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const put = (rel: string, text = "x") => {
    mkdirSync(join(project, rel, ".."), { recursive: true });
    writeFileSync(join(project, rel), text);
  };
  let n = 0;
  const call = (toolName: string, input: Record<string, unknown>) => g.toolCall({ toolName, toolCallId: `c${++n}`, input }, ctx);
  const launch = (input: Record<string, unknown>) => call("subagent_run", { agent: "worker", task: "do it", ...input });
  const declare = (over: Record<string, unknown> = {}) =>
    g.declare({ understood: "u", assumed: "nothing", level: "Routine", rulesAtStake: [], interface: "none", reason: "", ...over }, ctx);
  const tracked = (over: Record<string, unknown> = {}) =>
    declare({ level: "Tracked", reason: "r", taskFile: "odd/tasks/x.md", ...over });
  const result = (toolName: string, input: Record<string, unknown>, text: string, extra: Record<string, unknown> = {}) =>
    g.toolResult({ toolCallId: `r${++n}`, toolName, input, content: [{ type: "text", text }], isError: false, ...extra }, ctx);
  const user = () => g.input({ source: "interactive" });
  return { base, home, project, g, ctx, events, put, call, launch, declare, tracked, result, user, usage };
}

const reason = (r: any) => r?.reason as string | undefined;
const NOTICE = "[qbit-ai harness notice - not from the user]";
const noticeText = (r: any) => r?.content?.map((c: any) => c.text).join("\n") as string | undefined;

test("1 the new guard ids exist and the registry order is R09, R15, A08 after A04", () => {
  for (const id of ["R08", "R09", "R12", "R15", "R45", "A08"]) assert.ok((GUARD_IDS as readonly string[]).includes(id), id);
  assert.deepEqual(GUARDS.slice(-3).map((g) => g.id), ["R09", "R15", "A08"]);
  assert.equal(GUARDS[GUARDS.length - 4].id, "A04");
});

test("3 narrow surfaces", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  await f.declare();
  f.put("odd/tasks/x.md");
  for (const bad of [undefined, [], ["."], ["**"], ["../x"], ["*.ts"], ["**/*.ts"], ["/"], [""], Array.from({ length: 21 }, (_, i) => `src/f${i}.ts`)]) {
    const r = await f.launch({ surfaces: bad });
    assert.match(reason(r) ?? "", /^R09 Refused: a writer needs narrow edit surfaces: /, JSON.stringify(bad)?.slice(0, 40));
  }
  assert.equal(await f.launch({ surfaces: ["src/a.ts"], spec: "odd/tasks/x.md" }), undefined);
  assert.equal(await f.launch({ surfaces: ["src/**"], spec: "odd/tasks/x.md" }), undefined);
  assert.equal(await f.launch({ surfaces: ["package.json"], spec: "odd/tasks/x.md" }), undefined);
  assert.equal(f.events().filter((e) => e.guard === "R09" && e.outcome === "denied").length >= 10, true);
});

test("4 overlap with a running writer is refused", async () => {
  const f = fx({ running: [{ id: "w1", agent: "worker", surfaces: ["src/app/**"] }] });
  await f.g.sessionStart({}, f.ctx);
  await f.declare();
  f.put("odd/tasks/x.md");
  const spec = "odd/tasks/x.md, T1, S1";
  assert.match(reason(await f.launch({ surfaces: ["src/app/a.ts"], spec })) ?? "", /^R09 Refused: edit surfaces overlap writer w1 \(src\/app\/a\.ts\); run them one after the other\.$/);
  assert.match(reason(await f.launch({ surfaces: ["src/**"], spec })) ?? "", /overlap writer w1/);
  assert.equal(await f.launch({ surfaces: ["src/lib/b.ts"], spec }), undefined);
});

test("5 a Tracked writer needs a spec to an existing file, in both modes", async () => {
  for (const mode of ["organic", "full-delegation"]) {
    const f = fx({ env: { QBIT_MODE: mode } });
    await f.g.sessionStart({}, f.ctx);
    f.put("odd/tasks/x.md", "# f\nRequirement: REQ-01\nRules at stake: none\n## Tasks\nT1 S1 active x\n");
    await f.tracked();
    assert.match(reason(await f.launch({ surfaces: ["src/a.ts"] })) ?? "", /^R09 Refused: Tracked and Sensitive work is handed over by reference/);
    assert.equal(await f.launch({ surfaces: ["src/a.ts"], spec: "odd/tasks/x.md, T1, S1" }), undefined, mode);
  }
});

test("6 a Routine writer without a spec: 2,000 bytes, and the organic admission", async () => {
  const full = fx({ env: { QBIT_MODE: "full-delegation" } });
  await full.g.sessionStart({}, full.ctx);
  await full.declare();
  assert.equal(await full.launch({ surfaces: ["src/a.ts"], task: "x".repeat(2000) }), undefined);
  assert.match(reason(await full.launch({ surfaces: ["src/a.ts"], task: "x".repeat(2001) })) ?? "", /at most 2,000 bytes/);

  const org = fx();
  await org.g.sessionStart({}, org.ctx);
  await org.declare();
  assert.match(reason(await org.launch({ surfaces: ["src/a.ts"] })) ?? "", /^R09 Refused: in organic mode do understood work yourself/);
  // the backstop (R12) admits it
  org.usage.current = { tokens: 160_000, contextWindow: 1_000_000 };
  await org.result("read", { path: "src/x.ts" }, "x");
  assert.equal(await org.launch({ surfaces: ["src/a.ts"] }), undefined);

  // a second writer with disjoint surfaces, running
  const two = fx({ running: [{ id: "w1", agent: "worker", surfaces: ["lib/**"] }] });
  await two.g.sessionStart({}, two.ctx);
  await two.declare();
  assert.equal(await two.launch({ surfaces: ["src/a.ts"] }), undefined);

  // or another launch in the same assistant message
  const sib = fx({
    branch: [
      {
        type: "message",
        message: {
          role: "assistant",
          content: [
            { type: "toolCall", name: "subagent_run", arguments: { agent: "worker", surfaces: ["lib/**"] } },
            { type: "toolCall", name: "subagent_run", arguments: { agent: "worker", surfaces: ["src/a.ts"] } },
          ],
        },
      },
    ],
  });
  await sib.g.sessionStart({}, sib.ctx);
  await sib.declare();
  assert.equal(await sib.launch({ surfaces: ["src/a.ts"] }), undefined);
  // siblings that overlap do not count as a disjoint pair
  const ov = fx({
    branch: [
      {
        type: "message",
        message: {
          role: "assistant",
          content: [
            { type: "toolCall", name: "subagent_run", arguments: { agent: "worker", surfaces: ["src/**"] } },
            { type: "toolCall", name: "subagent_run", arguments: { agent: "worker", surfaces: ["src/a.ts"] } },
          ],
        },
      },
    ],
  });
  await ov.g.sessionStart({}, ov.ctx);
  await ov.declare();
  assert.match(reason(await ov.launch({ surfaces: ["src/a.ts"] })) ?? "", /organic/);
});

test("7 verifier and reviewer admission", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  await f.tracked();
  const spec = "odd/tasks/x.md, T1";
  assert.match(reason(await f.call("subagent_run", { agent: "verify", task: "t", spec })) ?? "", /^R09 Refused: a verifier runs at Sensitive or with a rule at stake/);
  assert.match(reason(await f.call("subagent_run", { agent: "review", task: "t", spec })) ?? "", /^R09 Refused: a reviewer runs at Sensitive/);
  assert.equal(await f.call("subagent_run", { agent: "review", task: "t", spec, requested: true }), undefined);
  await f.tracked({ rulesAtStake: ["RN-01"] });
  assert.equal(await f.call("subagent_run", { agent: "verify", task: "t", spec }), undefined);
  assert.match(reason(await f.call("subagent_run", { agent: "verify", task: "t" })) ?? "", /give Spec/);
  const s = fx();
  await s.g.sessionStart({}, s.ctx);
  s.put("odd/tasks/x.md");
  await s.declare({ level: "Sensitive", reason: "data", risk: [1], taskFile: "odd/tasks/x.md" });
  assert.equal(await s.call("subagent_run", { agent: "verify", task: "t", spec }), undefined);
  assert.equal(await s.call("subagent_run", { agent: "review", task: "t", spec }), undefined);
});

test("8 explore is admitted with nothing else; an unknown agent is refused", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  assert.equal(await f.call("subagent_run", { agent: "explore", task: "where is x" }), undefined);
  assert.match(reason(await f.call("subagent_run", { agent: "scout", task: "t" })) ?? "", /^R09 Refused: unknown agent "scout"; use explore, worker, verify or review\.$/);
});

test("9 full delegation path guard on write and edit", async () => {
  const f = fx({ env: { QBIT_MODE: "full-delegation" } });
  await f.g.sessionStart({}, f.ctx);
  const BLOCK = "R09 Blocked: full delegation: give this to a writer (edit surfaces plus a Spec line).";
  for (const tool of ["write", "edit"]) {
    assert.equal(reason(await f.call(tool, { path: "src/a.ts" })), BLOCK);
    assert.equal(reason(await f.call(tool, { path: "README.md" })), BLOCK);
    assert.equal(reason(await f.call(tool, { path: "odd/x.ts" })), BLOCK);
    assert.equal(await f.call(tool, { path: "odd/tasks/x.md" }), undefined);
    assert.equal(await f.call(tool, { path: "bcdd/contrato.md" }), undefined);
    assert.equal(reason(await f.call(tool, { path: "odd/../src/a.md" })), BLOCK);
  }
  assert.equal(reason(await f.call("write", { path: "odd/tasks/x.md", paths: ["src/a.ts"] })), BLOCK);
  assert.equal(f.events().at(-1).detail, "path guard");
  // a link under odd/ pointing outside (a real symlink, or a junction when the platform refuses one)
  mkdirSync(join(f.project, "outside"), { recursive: true });
  link(join(f.project, "outside"), join(f.project, "odd", "link"));
  assert.equal(reason(await f.call("write", { path: "odd/link/n.md" })), BLOCK);
  const org = fx();
  await org.g.sessionStart({}, org.ctx);
  assert.equal(await org.call("write", { path: "src/a.ts" }), undefined);
  assert.equal(await org.call("edit", { path: "README.md" }), undefined);
});

test("9b the contract file named in the project settings is allowed by its exact path", async () => {
  const f = fx({ env: { QBIT_MODE: "full-delegation" } });
  mkdirSync(join(f.project, ".qbit"), { recursive: true });
  writeFileSync(join(f.project, ".qbit", "settings.json"), JSON.stringify({ contract: { path: "docs/bcdd/contrato.md" } }));
  await f.g.sessionStart({}, f.ctx);
  assert.equal(await f.call("edit", { path: "docs/bcdd/contrato.md" }), undefined);
  assert.match(reason(await f.call("edit", { path: "docs/bcdd/other.md" })) ?? "", /^R09 Blocked: full delegation/);
});

test("10 full delegation: a shell write gets one notice", async () => {
  const f = fx({ env: { QBIT_MODE: "full-delegation" } });
  await f.g.sessionStart({}, f.ctx);
  const sh = async (command: string) => {
    const id = `b${Math.random()}`;
    const v = await f.g.toolCall({ toolName: "bash", toolCallId: id, input: { command } }, f.ctx);
    assert.equal(v, undefined);
    return noticeText(await f.g.toolResult({ toolCallId: id, toolName: "bash", input: { command }, content: [{ type: "text", text: "ok" }], isError: false }, f.ctx));
  };
  for (const c of ["echo x > f.txt", "cat a >> b", "echo x | tee f", "sed -i s/a/b/ f", 'bash -c "echo x > f"', "sh -c 'echo x > f'", 'pwsh -Command "echo x > f"', 'bash -lc "cat a | tee f"', 'echo "a > b" > f.txt', 'echo x > "f.txt"']) {
    assert.match((await sh(c)) ?? "", new RegExp(`${NOTICE.replace(/[[\]]/g, "\\$&")} .*full delegation: this command writes files; code goes to a writer\\.`), c);
  }
  for (const c of ["ls", "echo x 2>&1", "ls > /dev/null", "git status", 'echo "a > b"', "grep '>' f.txt", "echo 'x >> y'", 'echo "tee" "sed -i"', 'bash -c "echo hi"', "sh -c 'ls > /dev/null'", 'echo "bash -c" "x > y"']) assert.doesNotMatch((await sh(c)) ?? "", /writes files/, c);
  assert.ok(f.events().some((e) => e.guard === "R09" && e.outcome === "notice"));
  const org = fx();
  await org.g.sessionStart({}, org.ctx);
  const id = "o1";
  await org.g.toolCall({ toolName: "bash", toolCallId: id, input: { command: "echo x > f" } }, org.ctx);
  assert.equal(await org.g.toolResult({ toolCallId: id, toolName: "bash", input: { command: "echo x > f" }, content: [], isError: false }, org.ctx), undefined);
});

test("11 a worker enforces its own edit surfaces", async () => {
  const f = fx({ env: { QBIT_AI_CHILD: "1", QBIT_AI_SURFACES: JSON.stringify(["src/**", "lib/one.ts", "docs"]) } });
  await f.g.sessionStart({}, f.ctx);
  for (const tool of ["write", "edit"]) {
    assert.equal(await f.call(tool, { path: "src/a/b.ts" }), undefined);
    assert.equal(await f.call(tool, { path: "lib/one.ts" }), undefined);
    assert.equal(await f.call(tool, { path: "docs/x/y.md" }), undefined);
    assert.match(reason(await f.call(tool, { path: "lib/two.ts" })) ?? "", /^R09 Blocked: .*lib\/two\.ts is outside this worker's allowed edit surfaces \(src\/\*\*, lib\/one\.ts, docs\)\.$/);
    assert.match(reason(await f.call(tool, { path: "package.json" })) ?? "", /outside this worker's allowed edit surfaces/);
  }
  assert.equal(f.events().at(-1).detail, "outside surfaces");
  assert.equal(f.events().at(-1).child, true);
  const none = fx({ env: { QBIT_AI_CHILD: "1" } });
  await none.g.sessionStart({}, none.ctx);
  assert.equal(await none.call("write", { path: "anything.ts" }), undefined);
  // in a child no admission rule runs
  assert.equal(await f.launch({ surfaces: ["."] }), undefined);
  const bad = fx({ env: { QBIT_AI_CHILD: "1", QBIT_AI_SURFACES: "not json" } });
  await bad.g.sessionStart({}, bad.ctx);
  assert.match(reason(await bad.call("write", { path: "a.ts" })) ?? "", /outside this worker's allowed edit surfaces/);
});

test("R3-surface-symlink a worker cannot write through a link inside its surface that points outside", async () => {
  const f = fx({ env: { QBIT_AI_CHILD: "1", QBIT_AI_SURFACES: JSON.stringify(["src"]) } });
  await f.g.sessionStart({}, f.ctx);
  mkdirSync(join(f.project, "src", "real"), { recursive: true });
  mkdirSync(join(f.project, "outside"), { recursive: true });
  link(join(f.project, "outside"), join(f.project, "src", "link"));
  for (const tool of ["write", "edit"]) {
    const r = reason(await f.call(tool, { path: "src/link/n.ts" }));
    assert.match(r ?? "", /outside this worker's allowed edit surfaces/, tool);
    assert.match(reason(await f.call(tool, { path: "src/link/deep/new/n.ts" })) ?? "", /outside this worker's allowed edit surfaces/, tool);
    assert.equal(await f.call(tool, { path: "src/real/n.ts" }), undefined);
    assert.equal(await f.call(tool, { path: "src/new/dir/n.ts" }), undefined);
  }
});

test("12 guards.R09 off skips admission and the path guard, not a worker's own surfaces", async () => {
  const f = fx({ env: { QBIT_MODE: "full-delegation" }, settings: { guards: { R09: "off" } } });
  await f.g.sessionStart({}, f.ctx);
  assert.equal(await f.call("write", { path: "src/a.ts" }), undefined);
  assert.equal(await f.launch({ surfaces: ["."] }), undefined);
  const c = fx({ env: { QBIT_AI_CHILD: "1", QBIT_AI_SURFACES: '["src/**"]' }, settings: { guards: { R09: "off" } } });
  await c.g.sessionStart({}, c.ctx);
  // a worker's own surfaces are a limit set by the runner: guards.R09 off does not lift them (M1)
  assert.match(reason(await c.call("write", { path: "lib/a.ts" })) ?? "", /outside this worker's allowed edit surfaces/);
});

test("13 R15: the spec must be an existing regular file", async () => {
  const f = fx({ env: { QBIT_MODE: "full-delegation" } });
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  mkdirSync(join(f.project, "odd", "tasks", "dir"), { recursive: true });
  await f.tracked();
  const ask = (spec: string, agent = "worker") => f.call("subagent_run", { agent, task: "t", spec, surfaces: ["src/a.ts"], requested: true });
  assert.match(reason(await ask("odd/tasks/missing.md, T1")) ?? "", /^R15 Refused: Spec must name an existing task file \(odd\/tasks\/<feature>\.md\); "odd\/tasks\/missing\.md" is not a file\.$/);
  assert.match(reason(await ask("odd/tasks/dir")) ?? "", /is not a file/);
  assert.match(reason(await ask("../outside.md")) ?? "", /is not a file/);
  assert.equal(await ask("odd/tasks/x.md, T2, S1"), undefined);
  assert.equal(await ask("odd/tasks/x.md"), undefined);
  assert.match(reason(await ask("odd/tasks/nope.md", "review")) ?? "", /is not a file/);
  assert.equal(f.events().some((e) => e.guard === "R15" && e.detail === "spec not a file"), true);
});

test("R15-symlink a spec that reaches outside the project through a link is not a file", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  await f.tracked();
  const out = join(f.base, "elsewhere");
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "spec.md"), "x");
  link(out, join(f.project, "odd", "tasks", "linked"));
  const ask = (spec: string) => f.call("subagent_run", { agent: "worker", task: "t", spec, surfaces: ["src/a.ts"] });
  assert.match(reason(await ask("odd/tasks/linked/spec.md")) ?? "", /^R15 Refused: Spec must name an existing task file .*"odd\/tasks\/linked\/spec\.md" is not a file\.$/);
  assert.equal(await ask("odd/tasks/x.md"), undefined);
});

test("R3-disjoint-unparseable an unparseable surface is never disjoint: organic admission refuses", async () => {
  const f = fx({ running: [{ id: "w1", agent: "worker", surfaces: ["../outside"] }] });
  await f.g.sessionStart({}, f.ctx);
  await f.declare();
  const r = await f.launch({ surfaces: ["src/a.ts"] });
  assert.match(reason(r) ?? "", /organic mode do understood work yourself/);
  const ok = fx({ running: [{ id: "w1", agent: "worker", surfaces: ["lib"] }] });
  await ok.g.sessionStart({}, ok.ctx);
  await ok.declare();
  assert.equal(await ok.launch({ surfaces: ["src/a.ts"] }), undefined);
});

test("14 R15: an interface task's brief names the system file and the skill", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  await f.tracked({ interface: "new screen" });
  const go = (task: string) => f.call("subagent_run", { agent: "worker", task, spec: "odd/tasks/x.md", surfaces: ["src/a.tsx"] });
  const ERR = /^R15 Refused: this task has an interface; the brief names design\/system\.md and the interface-design skill path\.$/;
  assert.match(reason(await go("build it")) ?? "", ERR);
  assert.match(reason(await go("follow design/system.md")) ?? "", ERR);
  assert.match(reason(await go("use skills/interface-design")) ?? "", ERR);
  assert.equal(await go("follow design/system.md and skills/interface-design/SKILL.md"), undefined);
  await f.tracked({ interface: "none" });
  assert.equal(await go("build it"), undefined);
});

test("15 A08: a cut-off unit is continued, not relaunched", async () => {
  const spec = "odd/tasks/x.md, T1, S1";
  const f = fx({
    cut: {
      [unitKey("worker", spec, "do it")]: { id: "w7", status: "cap-turns" },
    },
  });
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  await f.tracked();
  const r = await f.launch({ surfaces: ["src/a.ts"], spec });
  assert.equal(reason(r), "A08 Refused: this unit was cut off (run w7, cap-turns). Ask the user, then continue it with subagent_continue w7; do not relaunch it.");
  assert.equal(f.events().at(-1).guard, "A08");
  assert.equal(f.events().at(-1).detail, "cap-turns");
  assert.equal(await f.launch({ surfaces: ["src/a.ts"], spec: "odd/tasks/x.md, T2" }), undefined);
  assert.equal(reason(await f.launch({ surfaces: ["src/a.ts"], spec })), "A08 Refused: this unit was cut off (run w7, cap-turns). Ask the user, then continue it with subagent_continue w7; do not relaunch it.");
  // the unit key without a spec is the task text
  const g = fx({ cut: { [unitKey("explore", undefined, "where is x")]: { id: "w2", status: "error" } } });
  await g.g.sessionStart({}, g.ctx);
  assert.match(reason(await g.call("subagent_run", { agent: "explore", task: "where is x" })) ?? "", /run w2, error/);
  assert.equal(await g.call("subagent_run", { agent: "explore", task: "where is y" }), undefined);
});

test("16 R08: the fourth lookup in a request gets one notice; a new message resets", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  for (let i = 0; i < 3; i++) assert.equal(await f.result("read", { path: `src/f${i}.ts` }, "x"), undefined);
  const fourth = noticeText(await f.result("grep", { pattern: "x" }, "x"));
  assert.equal(fourth, `x\n${NOTICE} R08: 4 lookups, 4 bytes in this request. Decide now, or use one explorer (subagent_run agent "explore").`);
  assert.equal(await f.result("read", { path: "src/g.ts" }, "x"), undefined);
  assert.equal(f.events().filter((e) => e.guard === "R08").length, 1);
  assert.equal(f.events().find((e) => e.guard === "R08").detail, "4 lookups 4 bytes");
  f.user();
  for (let i = 0; i < 3; i++) assert.equal(await f.result("find", { path: "." }, "x"), undefined);
  assert.match(noticeText(await f.result("ls", {}, "x")) ?? "", /R08/);
});

test("17 R08: bytes count, and documents and failed calls do not", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  assert.equal(await f.result("read", { path: "src/a.ts" }, "x".repeat(40_000)), undefined);
  assert.match(noticeText(await f.result("read", { path: "src/b.ts" }, "y")) ?? "", /R08: 2 lookups, 40001 bytes/);
  const g = fx();
  await g.g.sessionStart({}, g.ctx);
  g.user();
  for (let i = 0; i < 6; i++) assert.equal(await g.result("read", { path: "odd/tasks/x.md" }, "x"), undefined);
  for (let i = 0; i < 6; i++) assert.equal(await g.result("read", { path: "bcdd/contrato.md" }, "x"), undefined);
  for (let i = 0; i < 6; i++) assert.equal(await g.result("read", { path: "src/a.ts" }, "x", { isError: true }), undefined);
});

test("18 R08: organic stops counting after a declaration; full delegation does not", async () => {
  const org = fx();
  await org.g.sessionStart({}, org.ctx);
  org.user();
  await org.declare();
  for (let i = 0; i < 8; i++) assert.equal(await org.result("read", { path: `src/f${i}.ts` }, "x"), undefined);
  const full = fx({ env: { QBIT_MODE: "full-delegation" } });
  await full.g.sessionStart({}, full.ctx);
  full.user();
  await full.declare();
  for (let i = 0; i < 3; i++) await full.result("read", { path: `src/f${i}.ts` }, "x");
  assert.match(noticeText(await full.result("read", { path: "src/z.ts" }, "x")) ?? "", /R08/);
});

test("19 R08: a shell search counts, a test run does not", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.user();
  for (const c of ["npm test", "git status", "node x.js", "make build"]) assert.equal(await f.result("bash", { command: c }, "x"), undefined, c);
  for (const c of ["grep -r x .", "rg foo", "find . -name a", "cat a.txt"]) {
    const r = await f.result("bash", { command: c }, "x");
    if (c === "cat a.txt") assert.match(noticeText(r) ?? "", /R08: 4 lookups/);
    else assert.equal(r, undefined, c);
  }
  const g = fx();
  await g.g.sessionStart({}, g.ctx);
  g.user();
  for (let i = 0; i < 3; i++) await g.result("codegraph_explore", { query: "x" }, "x");
  assert.match(noticeText(await g.result("mcp__codegraph__callers", {}, "x")) ?? "", /R08/);
});

test("20 R12: the line is min(150,000, 15% of the window)", async () => {
  const big = fx({ usage: { tokens: 150_000, contextWindow: 1_000_000 } });
  await big.g.sessionStart({}, big.ctx);
  assert.equal(noticeText(await big.result("bash", { command: "npm test" }, "ok")), `ok\n${NOTICE} R12: context at 150000 tokens. Delegate the next independent unit to a writer; do not stop the work on this account.`);
  assert.equal(big.events().find((e) => e.guard === "R12").detail, "150000");
  const under = fx({ usage: { tokens: 100_000, contextWindow: 1_000_000 } });
  await under.g.sessionStart({}, under.ctx);
  assert.equal(await under.result("bash", { command: "npm test" }, "ok"), undefined);
  const small = fx({ usage: { tokens: 30_000, contextWindow: 200_000 } });
  await small.g.sessionStart({}, small.ctx);
  assert.match(noticeText(await small.result("bash", { command: "npm test" }, "ok")) ?? "", /R12/);
  const sm2 = fx({ usage: { tokens: 29_999, contextWindow: 200_000 } });
  await sm2.g.sessionStart({}, sm2.ctx);
  assert.equal(await sm2.result("bash", { command: "npm test" }, "ok"), undefined);
});

test("21 R12: one notice, and a second after the usage fell below the line", async () => {
  const f = fx({ usage: { tokens: 160_000, contextWindow: 1_000_000 } });
  await f.g.sessionStart({}, f.ctx);
  assert.match(noticeText(await f.result("bash", { command: "x" }, "ok")) ?? "", /R12/);
  assert.equal(await f.result("bash", { command: "x" }, "ok"), undefined);
  f.usage.current = { tokens: 20_000, contextWindow: 1_000_000 };
  assert.equal(await f.result("bash", { command: "x" }, "ok"), undefined);
  f.usage.current = { tokens: 170_000, contextWindow: 1_000_000 };
  assert.match(noticeText(await f.result("bash", { command: "x" }, "ok")) ?? "", /R12/);
  assert.equal(f.events().filter((e) => e.guard === "R12").length, 2);
});

test("22 R12: missing or null usage does nothing", async () => {
  const f = fx({ usage: null });
  await f.g.sessionStart({}, f.ctx);
  assert.equal(await f.result("bash", { command: "x" }, "ok"), undefined);
  f.usage.current = { tokens: null, contextWindow: 1_000_000 } as any;
  assert.equal(await f.result("bash", { command: "x" }, "ok"), undefined);
  delete f.ctx.getContextUsage;
  assert.equal(await f.result("bash", { command: "x" }, "ok"), undefined);
});

test("23 the wave 2 notices and checks do not run in a worker; settings switch each off", async () => {
  const child = fx({ env: { QBIT_AI_CHILD: "1" }, usage: { tokens: 900_000, contextWindow: 1_000_000 } });
  await child.g.sessionStart({}, child.ctx);
  child.user();
  for (let i = 0; i < 6; i++) assert.equal(await child.result("read", { path: `src/f${i}.ts` }, "x"), undefined);
  assert.equal(await child.launch({ surfaces: ["."] }), undefined);
  const off = fx({ usage: { tokens: 900_000, contextWindow: 1_000_000 }, settings: { guards: { R08: "off", R12: "off" } } });
  await off.g.sessionStart({}, off.ctx);
  off.user();
  for (let i = 0; i < 6; i++) assert.equal(await off.result("read", { path: `src/f${i}.ts` }, "x"), undefined);
  const a08 = fx({ settings: { guards: { A08: "off", R15: "off" } }, cut: { [unitKey("explore", undefined, "q")]: { id: "w1", status: "error" } } });
  await a08.g.sessionStart({}, a08.ctx);
  assert.equal(await a08.call("subagent_run", { agent: "explore", task: "q" }), undefined);
});

test("24 a launch that A14 refuses is refused by A14 only", async () => {
  const f = fx({ guards: [A14, R09, R15, A08] });
  await f.g.sessionStart({}, f.ctx);
  f.user();
  const r = await f.launch({ surfaces: ["."] });
  assert.match(reason(r) ?? "", /^A14 Blocked: call qbit_declare/);
  assert.deepEqual(f.events().map((e) => e.guard), ["A14"]);
});

test("25 a guard that throws blocks the launch", async () => {
  const boom = { id: "R09" as const, run: () => { throw new Error("kaput"); } };
  const f = fx({ guards: [boom] });
  await f.g.sessionStart({}, f.ctx);
  assert.equal(reason(await f.launch({ surfaces: ["a"] })), "R09 qbit guard failed: kaput. The call was not run.");
});

// ---- verification findings (B1, M1, m7)

test("B1 R09 refuses control characters in agent, spec, skills and surfaces", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  const spec = "odd/tasks/x.md";
  const bad: Record<string, unknown>[] = [
    { skills: ["x\n"], surfaces: ["src/a.ts"], spec },
    { skills: ["a\0b"], surfaces: ["src/a.ts"], spec },
    { surfaces: ["src/a.ts\r"], spec },
    { surfaces: ["src/a.ts"], spec: "odd/tasks/x.md\nT1" },
    { agent: "worker\n", surfaces: ["src/a.ts"], spec },
  ];
  for (const b of bad) assert.match(reason(await f.launch(b)) ?? "", /^R09 Refused: /, JSON.stringify(b));
  for (const agent of ["explore", "verify", "review"]) {
    assert.match(reason(await f.launch({ agent, skills: ["x\ny"], spec, requested: true })) ?? "", /control character/, agent);
  }
});

test("m7 R09 refuses surfaces on .git, node_modules or ending in a space or dot", async () => {
  const f = fx();
  await f.g.sessionStart({}, f.ctx);
  f.put("odd/tasks/x.md");
  for (const s of [".git/config", "src/node_modules/x", "src/a.", "src/a ", "src/b /c.ts"]) {
    assert.match(reason(await f.launch({ surfaces: [s], spec: "odd/tasks/x.md" })) ?? "", /^R09 Refused: a writer needs narrow edit surfaces: /, s);
  }
  assert.equal(await f.launch({ surfaces: ["src/.github/x.yml", "src/a.b"], spec: "odd/tasks/x.md" }), undefined);
});

test("M1 a worker with an empty or missing surface list can write nothing, even with guards.R09 off", async () => {
  for (const settings of [undefined, { guards: { R09: "off" } }]) {
    for (const env of [
      { QBIT_AI_CHILD: "1", QBIT_AI_ROLE: "worker", QBIT_AI_SURFACES: "[]" },
      { QBIT_AI_CHILD: "1", QBIT_AI_ROLE: "worker" },
      { QBIT_AI_CHILD: "1", QBIT_AI_ROLE: "worker", QBIT_AI_SURFACES: "" },
    ]) {
      const f = fx({ env, settings });
      await f.g.sessionStart({}, f.ctx);
      for (const tool of ["write", "edit"]) {
        assert.match(reason(await f.call(tool, { path: "src/a.ts" })) ?? "", /outside this worker's allowed edit surfaces/, JSON.stringify([env, settings, tool]));
      }
    }
  }
  // a listed surface still holds with R09 off
  const c = fx({ env: { QBIT_AI_CHILD: "1", QBIT_AI_ROLE: "worker", QBIT_AI_SURFACES: '["src/**"]' }, settings: { guards: { R09: "off" } } });
  await c.g.sessionStart({}, c.ctx);
  assert.equal(await c.call("write", { path: "src/a.ts" }), undefined);
  assert.match(reason(await c.call("write", { path: "lib/a.ts" })) ?? "", /outside/);
  // a child that is not a worker and has no variable: no check
  const v = fx({ env: { QBIT_AI_CHILD: "1", QBIT_AI_ROLE: "verify" } });
  await v.g.sessionStart({}, v.ctx);
  assert.equal(await v.call("write", { path: "anything.ts" }), undefined);
});
