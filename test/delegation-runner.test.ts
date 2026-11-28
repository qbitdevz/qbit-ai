// docs/build/delegation/01-runner.md section 8. The spawn, clock and timers are injected: no model is started.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { loadDelegationConfig } from "../extensions/delegation/config.ts";
import { buildBrief, clipReport } from "../extensions/delegation/brief.ts";
import { createReducer } from "../extensions/delegation/events.ts";
import { lineSplitter, spawnChild, type Child, type ChildSpec, type SpawnFn } from "../extensions/delegation/process.ts";
import { buildChildArgs, buildChildEnv, createRunner } from "../extensions/delegation/runner.ts";
import { ROLE_DEFS } from "../extensions/delegation/roles.ts";
import { unitKey } from "../extensions/delegation/unit.ts";

class FakeChild implements Child {
  out: (s: string) => void = () => {};
  err: (s: string) => void = () => {};
  done: (code: number | null) => void = () => {};
  killed = 0;
  exited = false;
  spec: ChildSpec;
  constructor(spec: ChildSpec) {
    this.spec = spec;
  }
  onStdout(cb: (s: string) => void) { this.out = cb; }
  onStderr(cb: (s: string) => void) { this.err = cb; }
  onExit(cb: (code: number | null) => void) { this.done = cb; }
  kill() {
    this.killed++;
    queueMicrotask(() => this.exit(null));
  }
  emit(ev: Record<string, unknown>) { this.out(JSON.stringify(ev) + "\n"); }
  exit(code: number | null) {
    if (this.exited) return;
    this.exited = true;
    this.done(code);
  }
  /** Pretend Pi wrote its session file into --session-dir. */
  session() {
    const dir = this.spec.args[this.spec.args.indexOf("--session-dir") + 1];
    mkdirSync(dir, { recursive: true });
    const file = join(dir, "2026-11-28_s.jsonl");
    writeFileSync(file, "{}\n");
    return file;
  }
  turn(text?: string) {
    this.emit({ type: "turn_start" });
    if (text !== undefined) this.emit({ type: "message_end", message: { role: "assistant", content: [{ type: "text", text }], stopReason: "stop" } });
    this.emit({ type: "turn_end" });
  }
  settle(text = "done") {
    this.session();
    this.turn(text);
    this.emit({ type: "agent_settled", aborted: false });
    this.exit(0);
  }
}

function fixture(config?: unknown, env: Record<string, string | undefined> = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-del-"));
  const home = join(base, "home");
  mkdirSync(home, { recursive: true });
  if (config !== undefined) writeFileSync(join(home, "settings.json"), JSON.stringify({ delegation: config }));
  const children: FakeChild[] = [];
  const spawn: SpawnFn = (spec) => {
    const c = new FakeChild(spec);
    children.push(c);
    return c;
  };
  const clock = { t: 1_000_000 };
  const ticks: (() => void)[] = [];
  let n = 0;
  const runner = createRunner({
    spawn,
    home,
    packageRoot: join(base, "pkg"),
    config: loadDelegationConfig(join(home, "settings.json")),
    env: { PI_CODING_AGENT_DIR: home, ...env },
    now: () => clock.t,
    timers: { setInterval: (fn) => (ticks.push(fn), ticks.length), clearInterval: () => {} },
    newId: () => `w${++n}`,
  });
  const tick = (ms: number) => {
    clock.t += ms;
    for (const f of [...ticks]) f();
  };
  const cwd = join(base, "project");
  mkdirSync(cwd, { recursive: true });
  const run = (over: Record<string, unknown> = {}) =>
    runner.run({ agent: "worker", task: "do it", spec: "odd/tasks/x.md, T1, S1", surfaces: ["src/a.ts"], cwd, ...over } as any);
  return { base, home, cwd, runner, children, clock, tick, run };
}

test("1 child arguments per role", () => {
  const cfg = loadDelegationConfig(join(tmpdir(), "does-not-exist.json"));
  const args = (role: any, over: Record<string, unknown> = {}) =>
    buildChildArgs({ role, model: cfg.models[role as keyof typeof cfg.models], sessionDir: "S", roleFile: "R", packageRoot: "P", skills: [], ...over } as any);
  const w = args("worker");
  assert.deepEqual(w.slice(0, 2), ["--mode", "json"]);
  assert.equal(w[w.indexOf("--model") + 1], "claude-sonnet-5-5");
  assert.equal(w[w.indexOf("--tools") + 1], "read,grep,find,ls,edit,write,bash");
  assert.equal(w[w.indexOf("--session-dir") + 1], "S");
  assert.equal(w[w.indexOf("-e") + 1], "P");
  assert.equal(w[w.indexOf("--append-system-prompt") + 1], "R");
  assert.ok(w.includes("--no-skills"));
  assert.ok(!w.includes("--no-context-files"));
  assert.equal(w.at(-1), "Carry out the task above.");
  assert.ok(args("explore").includes("--no-context-files"));
  assert.ok(args("review").includes("--no-context-files"));
  assert.ok(!args("verify").includes("--no-context-files"));
  assert.equal(args("explore")[args("explore").indexOf("--tools") + 1], "read,grep,find,ls");
  assert.ok(!args("worker", { model: "inherit" }).includes("--model"));
  const s = args("worker", { skills: ["/x/skill"] });
  assert.equal(s[s.indexOf("--skill") + 1], "/x/skill");
  const c = args("worker", { continueSession: "F" });
  assert.equal(c[c.indexOf("--session") + 1], "F");
});

