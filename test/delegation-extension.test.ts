// R45 and the wiring of the delegation extension (docs/build/delegation/01-runner.md sections 1 and 8, 02-wave2-guards.md section 2).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import qbitCore from "../extensions/qbit-core.ts";
import { registerDelegation } from "../extensions/delegation/register.ts";
import type { Child, ChildSpec } from "../extensions/delegation/process.ts";

type Handler = (event: any, ctx: any) => unknown;

function loadCore(env: Record<string, string | undefined>) {
  const handlers = new Map<string, Handler>();
  const previous = { ...process.env };
  Object.assign(process.env, env);
  for (const k of Object.keys(env)) if (env[k] === undefined) delete process.env[k];
  try {
    qbitCore({ on: (name: string, h: Handler) => handlers.set(name, h) } as any);
  } finally {
    process.env = previous;
  }
  return handlers.get("before_agent_start")!;
}

const ctx = { hasUI: false, ui: { notify: () => {} } };

test("R45-1 a worker process gets no core, no mode paragraph and no status paragraph", async () => {
  const handler = loadCore({ QBIT_AI_CHILD: "1", QBIT_MODE: "full-delegation" });
  const options: { appendSystemPrompt?: string } = {};
  await handler({ systemPromptOptions: options }, ctx);
  assert.equal(options.appendSystemPrompt, undefined);
  const primary = loadCore({ QBIT_AI_CHILD: undefined, QBIT_MODE: "full-delegation" });
  const p: { appendSystemPrompt?: string } = {};
  await primary({ systemPromptOptions: p }, ctx);
  assert.match(p.appendSystemPrompt ?? "", /^# qbit-ai core/);
  assert.match(p.appendSystemPrompt ?? "", /Mode: full delegation\./);
});

test("R45-2 guards.R45 off in the home settings lets a worker receive the core", async () => {
  const home = mkdtempSync(join(tmpdir(), "qbit-r45-"));
  writeFileSync(join(home, "settings.json"), JSON.stringify({ guards: { R45: "off" } }));
  const handler = loadCore({ QBIT_AI_CHILD: "1", QBIT_HOME: home });
  const options: { appendSystemPrompt?: string } = {};
  await handler({ systemPromptOptions: options }, ctx);
  assert.match(options.appendSystemPrompt ?? "", /^# qbit-ai core/);
  // a project file cannot switch it off (home file only)
  const other = mkdtempSync(join(tmpdir(), "qbit-r45b-"));
  const h2 = loadCore({ QBIT_AI_CHILD: "1", QBIT_HOME: other });
  const o2: { appendSystemPrompt?: string } = {};
  await h2({ systemPromptOptions: o2 }, ctx);
  assert.equal(o2.appendSystemPrompt, undefined);
});

class OneShot implements Child {
  out: (s: string) => void = () => {};
  done: (c: number | null) => void = () => {};
  spec: ChildSpec;
  constructor(spec: ChildSpec) {
    this.spec = spec;
    queueMicrotask(() => {
      const dir = spec.args[spec.args.indexOf("--session-dir") + 1];
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "s.jsonl"), "{}\n");
      this.out('{"type":"turn_start"}\n');
      this.out(JSON.stringify({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text: "Result: 42" }], stopReason: "stop" } }) + "\n");
      this.out('{"type":"agent_settled","aborted":false}\n');
      this.done(0);
    });
  }
  onStdout(cb: (s: string) => void) { this.out = cb; }
  onStderr() {}
  onExit(cb: (c: number | null) => void) { this.done = cb; }
  kill() {}
}

function fakePi() {
  const tools = new Map<string, any>();
  return { tools, pi: { registerTool: (t: any) => tools.set(t.name, t) } as any };
}

test("D-1 the five tools are registered; a worker registers none", () => {
  const { tools, pi } = fakePi();
  registerDelegation(pi, { env: {}, home: tmpdir(), spawn: (s) => new OneShot(s) });
  assert.deepEqual([...tools.keys()].sort(), ["subagent_cancel", "subagent_continue", "subagent_result", "subagent_run", "subagent_status"]);
  const child = fakePi();
  registerDelegation(child.pi, { env: { QBIT_AI_CHILD: "1" }, home: tmpdir(), spawn: (s) => new OneShot(s) });
  assert.equal(child.tools.size, 0);
});

