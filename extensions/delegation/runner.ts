// qbit-ai's own worker runner: run, continue, status, result, cancel (docs/build/delegation/01-runner.md).
// Each worker is a separate `pi --mode json` process. The spawn, clock and timers are injected, so tests never start a model.
// No Pi imports.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { clipReport, buildBrief } from "./brief.ts";
import { TASK_CAP_BYTES, type DelegationConfig } from "./config.ts";
import { createReducer } from "./events.ts";
import { defaultProc, lineSplitter, type Child, type ProcLayer, type SpawnFn } from "./process.ts";
import { hasControl, parseSurface } from "../guards/delegation.ts";
import { ROLES, ROLE_DEFS, isRole, type Role } from "./roles.ts";
import { unitKey } from "./unit.ts";

export type RunStatus = "running" | "done" | "cap-turns" | "cap-silent" | "cancelled" | "error";
const CUT_OFF: readonly RunStatus[] = ["cap-turns", "cap-silent", "cancelled", "error"];

export const CHILD_MESSAGE = "Carry out the task above.";
export const DEFAULT_CONTINUE = "Continue where it stopped; do not repeat completed steps.";

type Env = Record<string, string | undefined>;

export type RunRecord = {
  id: string;
  agent: Role;
  unit: string;
  cwd: string;
  spec?: string;
  surfaces: string[];
  skills: string[];
  model: string;
  status: RunStatus;
  turns: number;
  session?: string;
  touched: string[];
  report?: string;
  error?: string;
  startedAt: number;
  endedAt?: number;
  lastEventAt?: number;
  continuations: number;
  /** Process id of the live child, so a later session can stop it if this one dies. */
  pid?: number;
};

/** The longest list of touched paths shown in a result (the record keeps them all). */
export const TOUCHED_SHOWN = 20;
const shownTouched = (t: string[]) => t.slice(0, TOUCHED_SHOWN);

export type RunParams = {
  agent: string;
  task: string;
  spec?: string;
  surfaces?: string[];
  skills?: string[];
  background?: boolean;
  cwd: string;
  signal?: AbortSignal;
};

export type RunResult = {
  id?: string;
  agent?: string;
  status: RunStatus | "refused";
  refused?: boolean;
  text: string;
  turns?: number;
  session?: string;
  touched?: string[];
  report?: string;
};

export type RunnerOptions = {
  spawn: SpawnFn;
  home: string;
  packageRoot: string;
  config: DelegationConfig;
  env?: Env;
  now?: () => number;
  timers?: { setInterval(fn: () => void, ms: number): unknown; clearInterval(handle: unknown): void };
  newId?: () => string;
  /** How often the silence check runs, in ms. */
  tickMs?: number;
  /** Process layer for the orphan sweep at startup; the real one by default. */
  proc?: ProcLayer;
};

export function buildChildArgs(input: {
  role: Role;
  model: string;
  sessionDir: string;
  roleFile: string;
  packageRoot: string;
  skills: string[];
  continueSession?: string;
}): string[] {
  const def = ROLE_DEFS[input.role];
  // -e comes before anything a model can influence (skills, session): nothing may push the guards out of the command line
  const args = ["--mode", "json", "-e", input.packageRoot];
  if (input.model !== "inherit") args.push("--model", input.model);
  args.push("--tools", def.tools.join(","), "--session-dir", input.sessionDir);
  if (input.continueSession) args.push("--session", input.continueSession);
  args.push("--no-skills");
  for (const s of input.skills) args.push("--skill", s);
  if (!def.contextFiles) args.push("--no-context-files");
  args.push("--append-system-prompt", input.roleFile, CHILD_MESSAGE);
  return args;
}

export function buildChildEnv(base: Env, input: { role: Role; id: string; surfaces?: string[] }): Env {
  const env: Env = { ...base, QBIT_AI_CHILD: "1", QBIT_AI_ROLE: input.role, QBIT_AI_RUN: input.id };
  // fail closed: a worker without surfaces gets an explicit empty list, which allows no write
  if (input.role === "worker") env.QBIT_AI_SURFACES = JSON.stringify(input.surfaces ?? []);
  else delete env.QBIT_AI_SURFACES;
  return env;
}

const normCwd = (p: string) => {
  const s = p.replace(/\\/g, "/").replace(/\/+$/, "");
  return process.platform === "win32" ? s.toLowerCase() : s;
};

type Live = {
  child: Child;
  killReason?: "cap-turns" | "cap-silent" | "cancelled";
  lastEventAt: number;
  turnsBefore: number;
  done: Promise<RunResult>;
};