test("2 child environment", () => {
  const e = buildChildEnv({ A: "1", QBIT_AI_CHILD: undefined }, { role: "worker", id: "w1", surfaces: ["src/**"] });
  assert.equal(e.QBIT_AI_CHILD, "1");
  assert.equal(e.QBIT_AI_ROLE, "worker");
  assert.equal(e.QBIT_AI_RUN, "w1");
  assert.deepEqual(JSON.parse(e.QBIT_AI_SURFACES!), ["src/**"]);
  assert.equal(e.A, "1");
  const v = buildChildEnv({ QBIT_AI_SURFACES: "stale" }, { role: "verify", id: "w2" });
  assert.equal(v.QBIT_AI_SURFACES, undefined);
});

test("3 the brief order and the task cap", async () => {
  const b = buildBrief({ role: "worker", task: "T", spec: "odd/tasks/x.md, T1", surfaces: ["a", "b/**"] });
  assert.ok(b.indexOf("Task: T") < b.indexOf("Spec: odd/tasks/x.md, T1"));
  assert.ok(b.indexOf("Spec:") < b.indexOf("Allowed edit surfaces:"));
  assert.match(b, /- a\n- b\/\*\*/);
  assert.match(buildBrief({ role: "verify", task: "T" }), /Allowed edit surfaces:\nnone, read only/);
  assert.ok(b.endsWith("\n\n"));
  const f = fixture();
  const r = await f.run({ task: "x".repeat(8001) });
  assert.equal(r.refused, true);
  assert.match(r.text, /at most 8,000 bytes/);
  assert.equal(f.children.length, 0);
});

test("4 a child that settles is done and returns its last answer", async () => {
  const f = fixture();
  const p = f.run();
  assert.equal(f.children.length, 1);
  const c = f.children[0];
  assert.equal(c.spec.env.QBIT_AI_CHILD, "1");
  assert.match(c.spec.stdin, /^Task: do it/);
  c.turn("first");
  c.settle("Result: ok");
  const r = await p;
  assert.equal(r.status, "done");
  assert.equal(r.turns, 2);
  assert.match(r.text, /^subagent w1 worker done; turns 2; session /);
  assert.match(r.text, /Result: ok/);
  assert.ok(!/Cut off/.test(r.text));
});

test("5 a long report is cut at 2,000 bytes, not characters", () => {
  assert.equal(clipReport("a".repeat(2000)), "a".repeat(2000));
  const cut = clipReport("a".repeat(2001));
  assert.ok(cut.endsWith("[cut at 2000 bytes]"));
  const bytes = clipReport("é".repeat(1500));
  assert.ok(Buffer.byteLength(bytes.replace(/\n?\[cut at 2000 bytes\]$/, "")) <= 2000);
  assert.ok(bytes.endsWith("[cut at 2000 bytes]"));
});

test("6 a turn beyond the cap stops the worker: cap-turns, session kept", async () => {
  const f = fixture({ caps: { worker: { turns: 2 } } });
  const p = f.run();
  const c = f.children[0];
  c.session();
  c.turn();
  c.turn();
  assert.equal(c.killed, 0);
  c.emit({ type: "turn_start" });
  const r = await p;
  assert.equal(c.killed, 1);
  assert.equal(r.status, "cap-turns");
  assert.ok(r.session && existsSync(r.session));
  assert.match(r.text, /Cut off: ask the user .*subagent_continue w1/);
});

test("7 silence stops the worker; a running tool triples the limit", async () => {
  const f = fixture({ caps: { worker: { silentMinutes: 2 } } });
  const p = f.run();
  const c = f.children[0];
  c.session();
  f.tick(119_000);
  assert.equal(c.killed, 0);
  f.tick(2_000);
  const r = await p;
  assert.equal(r.status, "cap-silent");
  assert.equal(c.killed, 1);

  const g = fixture({ caps: { worker: { silentMinutes: 2 } } });
  const p2 = g.run();
  const d = g.children[0];
  d.emit({ type: "tool_execution_start", toolName: "bash", args: { command: "npm test" } });
  g.tick(5 * 60_000);
  assert.equal(d.killed, 0, "a tool is running");
  g.tick(2 * 60_000);
  assert.equal(d.killed, 1);
  assert.equal((await p2).status, "cap-silent");
});

test("8 write and edit calls are listed as touched; read is not", async () => {
  const f = fixture();
  const p = f.run();
  const c = f.children[0];
  c.emit({ type: "tool_execution_start", toolName: "write", args: { path: "src/a.ts" } });
  c.emit({ type: "tool_execution_end", toolName: "write" });
  c.emit({ type: "tool_execution_start", toolName: "edit", args: { file_path: "src/b.ts" } });
  c.emit({ type: "tool_execution_end", toolName: "edit" });
  c.emit({ type: "tool_execution_start", toolName: "read", args: { path: "src/c.ts" } });
  c.settle();
  const r = await p;
  assert.deepEqual(r.touched, ["src/a.ts", "src/b.ts"]);
  assert.match(r.text, /Touched \(write\/edit calls seen\): src\/a\.ts, src\/b\.ts/);
});

test("9 a failed exit and a provider error are error, with the message", async () => {
  const f = fixture();
  const p = f.run();
  f.children[0].err("boom: bad flag\n");
  f.children[0].exit(2);
  const r = await p;
  assert.equal(r.status, "error");
  assert.match(r.text, /boom: bad flag/);
  assert.match(r.text, /no session file/);

  const g = fixture();
  const p2 = g.run();
  const d = g.children[0];
  d.session();
  d.emit({ type: "turn_start" });
  d.emit({ type: "message_end", message: { role: "assistant", content: [], stopReason: "error", errorMessage: "quota exhausted" } });
  d.emit({ type: "agent_settled", aborted: false });
  d.exit(0);
  const r2 = await p2;
  assert.equal(r2.status, "error");
  assert.match(r2.text, /quota exhausted/);
  assert.match(r2.text, /subagent_continue w1/);
});