test("D-2 subagent_run returns the child's answer as the tool result", async () => {
  const home = mkdtempSync(join(tmpdir(), "qbit-d2-"));
  const { tools, pi } = fakePi();
  const specs: ChildSpec[] = [];
  registerDelegation(pi, { env: { PI_CODING_AGENT_DIR: home }, home, spawn: (s) => (specs.push(s), new OneShot(s)) });
  const cwd = mkdtempSync(join(tmpdir(), "qbit-d2p-"));
  const run = tools.get("subagent_run");
  const out = await run.execute("id", { agent: "explore", task: "what is the answer" }, undefined, undefined, { cwd });
  assert.equal(out.isError, undefined);
  assert.match(out.content[0].text, /^subagent \S+ explore done; turns 1; session /);
  assert.match(out.content[0].text, /Result: 42/);
  assert.equal(specs[0].env.QBIT_AI_CHILD, "1");
  assert.equal(specs[0].cwd, cwd);
  const bad = await run.execute("id", { agent: "nope", task: "x" }, undefined, undefined, { cwd });
  assert.equal(bad.isError, true);
  const status = await tools.get("subagent_status").execute("id", {}, undefined, undefined, { cwd });
  assert.match(status.content[0].text, /explore done/);
  const res = await tools.get("subagent_result").execute("id", { id: "nope" }, undefined, undefined, { cwd });
  assert.equal(res.isError, true);
  const role = readFileSync(join(home, "workers", out.details.id, "role.md"), "utf8");
  assert.doesNotMatch(role, /qbit-ai core|full delegation|Level/i);
});

test("D-3 the package lists the extension", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(pkg.pi.extensions.includes("./extensions/qbit-delegation.ts"));
});

test("D-4 `writer`, the name in the core table, is the worker for the guards and the runner", async () => {
  const { createGuards } = await import("../extensions/guards/runner.ts");
  const { A14 } = await import("../extensions/guards/a14.ts");
  const base = mkdtempSync(join(tmpdir(), "qbit-d4-"));
  const g = createGuards({ guards: [A14], env: { QBIT_HOME: join(base, "h") }, userHome: base, git: () => undefined });
  const ctx: any = { cwd: base, hasUI: true, ui: { notify() {}, confirm: async () => true }, sessionManager: { getSessionId: () => "s", getBranch: () => [] } };
  g.input({ source: "interactive" });
  const r: any = await g.toolCall({ toolName: "subagent_run", toolCallId: "c", input: { agent: "writer", task: "x" } }, ctx);
  assert.match(r.reason, /^Blocked: call qbit_declare/);
  const home = mkdtempSync(join(tmpdir(), "qbit-d4h-"));
  const { tools, pi } = fakePi();
  registerDelegation(pi, { env: {}, home, spawn: (s) => new OneShot(s) });
  const out = await tools.get("subagent_run").execute("id", { agent: "writer", task: "x", surfaces: ["a"] }, undefined, undefined, { cwd: home });
  assert.match(out.content[0].text, /^subagent [^ ]+ worker done/);
  const core = readFileSync(new URL("../rules/core.md", import.meta.url), "utf8");
  assert.match(core, /subagent_run writer/);
});

test("M2 session_shutdown kills every live worker", async () => {
  const handlers = new Map<string, any>();
  const tools = new Map<string, any>();
  const pi = { registerTool: (t: any) => tools.set(t.name, t), on: (n: string, h: any) => handlers.set(n, h) } as any;
  const kills: number[] = [];
  const home = mkdtempSync(join(tmpdir(), "qbit-m2-"));
  registerDelegation(pi, {
    env: {},
    home,
    spawn: () => {
      let exit: (c: number | null) => void = () => {};
      return { onStdout() {}, onStderr() {}, onExit: (cb: any) => (exit = cb), kill: () => (kills.push(1), exit(null)) } as any;
    },
  });
  assert.equal(typeof handlers.get("session_shutdown"), "function");
  const cwd = mkdtempSync(join(tmpdir(), "qbit-m2p-"));
  await tools.get("subagent_run").execute("i", { agent: "explore", task: "t", background: true }, undefined, undefined, { cwd });
  await handlers.get("session_shutdown")({ reason: "quit" }, {});
  assert.equal(kills.length, 1);
});