export function createRunner(opts: RunnerOptions) {
  const now = opts.now ?? Date.now;
  const timers = opts.timers ?? { setInterval: (fn, ms) => setInterval(fn, ms), clearInterval: (h) => clearInterval(h as any) };
  const baseEnv = () => opts.env ?? process.env;
  const workersDir = join(opts.home, "workers");
  const records = new Map<string, RunRecord>();
  const live = new Map<string, Live>();
  let counter = 0;
  const newId = opts.newId ?? (() => `w${now().toString(36)}${(counter++).toString(36)}`);

  const recFile = (id: string) => join(workersDir, id, "run.json");
  const save = (rec: RunRecord) => {
    try {
      mkdirSync(join(workersDir, rec.id), { recursive: true });
      writeFileSync(recFile(rec.id), JSON.stringify(rec, null, 1));
    } catch {
      // a record that cannot be written never fails a run
    }
  };

  const proc = opts.proc ?? defaultProc;
  /** Stops a recorded process only if it is still the pi process this record started (its command line names the run's session folder). */
  function stopOrphan(rec: RunRecord): boolean {
    if (typeof rec.pid !== "number" || !Number.isInteger(rec.pid) || rec.pid <= 0 || rec.pid === process.pid) return false;
    try {
      const line = proc.commandLine(rec.pid);
      if (line === undefined) return false;
      const norm = line.replace(/[\\^"']/g, (c) => (c === "\\" ? "/" : "")).toLowerCase();
      if (!norm.includes(`workers/${rec.id.toLowerCase()}/session`) || !norm.includes("--mode")) return false;
      proc.kill(rec.pid);
      return true;
    } catch {
      return false;
    }
  }

  // Records of earlier sessions: a run that was "running" when its session ended is an error now.
  try {
    for (const name of readdirSync(workersDir)) {
      try {
        const rec = JSON.parse(readFileSync(recFile(name), "utf8")) as RunRecord;
        if (rec && typeof rec.id === "string" && isRole(rec.agent)) {
          if (rec.status === "running") {
            rec.status = "error";
            rec.error = "the session that started it ended while it ran";
            if (stopOrphan(rec)) rec.error += "; its process was stopped";
            rec.pid = undefined;
            rec.endedAt = now();
            save(rec);
          }
          records.set(rec.id, rec);
        }
      } catch {
        // an unreadable record is skipped
      }
    }
  } catch {
    // no workers folder yet
  }

  const refuse = (text: string): RunResult => ({ status: "refused", refused: true, text });
  const runningRecs = () => [...live.keys()].map((id) => records.get(id)!).filter(Boolean);

  function sessionFileOf(id: string): string | undefined {
    const dir = join(workersDir, id, "session");
    try {
      const files = readdirSync(dir)
        .filter((f) => f.endsWith(".jsonl"))
        .map((f) => ({ f, t: statSync(join(dir, f)).mtimeMs }))
        .sort((a, b) => b.t - a.t);
      return files.length > 0 ? join(dir, files[0].f) : undefined;
    } catch {
      return undefined;
    }
  }

  function render(rec: RunRecord): string {
    const lines = [`subagent ${rec.id} ${rec.agent} ${rec.status}; turns ${rec.turns}; session ${rec.session ?? "none"}`];
    lines.push(rec.report && rec.report !== "" ? rec.report : "(no report)");
    if (rec.agent === "worker") {
      const more = rec.touched.length - TOUCHED_SHOWN;
      lines.push(
        `Touched (write/edit calls seen): ${rec.touched.length > 0 ? shownTouched(rec.touched).join(", ") + (more > 0 ? `, and ${more} more` : "") : "none"}`,
      );
    }
    if (rec.error) lines.push(`Error: ${rec.error}`);
    if (rec.status !== "done" && rec.status !== "running") {
      lines.push(
        rec.session
          ? `Cut off: ask the user whether to continue the same session (subagent_continue ${rec.id}), switch the model, or stop here. Nothing continues by itself.`
          : "Cut off: ask the user. There is no session file, so the unit restarts from the task file Log, after the user's answer.",
      );
    }
    return lines.join("\n");
  }

  const toResult = (rec: RunRecord): RunResult => ({
    id: rec.id,
    agent: rec.agent,
    status: rec.status,
    turns: rec.turns,
    session: rec.session,
    touched: shownTouched(rec.touched),
    report: rec.report,
    text: render(rec),
  });

  function start(rec: RunRecord, prompt: string, roleFile: string, signal?: AbortSignal, continueSession?: string): Promise<RunResult> {
    const caps = opts.config.caps[rec.agent];
    const reducer = createReducer();
    rec.status = "running";
    rec.startedAt = now();
    rec.endedAt = undefined;
    rec.error = undefined;
    const args = buildChildArgs({
      role: rec.agent,
      model: rec.model,
      sessionDir: join(workersDir, rec.id, "session"),
      roleFile,
      packageRoot: opts.packageRoot,
      skills: rec.skills,
      continueSession,
    });
    const env = buildChildEnv(baseEnv(), { role: rec.agent, id: rec.id, surfaces: rec.surfaces });
    let stderr = "";
    const turnsBefore = rec.turns;
    let child: Child;
    try {
      child = opts.spawn({ command: "pi", args, env, cwd: rec.cwd, stdin: prompt });
    } catch (e) {
      // no record stays "running" when the process could not even be started
      rec.status = "error";
      rec.error = `could not start pi: ${e instanceof Error ? e.message : String(e)}`;
      rec.endedAt = now();
      rec.pid = undefined;
      save(rec);
      return Promise.resolve(toResult(rec));
    }
    rec.pid = child.pid;
    let resolveDone: (r: RunResult) => void = () => {};
    const done = new Promise<RunResult>((res) => {
      resolveDone = res;
    });
    const entry: Live = { child, lastEventAt: now(), turnsBefore, done };
    live.set(rec.id, entry);
    save(rec);

    const kill = (reason: "cap-turns" | "cap-silent" | "cancelled") => {
      if (entry.killReason) return;
      entry.killReason = reason;
      child.kill();
    };
    const split = lineSplitter((line) => {
      entry.lastEventAt = now();
      rec.lastEventAt = entry.lastEventAt;
      reducer.feed(line);
      rec.turns = turnsBefore + reducer.state.turns;
      if (reducer.state.turns > caps.turns) kill("cap-turns");
    });
    child.onStdout((c) => split.push(c));
    child.onStderr((c) => {
      stderr = (stderr + c).slice(-600);
    });
    const handle = timers.setInterval(() => {
      const limit = caps.silentMinutes * 60_000 * (reducer.state.toolsRunning > 0 ? 3 : 1);
      if (now() - entry.lastEventAt > limit) kill("cap-silent");
    }, opts.tickMs ?? 5000);
    child.onExit((code) => {
      split.end();
      timers.clearInterval(handle);
      live.delete(rec.id);
      const st = reducer.state;
      rec.turns = turnsBefore + st.turns;
      for (const p of st.touched) if (!rec.touched.includes(p)) rec.touched.push(p);
      rec.session = sessionFileOf(rec.id) ?? rec.session;
      rec.endedAt = now();
      rec.pid = undefined;
      rec.report = clipReport((st.lastText ?? "").trim());
      if (entry.killReason) rec.status = entry.killReason;
      else if (st.error) {
        rec.status = "error";
        rec.error = st.error;
      } else if (st.aborted) {
        rec.status = "error";
        rec.error = "the run was aborted";
      } else if (code !== 0) {
        rec.status = "error";
        rec.error = stderr.trim() !== "" ? stderr.trim() : `pi exited with code ${code}`;
      } else rec.status = "done";
      save(rec);
      resolveDone(toResult(rec));
    });
    if (signal) {
      if (signal.aborted) kill("cancelled");
      else signal.addEventListener("abort", () => kill("cancelled"), { once: true });
    }
    return done;
  }

  function writeRole(role: Role, id: string): string {
    const file = join(workersDir, id, "role.md");
    try {
      mkdirSync(join(workersDir, id), { recursive: true });
      writeFileSync(file, ROLE_DEFS[role].body + "\n");
    } catch {
      // the child will report a missing role file
    }
    return file;
  }

  const tooMany = (): RunResult | undefined => {
    const running = runningRecs();
    if (running.length < opts.config.maxParallel) return undefined;
    return refuse(`Refused: ${running.length} workers are already running (${running.map((r) => r.id).join(", ")}). Wait for one to finish or cancel it.`);
  };

  async function run(p: RunParams): Promise<RunResult> {
    if (p.agent === "writer") p = { ...p, agent: "worker" }; // the name the design and the core table use
    if (!isRole(p.agent)) return refuse(`Refused: unknown agent "${String(p.agent)}"; use ${ROLES.join(", ")}.`);
    if (typeof p.task !== "string" || p.task.trim() === "") return refuse("Refused: a task is required.");
    if (Buffer.byteLength(p.task) > TASK_CAP_BYTES) {
      return refuse("Refused: a task is at most 8,000 bytes; put the rest in the task file and hand it over by reference (Spec).");
    }
    const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : []);
    const skills = strings(p.skills);
    const given = strings(p.surfaces);
    // anything a model supplied that reaches the child's command line must be free of control characters
    if ([p.spec, ...skills, ...given].some((v) => typeof v === "string" && hasControl(v))) {
      return refuse("Refused: a control character (newline, carriage return or NUL) is not allowed in spec, skills or surfaces.");
    }
    // the child gets the parsed, project-relative surface, not the raw string
    const surfaces: string[] = [];
    for (const raw of given) {
      const s = parseSurface(raw, p.cwd);
      if (!s.ok) return refuse(`Refused: a surface is not allowed: ${s.why}.`);
      surfaces.push(s.rel);
    }
    const busy = tooMany();
    if (busy) return busy;
    const id = newId();
    const rec: RunRecord = {
      id,
      agent: p.agent,
      unit: unitKey(p.agent, p.spec, p.task),
      cwd: p.cwd,
      spec: p.spec,
      surfaces,
      skills,
      model: opts.config.models[p.agent],
      status: "running",
      turns: 0,
      touched: [],
      startedAt: now(),
      continuations: 0,
    };
    records.set(id, rec);
    const roleFile = writeRole(p.agent, id);
    const done = start(rec, buildBrief({ role: p.agent, task: p.task, spec: p.spec, surfaces }), roleFile, p.signal);
    if (p.background && rec.status === "running") {
      return {
        id,
        agent: p.agent,
        status: "running",
        text: `subagent ${id} ${p.agent} started; read it with subagent_result ${id}, or stop it with subagent_cancel ${id}.`,
      };
    }
    return done;
  }

  async function cont(p: { id: string; message?: string; cwd?: string; signal?: AbortSignal }): Promise<RunResult> {
    const rec = records.get(p.id);
    if (!rec) return refuse(`Refused: there is no run "${p.id}".`);
    if (live.has(p.id) || rec.status === "running") return refuse(`Refused: ${p.id} is still running.`);
    if (rec.status === "done") return refuse(`Refused: ${p.id} finished (done); there is nothing to continue.`);
    if (!rec.session || !existsSync(rec.session)) {
      return refuse(`Refused: ${p.id} has no session file; relaunch the unit from the task file Log after the user's answer.`);
    }
    const busy = tooMany();
    if (busy) return busy;
    rec.continuations += 1;
    const files = rec.touched.length > 0 ? `\nRe-read these files first: ${shownTouched(rec.touched).join(", ")}` : "";
    const prompt = `${p.message && p.message.trim() !== "" ? p.message.trim() : DEFAULT_CONTINUE}${files}\n\n`;
    return start(rec, prompt, join(workersDir, rec.id, "role.md"), p.signal, rec.session);
  }

  function cancel(id: string): RunResult {
    const entry = live.get(id);
    if (!entry) return refuse(`Refused: ${id} is not running.`);
    if (!entry.killReason) {
      entry.killReason = "cancelled";
      entry.child.kill();
    }
    return { id, status: "running", text: `subagent ${id}: cancelling; its session is kept and can be continued.` };
  }

  function statusLine(rec: RunRecord): string {
    const last = live.has(rec.id) ? `; ${Math.round((now() - (live.get(rec.id)!.lastEventAt)) / 1000)}s since the last event` : "";
    return `${rec.id} ${rec.agent} ${rec.status}; turns ${rec.turns}${rec.spec ? `; spec ${rec.spec}` : ""}${last}`;
  }

  function status(p: { id?: string; cwd?: string }): RunResult {
    if (p.id) {
      const rec = records.get(p.id);
      return rec ? { id: rec.id, status: rec.status, text: statusLine(rec) } : refuse(`Refused: there is no run "${p.id}".`);
    }
    const all = [...records.values()].filter((r) => !p.cwd || normCwd(r.cwd) === normCwd(p.cwd)).sort((a, b) => a.startedAt - b.startedAt);
    return { status: "done", text: all.length === 0 ? "No runs." : all.map(statusLine).join("\n") };
  }

  function result(id: string): RunResult {
    const rec = records.get(id);
    if (!rec) return refuse(`Refused: there is no run "${id}".`);
    if (rec.status === "running") return { id, status: "running", text: `subagent ${id} is still running (turns ${rec.turns}).` };
    return toResult(rec);
  }

  /** A08: a run of this unit in this folder that was cut off and has a session file. */
  function continuable(unit: string, cwd: string): { id: string; status: string } | undefined {
    for (const rec of records.values()) {
      if (rec.unit !== unit || normCwd(rec.cwd) !== normCwd(cwd)) continue;
      if (!CUT_OFF.includes(rec.status)) continue;
      if (rec.session && existsSync(rec.session)) return { id: rec.id, status: rec.status };
    }
    return undefined;
  }

  /** Stops every live worker (the session is ending). Each ends as cancelled. */
  function killAll(): number {
    let n = 0;
    for (const entry of live.values()) {
      if (!entry.killReason) entry.killReason = "cancelled";
      entry.child.kill();
      n++;
    }
    return n;
  }

  const running = () => runningRecs().map((r) => ({ id: r.id, agent: r.agent as string, surfaces: r.surfaces, cwd: r.cwd }));

  return { run, continue: cont, cancel, killAll, status, result, continuable, running, records: () => [...records.values()] };
}

export type Runner = ReturnType<typeof createRunner>;