test("10 a third run while two run is refused; after one ends it is accepted", async () => {
  const f = fixture();
  const a = f.run({ surfaces: ["a"] });
  const b = f.run({ surfaces: ["b"] });
  const third = await f.run({ surfaces: ["c"] });
  assert.equal(third.refused, true);
  assert.equal(third.text, "Refused: 2 workers are already running (w1, w2). Wait for one to finish or cancel it.");
  f.children[0].settle();
  await a;
  const d = f.run({ surfaces: ["c"] });
  assert.equal(f.children.length, 3);
  f.children[1].settle();
  f.children[2].settle();
  await Promise.all([b, d]);
});

test("11 continue reuses the session; refused for done or running runs", async () => {
  const f = fixture({ caps: { worker: { turns: 1 } } });
  const p = f.run();
  const c = f.children[0];
  const file = c.session();
  c.turn();
  c.emit({ type: "turn_start" });
  const cut = await p;
  assert.equal(cut.status, "cap-turns");
  const q = f.runner.continue({ id: "w1", cwd: f.cwd });
  const k = f.children[1];
  assert.equal(k.spec.args[k.spec.args.indexOf("--session") + 1], file);
  assert.match(k.spec.stdin, /do not repeat completed steps/);
  assert.match((await f.runner.continue({ id: "w1", cwd: f.cwd })).text, /running/);
  k.settle("finished");
  const r = await q;
  assert.equal(r.status, "done");
  assert.equal(r.id, "w1");
  const again = await f.runner.continue({ id: "w1", cwd: f.cwd });
  assert.equal(again.refused, true);
  assert.match(again.text, /done/);
  assert.equal((await f.runner.continue({ id: "nope", cwd: f.cwd })).refused, true);
});

test("11b continue names the files the unit touched", async () => {
  const f = fixture({ caps: { worker: { turns: 1 } } });
  const p = f.run();
  const c = f.children[0];
  c.session();
  c.turn();
  c.emit({ type: "tool_execution_start", toolName: "write", args: { path: "src/a.ts" } });
  c.emit({ type: "turn_start" });
  await p;
  const q = f.runner.continue({ id: "w1", cwd: f.cwd });
  assert.match(f.children[1].spec.stdin, /Re-read these files first: src\/a\.ts/);
  f.children[1].settle();
  await q;
});

test("12 cancel and the abort signal stop a run", async () => {
  const f = fixture();
  const p = f.run();
  f.children[0].session();
  assert.match(f.runner.cancel("w1").text, /cancel/);
  const r = await p;
  assert.equal(r.status, "cancelled");
  assert.equal(f.runner.cancel("w1").refused, true);

  const g = fixture();
  const ac = new AbortController();
  const p2 = g.run({ signal: ac.signal });
  g.children[0].session();
  ac.abort();
  assert.equal((await p2).status, "cancelled");
});

test("13 run.json is written and a new runner finds the cut-off unit", async () => {
  const f = fixture({ caps: { worker: { turns: 1 } } });
  const p = f.run();
  const c = f.children[0];
  c.session();
  c.turn();
  c.emit({ type: "turn_start" });
  await p;
  const rec = JSON.parse(readFileSync(join(f.home, "workers", "w1", "run.json"), "utf8"));
  assert.equal(rec.status, "cap-turns");
  assert.equal(rec.unit, unitKey("worker", "odd/tasks/x.md, T1, S1", "do it"));
  const again = createRunner({
    spawn: () => assert.fail("no spawn"),
    home: f.home,
    packageRoot: "P",
    config: loadDelegationConfig(join(f.home, "settings.json")),
    env: {},
    now: () => f.clock.t, // the record was written under the fixture's clock: it is not 30 days old
  });
  const hit = again.continuable(unitKey("worker", "odd/tasks/x.md, T1, S1", "do it"), f.cwd);
  assert.equal(hit?.id, "w1");
  assert.equal(again.continuable(unitKey("worker", "other", "x"), f.cwd), undefined);
  assert.equal(again.continuable(unitKey("worker", "odd/tasks/x.md, T1, S1", "do it"), join(f.base, "elsewhere")), undefined);
});

test("14 bad agent refused; settings override defaults; wrong types are ignored", async () => {
  const f = fixture();
  const r = await f.run({ agent: "scout" });
  assert.equal(r.refused, true);
  assert.match(r.text, /explore, worker, verify, review/);
  const cfg = loadDelegationConfig(
    join(
      fixture({
        models: { worker: "x/y", explore: 5 },
        caps: { worker: { turns: "ten", silentMinutes: 3 }, verify: { turns: 7 } },
        maxParallel: 1,
      }).home,
      "settings.json",
    ),
  );
  assert.equal(cfg.models.worker, "x/y");
  assert.equal(cfg.models.explore, "claude-haiku-5-5");
  assert.equal(cfg.caps.worker.turns, 40);
  assert.equal(cfg.caps.worker.silentMinutes, 3);
  assert.equal(cfg.caps.verify.turns, 7);
  assert.equal(cfg.maxParallel, 1);
  assert.equal(loadDelegationConfig(join(tmpdir(), "nope.json")).maxParallel, 2);
  assert.equal(ROLE_DEFS.verify.defaultModel, "claude-opus-5-5");
});

test("15 reducer reads events; the line splitter frames on LF only", () => {
  const r = createReducer();
  r.feed(JSON.stringify({ type: "session", id: "abc" }));
  r.feed("not json");
  r.feed(JSON.stringify({ type: "turn_start" }));
  assert.equal(r.state.turns, 1);
  assert.equal(r.state.sessionId, "abc");
  const lines: string[] = [];
  const s = lineSplitter((l) => lines.push(l));
  s.push('{"a":"x ');
  s.push('y"}\r\n{"b":1}');
  s.push('\n{"c":');
  s.push("2}");
  s.end();
  assert.deepEqual(lines, ['{"a":"x y"}', '{"b":1}', '{"c":2}']);
  const u: string[] = [];
  const t = lineSplitter((l) => u.push(l));
  t.push('{"s":"a b"}\n');
  assert.deepEqual(u, ['{"s":"a b"}']);
});

test("16 the real spawn reads LF-framed lines from a stand-in pi on PATH", async () => {
  const dir = mkdtempSync(join(tmpdir(), "qbit-spawn-"));
  const script = join(dir, "echo.mjs");
  writeFileSync(
    script,
    'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{process.stdout.write(JSON.stringify({type:"echo",got:s,child:process.env.QBIT_AI_CHILD,args:process.argv.slice(2)})+"\\n");process.stdout.write("{\\"type\\":\\"p");setTimeout(()=>{process.stdout.write("art\\"}\\n");},20);});',
  );
  // a stand-in `pi`: a .cmd shim on Windows (the real one is), a shell script elsewhere
  if (process.platform === "win32") writeFileSync(join(dir, "pi.cmd"), "@echo off\r\nnode \"%~dp0echo.mjs\" %*\r\n");
  else {
    writeFileSync(join(dir, "pi"), `#!/bin/sh\nexec node "${dir}/echo.mjs" "$@"\n`);
    chmodSync(join(dir, "pi"), 0o755);
  }
  const env = { ...process.env, QBIT_AI_CHILD: "1" } as Record<string, string | undefined>;
  const pathKey = Object.keys(env).find((k) => k.toLowerCase() === "path") ?? "PATH";
  env[pathKey] = dir + delimiter + (env[pathKey] ?? "");
  const lines: string[] = [];
  const child = spawnChild({ command: "pi", args: ["--mode", "json", "Carry out the task above."], env, cwd: dir, stdin: "hello\n\n" });
  const split = lineSplitter((l) => lines.push(l));
  child.onStdout((c) => split.push(c));
  const code = await new Promise<number | null>((res) => child.onExit(res));
  split.end();
  assert.equal(code, 0);
  assert.deepEqual(lines.map((l) => JSON.parse(l).type), ["echo", "part"]);
  assert.equal(JSON.parse(lines[0]).got, "hello\n\n");
  assert.equal(JSON.parse(lines[0]).child, "1");
  assert.deepEqual(JSON.parse(lines[0]).args, ["--mode", "json", "Carry out the task above."]);
});

test("17 status lists runs and one run; result repeats a report; background returns an id", async () => {
  const f = fixture();
  const started = await f.run({ background: true });
  assert.equal(started.status, "running");
  assert.match(started.text, /subagent w1 worker started/);
  assert.match(f.runner.status({}).text, /w1 worker running/);
  assert.match(f.runner.result("w1").text, /still running/);
  f.children[0].settle("Result: all good");
  await new Promise((r) => setImmediate(r));
  assert.match(f.runner.result("w1").text, /Result: all good/);
  assert.match(f.runner.status({ id: "w1" }).text, /w1 worker done/);
  assert.equal(f.runner.result("zz").refused, true);
});

// ---- verification findings (B1, M1, M2, m2, m5, m6, m7, m9)

const fakeCred = () => ["sk", "ant", "x".repeat(12)].join("-");

test("B1 -e <package root> comes before every model-influenced argument", () => {
  const w = buildChildArgs({ role: "worker", model: "m", sessionDir: "S", roleFile: "R", packageRoot: "P", skills: ["a", "b"], continueSession: "F" } as any);
  const e = w.indexOf("-e");
  assert.equal(w[e + 1], "P");
  assert.ok(e < w.indexOf("--skill"));
  assert.ok(e < w.indexOf("--session"));
  assert.ok(e < w.indexOf("--session-dir"));
});

test("B1 the runner refuses control characters in skills, spec and surfaces, and starts nothing", async () => {
  const f = fixture();
  for (const over of [
    { skills: ["x\n"] },
    { skills: ["ok", "a\rb"] },
    { skills: ["a\0b"] },
    { spec: "odd/tasks/x.md\nT1" },
    { surfaces: ["src/a.ts\n"] },
    { surfaces: ["src/\0a.ts"] },
  ]) {
    const r = await f.run(over);
    assert.equal(r.refused, true, JSON.stringify(over));
    assert.match(r.text, /control character/);
  }
  assert.equal(f.children.length, 0);
});

test("M1 a worker without surfaces gets an explicit empty list; other roles get none", () => {
  for (const surfaces of [undefined, []]) {
    const e = buildChildEnv({ QBIT_AI_SURFACES: "stale" }, { role: "worker", id: "w1", surfaces });
    assert.equal(e.QBIT_AI_SURFACES, "[]");
  }
  assert.equal(buildChildEnv({}, { role: "review", id: "w2", surfaces: ["a"] }).QBIT_AI_SURFACES, undefined);
});

test("m2 the child receives the parsed relative surface, also for an absolute one inside the project", async () => {
  const f = fixture();
  const abs = join(f.cwd, "src", "deep", "a.ts");
  void f.run({ surfaces: [abs, "./lib/**"] });
  const env = f.children[0].spec.env;
  assert.deepEqual(JSON.parse(env.QBIT_AI_SURFACES!), ["src/deep/a.ts", "lib/**"]);
  f.children[0].settle();
});

test("m7 surfaces on .git, node_modules or ending in a space or dot are refused", async () => {
  const f = fixture();
  for (const s of [".git/hooks/x", "src/.GIT/config", "node_modules/x", "a/node_modules", "src/a. ", "src/a.", "src/dir /f.ts"]) {
    const r = await f.run({ surfaces: [s] });
    assert.equal(r.refused, true, s);
  }
  assert.equal(f.children.length, 0);
});

test("m5 a synchronous spawn failure finishes the record as error", async () => {
  const f = fixture();
  const base = f.runner;
  const home = f.home;
  const runner = createRunner({
    spawn: () => {
      throw new Error("spawn exploded");
    },
    home,
    packageRoot: "P",
    config: loadDelegationConfig(join(home, "settings.json")),
    env: {},
    newId: () => "wS",
  });
  const r = await runner.run({ agent: "worker", task: "t", spec: "odd/tasks/x.md", surfaces: ["a"], cwd: f.cwd } as any);
  assert.equal(r.status, "error");
  assert.match(r.text, /spawn exploded/);
  assert.equal(runner.running().length, 0);
  assert.equal(JSON.parse(readFileSync(join(home, "workers", "wS", "run.json"), "utf8")).status, "error");
  const bg = await runner.run({ agent: "worker", task: "t", spec: "odd/tasks/x.md", surfaces: ["a"], cwd: f.cwd, background: true } as any);
  assert.equal(bg.status, "error");
  void base;
});

test("m6 the Touched list in the result is capped at 20 paths plus a count", async () => {
  const f = fixture();
  const p = f.run();
  const c = f.children[0];
  c.emit({ type: "turn_start" });
  for (let i = 0; i < 30; i++) c.emit({ type: "tool_execution_start", toolName: "write", args: { path: `src/f${i}.ts` } });
  c.settle("ok");
  const r = await p;
  const line = r.text.split("\n").find((l) => l.startsWith("Touched"))!;
  assert.ok(line.includes("src/f19.ts"));
  assert.ok(!line.includes("src/f20.ts"));
  assert.match(line, /and 10 more/);
  assert.ok((r.touched ?? []).length <= 20);
});

test("M2 killAll stops every live worker", async () => {
  const f = fixture({ maxParallel: 2 });
  const a = f.run({ surfaces: ["a"] });
  const b = f.run({ surfaces: ["b"] });
  assert.equal(f.children.length, 2);
  f.runner.killAll();
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(ra.status, "cancelled");
  assert.equal(rb.status, "cancelled");
  assert.deepEqual(f.children.map((c) => c.killed), [1, 1]);
});

function orphanHome(status: string, pid: number | undefined, extra: Record<string, unknown> = {}) {
  const f = fixture();
  const dir = join(f.home, "workers", "wOld");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "run.json"),
    JSON.stringify({ id: "wOld", agent: "worker", unit: "u", cwd: f.cwd, surfaces: [], skills: [], model: "m", status, turns: 0, touched: [], startedAt: 1, continuations: 0, pid, parentPid: 9001, ...extra }),
  );
  return f;
}
/** A process layer for the sweep: parent 9001 is dead unless `alive` says otherwise. */
function fakeProc(over: Record<string, any> = {}) {
  const killed: number[] = [];
  const lookups: number[][] = [];
  const proc = {
    alive: (_pid: number) => false,
    commandLines: async (pids: number[]) => {
      lookups.push(pids);
      return new Map<number, string>();
    },
    kill: (pid: number) => {
      killed.push(pid);
    },
    ...over,
  };
  return { proc, killed, lookups };
}
const withProc = (f: ReturnType<typeof fixture>, proc: any, extra: Record<string, unknown> = {}) =>
  createRunner({ spawn: () => { throw new Error("no"); }, home: f.home, packageRoot: "P", config: loadDelegationConfig(join(f.home, "settings.json")), env: {}, proc, ...extra });

test("M2 startup kills a still-running orphan only when its command line is the one the record started", async () => {
  const cmd = `node pi --mode json --session-dir ${join("x", "workers", "wOld", "session")}`;
  const a = fakeProc({ commandLines: async () => new Map([[4242, cmd]]) });
  const ok = withProc(orphanHome("running", 4242), a.proc);
  await ok.swept;
  assert.deepEqual(a.killed, [4242]);
  const rec = ok.records().find((r) => r.id === "wOld")!;
  assert.equal(rec.status, "error");
  assert.match(rec.error ?? "", /ended while it ran/);
  assert.match(rec.error ?? "", /its process was stopped/);

  const b = fakeProc({ commandLines: async () => new Map([[4242, "chrome.exe --foo"]]) });
  const other = withProc(orphanHome("running", 4242), b.proc);
  await other.swept;
  assert.deepEqual(b.killed, []);
  assert.equal(other.records().find((r) => r.id === "wOld")!.status, "error");

  const c = fakeProc();
  const gone = withProc(orphanHome("running", 4242), c.proc);
  await gone.swept;
  assert.deepEqual(c.killed, []);
  assert.equal(gone.records().find((r) => r.id === "wOld")!.status, "error");

  const d = fakeProc({ commandLines: async () => new Map([[4242, cmd]]) });
  await withProc(orphanHome("done", 4242), d.proc).swept;
  assert.deepEqual(d.killed, []);
  assert.deepEqual(d.lookups, []);
});

test("R3-startup-sweep two runners on one home: the second never touches the live first session's workers", async () => {
  const f = fixture();
  const alive = new Set([111, 222]);
  const cmd = (id: string) => `node pi --mode json --session-dir ${join("x", "workers", id, "session")}`;
  const a = fakeProc({ alive: (p: number) => alive.has(p), commandLines: async () => new Map([[777, cmd("wA")]]) });
  const spawn: SpawnFn = (spec) => Object.assign(new FakeChild(spec), { pid: 777 });
  const mk = (parentPid: number, spawnFn: SpawnFn, newId: () => string) =>
    createRunner({ spawn: spawnFn, home: f.home, packageRoot: "P", config: loadDelegationConfig(join(f.home, "settings.json")), env: {}, proc: a.proc, parentPid, newId, timers: { setInterval: () => 1, clearInterval() {} } });
  const first = mk(111, spawn, () => "wA");
  void first.run({ agent: "worker", task: "t", spec: "s", surfaces: ["a"], cwd: f.cwd, session: "pi-session-1" } as any);
  const onDisk = () => JSON.parse(readFileSync(join(f.home, "workers", "wA", "run.json"), "utf8"));
  assert.equal(onDisk().status, "running");
  assert.equal(onDisk().parentPid, 111);
  assert.equal(onDisk().parentSession, "pi-session-1");

  const second = mk(222, () => { throw new Error("no"); }, () => "wB");
  await second.swept;
  assert.deepEqual(a.killed, [], "a live parent's worker is not killed");
  assert.deepEqual(a.lookups, [], "and its process is not even looked up");
  assert.equal(onDisk().status, "running", "and its record is not rewritten");
  assert.equal(second.records().some((r) => r.id === "wA"), false);

  // the first session dies: now the record is an orphan
  alive.delete(111);
  const third = mk(222, () => { throw new Error("no"); }, () => "wC");
  await third.swept;
  assert.deepEqual(a.killed, [777]);
  assert.equal(onDisk().status, "error");
  assert.equal(third.records().find((r) => r.id === "wA")?.status, "error");
});

test("R4-001 the sweep is asynchronous, looks every process up in one call, and prunes old finished records", async () => {
  const f = fixture();
  const mkRec = (id: string, status: string, pid: number | undefined, endedAt: number | undefined) => {
    const dir = join(f.home, "workers", id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "run.json"),
      JSON.stringify({ id, agent: "worker", unit: id, cwd: f.cwd, surfaces: [], skills: [], model: "m", status, turns: 0, touched: [], startedAt: 1, endedAt, continuations: 0, pid, parentPid: 9001 }),
    );
  };
  const DAY = 86_400_000;
  const NOW = 100 * DAY;
  mkRec("o1", "running", 11, undefined);
  mkRec("o2", "running", 12, undefined);
  mkRec("o3", "running", 13, undefined);
  mkRec("old", "done", undefined, NOW - 31 * DAY);
  mkRec("oldErr", "error", undefined, NOW - 45 * DAY);
  mkRec("fresh", "done", undefined, NOW - 2 * DAY);
  mkRec("oldRunning", "running", undefined, undefined); // startedAt 1 but still running: an orphan, never pruned
  let release: (m: Map<number, string>) => void = () => {};
  const gate = new Promise<Map<number, string>>((res) => (release = res));
  const p = fakeProc({ commandLines: (pids: number[]) => (p.lookups.push(pids), gate) });
  const runner = withProc(f, p.proc, { now: () => NOW });
  // construction returned: records are usable at once, the process lookup is still pending
  assert.equal(runner.records().find((r) => r.id === "o1")?.status, "error");
  assert.equal(runner.records().some((r) => r.id === "fresh"), true);
  assert.equal(runner.records().some((r) => r.id === "old"), false);
  assert.deepEqual(p.killed, []);
  release(new Map([[11, "pi --mode json workers/o1/session"], [12, "pi --mode json workers/o2/session"]]));
  await runner.swept;
  assert.equal(p.lookups.length, 1, "one lookup for all records");
  assert.deepEqual([...p.lookups[0]].sort(), [11, 12, 13]);
  assert.deepEqual(p.killed.sort(), [11, 12]);
  const has = (id: string) => existsSync(join(f.home, "workers", id));
  assert.equal(has("old"), false);
  assert.equal(has("oldErr"), false);
  assert.equal(has("fresh"), true);
  assert.equal(has("oldRunning"), true);
  assert.equal(has("o1"), true);
});

test("R3-lookup-async the lookup is awaited off the startup path: construction and a new run complete while it is pending", async () => {
  const f = orphanHome("running", 4242);
  const gate = new Promise<Map<number, string>>(() => {}); // never resolves
  const p = fakeProc({ commandLines: (pids: number[]) => (p.lookups.push(pids), gate) });
  const spawn: SpawnFn = (spec) => Object.assign(new FakeChild(spec), { pid: 555 });
  const runner = withProc(f, p.proc, { spawn, newId: () => "wNew", timers: { setInterval: () => 1, clearInterval() {} } });
  assert.equal(runner.records().find((r) => r.id === "wOld")?.status, "error");
  void runner.run({ agent: "worker", task: "t", spec: "s", surfaces: ["a"], cwd: f.cwd } as any);
  assert.equal(runner.records().find((r) => r.id === "wNew")?.status, "running", "registration completed before the lookup resolved");
  assert.equal(p.lookups.length, 1);
});

test("R3-sweep-race a run continued while the lookup is pending keeps its new pid and status", async () => {
  const f = orphanHome("running", 4242);
  const sdir = join(f.home, "workers", "wOld", "session");
  mkdirSync(sdir, { recursive: true });
  const sfile = join(sdir, "s.jsonl");
  writeFileSync(sfile, "{}\n");
  const rj = join(f.home, "workers", "wOld", "run.json");
  writeFileSync(rj, JSON.stringify({ ...JSON.parse(readFileSync(rj, "utf8")), session: sfile }));
  let release: (m: Map<number, string>) => void = () => {};
  const gate = new Promise<Map<number, string>>((res) => (release = res));
  const p = fakeProc({ commandLines: (pids: number[]) => (p.lookups.push(pids), gate) });
  const spawn: SpawnFn = (spec) => Object.assign(new FakeChild(spec), { pid: 999 });
  const runner = withProc(f, p.proc, { spawn, timers: { setInterval: () => 1, clearInterval() {} } });
  void runner.continue({ id: "wOld", cwd: f.cwd });
  const rec = runner.records().find((r) => r.id === "wOld")!;
  assert.equal(rec.status, "running");
  assert.equal(rec.pid, 999);
  release(new Map([[4242, `node pi --mode json --session-dir ${join("x", "workers", "wOld", "session")}`]]));
  await runner.swept;
  assert.equal(rec.status, "running");
  assert.equal(rec.pid, 999, "the new pid survives");
  assert.deepEqual(p.killed, [], "the old pid is not killed on the new run's behalf");
  assert.equal(JSON.parse(readFileSync(rj, "utf8")).pid, 999);
});

test("R4-prune-id-from-record the prune deletes only the folder it read, and only when the record's id is that name", async () => {
  const f = fixture();
  const DAY = 86_400_000;
  const NOW = 100 * DAY;
  const workers = join(f.home, "workers");
  mkdirSync(join(workers, "evil"), { recursive: true });
  mkdirSync(join(workers, "other"), { recursive: true });
  mkdirSync(join(f.home, "x"), { recursive: true });
  writeFileSync(join(f.home, "x", "keep.txt"), "k");
  const rec = (id: string) => JSON.stringify({ id, agent: "worker", unit: "u", cwd: f.cwd, surfaces: [], skills: [], model: "m", status: "done", turns: 0, touched: [], startedAt: 1, endedAt: NOW - 40 * DAY, continuations: 0 });
  writeFileSync(join(workers, "evil", "run.json"), rec("../x"));
  writeFileSync(join(workers, "other", "run.json"), rec("victim"));
  mkdirSync(join(workers, "victim"), { recursive: true });
  writeFileSync(join(workers, "victim", "run.json"), rec("victim")); // a genuinely old one under its own name is pruned
  const runner = withProc(f, fakeProc().proc, { now: () => NOW });
  await runner.swept;
  assert.equal(existsSync(join(f.home, "x", "keep.txt")), true, "nothing outside the workers folder");
  assert.equal(existsSync(join(workers, "evil")), true, "a record whose id is a path is left");
  assert.equal(existsSync(join(workers, "other")), true, "a record whose id differs from its folder is left");
  assert.equal(existsSync(join(workers, "victim")), false, "a matching old record is pruned");
});

test("R3-kill-noop a child that never stops is finished as cancelled after the grace period", async () => {
  const f = fixture();
  const pending: { fn: () => void; ms: number; live: boolean }[] = [];
  const stubborn: SpawnFn = (spec) => {
    const c = new FakeChild(spec);
    c.kill = () => { c.killed++; }; // kill is a no-op: no close, no exit
    return c;
  };
  const runner = createRunner({
    spawn: stubborn, home: f.home, packageRoot: "P", config: loadDelegationConfig(join(f.home, "settings.json")), env: {},
    timers: { setInterval: () => 1, clearInterval() {}, setTimeout: (fn: () => void, ms: number) => (pending.push({ fn, ms, live: true }), pending.length), clearTimeout: (h: unknown) => { pending[(h as number) - 1].live = false; } } as any,
    killGraceMs: 1234,
    newId: () => "wS",
  });
  const p = runner.run({ agent: "worker", task: "t", spec: "s", surfaces: ["a"], cwd: f.cwd });
  runner.cancel("wS");
  assert.equal(pending.length, 1);
  assert.equal(pending[0].ms, 1234);
  pending[0].fn();
  const r = await p;
  assert.equal(r.status, "cancelled");
  assert.match(r.text, /did not stop/);
  assert.equal(JSON.parse(readFileSync(join(f.home, "workers", "wS", "run.json"), "utf8")).status, "cancelled");
  // the slot is free again
  assert.equal(runner.running().length, 0);
});

test("R3-kill-noop a child that exits in time clears the hard stop", async () => {
  const f = fixture();
  const cleared: unknown[] = [];
  const runner = createRunner({
    spawn: (spec) => new FakeChild(spec), home: f.home, packageRoot: "P", config: loadDelegationConfig(join(f.home, "settings.json")), env: {},
    timers: { setInterval: () => 1, clearInterval() {}, setTimeout: () => 7, clearTimeout: (h: unknown) => cleared.push(h) } as any,
    newId: () => "wT",
  });
  const p = runner.run({ agent: "worker", task: "t", spec: "s", surfaces: ["a"], cwd: f.cwd });
  runner.cancel("wT");
  assert.equal((await p).status, "cancelled");
  assert.deepEqual(cleared, [7]);
});

test("R3-kill-noop the real spawn: a start failure is an error event with code 127, and kill() afterwards finishes too", async () => {
  const missing = join(mkdtempSync(join(tmpdir(), "qbit-err-")), "no-such-folder");
  const child = spawnChild({ command: "pi", args: ["--mode", "json"], env: { ...process.env } as any, cwd: missing, stdin: "" });
  const errs: string[] = [];
  child.onStderr((c) => errs.push(c));
  const code = await new Promise<number | null>((res) => child.onExit(res));
  assert.equal(code, 127);
  assert.match(errs.join(""), /could not start pi/);
  assert.equal(child.pid, undefined);
  child.kill(); // no pid, already finished: nothing throws

  const again = spawnChild({ command: "pi", args: [], env: { ...process.env } as any, cwd: missing, stdin: "" });
  let calls = 0;
  const done = new Promise<void>((res) => again.onExit(() => (calls++, res())));
  again.kill(); // no pid: the child is finished at once, not left waiting
  await done;
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(calls, 1, "exit is reported once");
});


test("M2 the child's pid is saved in the record while it runs and cleared after", async () => {
  const f = fixture();
  const p = f.run();
  (f.children[0] as any).pid = 777;
  f.runner.killAll();
  await p;
  const f2 = fixture();
  const spawn = (spec: ChildSpec) => Object.assign(new FakeChild(spec), { pid: 777 });
  const runner = createRunner({ spawn, home: f2.home, packageRoot: "P", config: loadDelegationConfig(join(f2.home, "settings.json")), env: {}, newId: () => "wP", timers: { setInterval: () => 1, clearInterval() {} } });
  void runner.run({ agent: "worker", task: "t", spec: "s", surfaces: ["a"], cwd: f2.cwd } as any);
  assert.equal(JSON.parse(readFileSync(join(f2.home, "workers", "wP", "run.json"), "utf8")).pid, 777);
  runner.killAll();
});

test("m9 on POSIX the run finishes on exit when close never arrives", { skip: process.platform === "win32" }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "qbit-m9-"));
  writeFileSync(join(dir, "pi"), "#!/bin/sh\n(sleep 5) &\nexit 0\n");
  chmodSync(join(dir, "pi"), 0o755);
  const env = { ...process.env } as Record<string, string | undefined>;
  env.PATH = dir + delimiter + (env.PATH ?? "");
  const child = spawnChild({ command: "pi", args: [], env, cwd: dir, stdin: "" });
  const t0 = Date.now();
  await new Promise<number | null>((res) => child.onExit(res));
  assert.ok(Date.now() - t0 < 3000);
  child.kill();
});

// --- the Pi command comes from the host (QBIT_PI_COMMAND), docs/build/delegation/01-runner.md section 3 ---
const HOST_ENV = "QBIT_PI_COMMAND";

test("h1 QBIT_PI_COMMAND set and valid: spawn uses that executable, its args first, then the worker arguments, no shell", async () => {
  const f = fixture(undefined, { [HOST_ENV]: JSON.stringify(["/opt/node", "/opt/pi/cli.js"]) });
  await f.run({ background: true });
  const spec = f.children[0].spec;
  assert.equal(spec.command, "/opt/node");
  assert.deepEqual(spec.args.slice(0, 3), ["/opt/pi/cli.js", "--mode", "json"]);
  assert.equal(spec.args[3], "-e"); // the package still comes before anything a model can influence
  assert.equal(spec.args[4], join(f.base, "pkg"));
  assert.equal(spec.direct, true);
  assert.equal(spec.env.QBIT_AI_CHILD, "1");
  assert.equal(spec.env.QBIT_AI_SURFACES, JSON.stringify(["src/a.ts"]));
});

test("h2 QBIT_PI_COMMAND unset or empty: pi from PATH as before", async () => {
  for (const env of [{}, { [HOST_ENV]: "" }]) {
    const f = fixture(undefined, env);
    await f.run({ background: true });
    assert.equal(f.children[0].spec.command, "pi");
    assert.ok(!f.children[0].spec.direct);
    assert.equal(f.children[0].spec.args[0], "--mode");
  }
});

test("h3 QBIT_PI_COMMAND invalid: the run is refused with a clear message, nothing is started", async () => {
  const bad = ["not json", "{}", "[]", '["node", 3]', '["node", ""]', '["", "x"]', JSON.stringify(["node", "a\nb"]), JSON.stringify(["no\0de"]), JSON.stringify(["node", "a\rb"])];
  for (const value of bad) {
    const f = fixture(undefined, { [HOST_ENV]: value });
    const r = await f.run();
    assert.equal(r.refused, true, value);
    assert.match(r.text, /QBIT_PI_COMMAND/);
    assert.equal(f.children.length, 0);
  }
});

test("h4 on Windows a host executable with spaces is spawned directly (no cmd shell), arguments intact", { skip: process.platform !== "win32" }, async () => {
  const dir = join(mkdtempSync(join(tmpdir(), "qbit-host-")), "Program Files x", "no de");
  mkdirSync(dir, { recursive: true });
  const exe = join(dir, "node.exe");
  copyFileSync(process.execPath, exe);
  const script = join(dir, "echo cli.js");
  writeFileSync(script, 'let s="";process.stdin.on("data",d=>s+=d);process.stdin.on("end",()=>{process.stdout.write(JSON.stringify({got:s,args:process.argv.slice(2)})+"\\n");});');
  const lines: string[] = [];
  const child = spawnChild({ command: exe, args: [script, "--mode", "a & b", "100%"], direct: true, env: { ...process.env }, cwd: dir, stdin: "hi" });
  const split = lineSplitter((l) => lines.push(l));
  child.onStdout((c) => split.push(c));
  const code = await new Promise<number | null>((res) => child.onExit(res));
  split.end();
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(lines[0]), { got: "hi", args: ["--mode", "a & b", "100%"] });
});
