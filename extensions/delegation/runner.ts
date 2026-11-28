// qbit-ai's own worker runner: run, continue, status, result, cancel (docs/build/delegation/01-runner.md).
// Each worker is a separate `pi --mode json` process. The spawn, clock and timers are injected, so tests never start a model.
// No Pi imports.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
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
  /** The session that started the run: its process id and Pi session id. A later session sweeps the record only once this process is gone. */
  parentPid?: number;
  parentSession?: string;
};

/** Finished records older than this are deleted at startup. */
export const PRUNE_AFTER_MS = 30 * 86_400_000;
/** How long a killed worker may take to exit before the run is finished anyway. */
export const KILL_GRACE_MS = 5000;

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
  /** Pi session id of the caller, kept in the run record. */
  session?: string;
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
  timers?: {
    setInterval(fn: () => void, ms: number): unknown;
    clearInterval(handle: unknown): void;
    setTimeout?(fn: () => void, ms: number): unknown;
    clearTimeout?(handle: unknown): void;
  };
  /** Process id recorded as the owner of every run (this process by default). */
  parentPid?: number;
  /** Grace period between a kill and finishing the run anyway, in ms. */
  killGraceMs?: number;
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

/**
 * The Pi command the host gave us: QBIT_PI_COMMAND, a JSON array [executable, ...args]. Unset or empty: `pi` from PATH.
 * Set but wrong: an error message, never a silent fallback.
 */
export function resolvePiCommand(env: Env): { ok: true; command: string; prefix: string[]; direct: boolean } | { ok: false; why: string } {
  const raw = env.QBIT_PI_COMMAND;
  if (raw === undefined || raw === "") return { ok: true, command: "pi", prefix: [], direct: false };
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return { ok: false, why: "it is not valid JSON" };
  }
  if (!Array.isArray(v) || v.length === 0) return { ok: false, why: "it must be a non-empty JSON array [executable, ...args]" };
  if (!v.every((s) => typeof s === "string" && s !== "")) return { ok: false, why: "every item must be a non-empty string" };
  if (v.some((s: string) => hasControl(s))) return { ok: false, why: "an item holds a control character (CR, LF or NUL)" };
  return { ok: true, command: v[0], prefix: v.slice(1), direct: true };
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
  /** Asks the child to stop and arms the hard stop. */
  stop(reason: "cap-turns" | "cap-silent" | "cancelled"): void;
  lastEventAt: number;
  turnsBefore: number;
  done: Promise<RunResult>;
};

export function createRunner(opts: RunnerOptions) {
  const now = opts.now ?? Date.now;
  const timers = opts.timers ?? { setInterval: (fn, ms) => setInterval(fn, ms), clearInterval: (h) => clearInterval(h as any) };
  const setTimer = timers.setTimeout ?? ((fn: () => void, ms: number) => setTimeout(fn, ms).unref());
  const clearTimer = timers.clearTimeout ?? ((h: unknown) => clearTimeout(h as any));
  const parentPid = opts.parentPid ?? process.pid;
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
  /** True when the command line is the pi process this record started (its session folder and --mode), not a reused pid. */
  const isItsProcess = (rec: RunRecord, line: string): boolean => {
    const norm = line.replace(/[\\^"']/g, (c) => (c === "\\" ? "/" : "")).toLowerCase();
    return norm.includes(`workers/${rec.id.toLowerCase()}/session`) && norm.includes("--mode");
  };

  // Records of earlier sessions. A run still "running" whose owning session is gone is an error now; one whose owner is alive
  // belongs to that session and is not touched. Only the process lookup and the pruning wait: records are usable at once.
  const orphans: { rec: RunRecord; pid: number | undefined }[] = [];
  const stale: string[] = [];
  try {
    for (const name of readdirSync(workersDir)) {
      try {
        const rec = JSON.parse(readFileSync(recFile(name), "utf8")) as RunRecord;
        if (!(rec && typeof rec.id === "string" && isRole(rec.agent))) continue;
        if (rec.status === "running") {
          const owner = rec.parentPid;
          if (typeof owner === "number" && proc.alive(owner)) continue; // a live session's worker
          rec.status = "error";
          rec.error = "the session that started it ended while it ran";
          rec.endedAt = now();
          if (typeof owner === "number") orphans.push({ rec, pid: rec.pid }); // a record with no owner is from before owners were saved: its pid is not trusted
          else rec.pid = undefined;
          save(rec);
        } else if (now() - (rec.endedAt ?? rec.startedAt ?? now()) > PRUNE_AFTER_MS) {
          // only the folder name actually read is ever deleted, and only when it is a direct child holding a record with that id
          const dir = resolve(workersDir, name);
          if (name === rec.id && basename(name) === name && !/[\\/]/.test(name) && name !== ".." && name !== "." && dirname(dir) === resolve(workersDir)) stale.push(name);
          continue;
        }
        records.set(rec.id, rec);
      } catch {
        // an unreadable record is skipped
      }
    }
  } catch {
    // no workers folder yet
  }

  async function sweepAsync(): Promise<void> {
    try {
      const pids = [...new Set(orphans.map((o) => o.pid).filter((p): p is number => typeof p === "number" && Number.isInteger(p) && p > 0 && p !== process.pid))];
      const lines = pids.length > 0 ? await proc.commandLines(pids) : new Map<number, string>();
      for (const { rec, pid } of orphans) {
        // a run continued during the lookup is running again, or has another pid: it is not an orphan any more
        if (rec.status === "running" || rec.pid !== pid) continue;
        try {
          const line = typeof pid === "number" ? lines.get(pid) : undefined;
          if (typeof pid === "number" && line !== undefined && isItsProcess(rec, line)) {
            proc.kill(pid);
            rec.error += "; its process was stopped";
          }
        } catch {
          // a process that cannot be stopped is left alone
        }
        rec.pid = undefined;
        save(rec);
      }
    } catch {
      // the sweep never fails the session
    }
    await Promise.all(stale.map((id) => rm(join(workersDir, id), { recursive: true, force: true }).catch(() => {})));
  }
  const swept = sweepAsync();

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

  function start(rec: RunRecord, prompt: string, roleFile: string, signal?: AbortSignal, continueSession?: string, session?: string): Promise<RunResult> {
    const caps = opts.config.caps[rec.agent];
    const pi = resolvePiCommand(baseEnv()) as Extract<ReturnType<typeof resolvePiCommand>, { ok: true }>; // checked by piRefusal before a record exists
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
      child = opts.spawn({ command: pi.command, args: [...pi.prefix, ...args], env, cwd: rec.cwd, stdin: prompt, ...(pi.direct ? { direct: true } : {}) });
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
    rec.parentPid = parentPid;
    if (session !== undefined) rec.parentSession = session;
    let resolveDone: (r: RunResult) => void = () => {};
    const done = new Promise<RunResult>((res) => {
      resolveDone = res;
    });
    let ended = false;
    let hardStop: unknown;
    const entry: Live = {
      child,
      lastEventAt: now(),
      turnsBefore,
      done,
      stop(reason) {
        if (!entry.killReason) entry.killReason = reason;
        child.kill();
        // a kill that has no effect (no pid, or a process that ignores it) must not leave the run waiting for ever
        if (hardStop === undefined && !ended) {
          hardStop = setTimer(() => {
            if (!ended) {
              rec.error = "the worker did not stop after the kill; the run was finished without its exit";
              finishRun(null);
            }
          }, opts.killGraceMs ?? KILL_GRACE_MS);
        }
      },
    };
    live.set(rec.id, entry);
    save(rec);

    const kill = (reason: "cap-turns" | "cap-silent" | "cancelled") => {
      if (entry.killReason) return;
      entry.stop(reason);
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
    const finishRun = (code: number | null) => {
      if (ended) return;
      ended = true;
      if (hardStop !== undefined) clearTimer(hardStop);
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
    };
    child.onExit(finishRun);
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

  const piRefusal = (): RunResult | undefined => {
    const c = resolvePiCommand(baseEnv());
    return c.ok ? undefined : refuse(`Refused: QBIT_PI_COMMAND is set by the host but invalid (${c.why}); it must be a JSON array [executable, ...args] of non-empty strings. Nothing was started.`);
  };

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
    const bad = piRefusal();
    if (bad) return bad;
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
    const done = start(rec, buildBrief({ role: p.agent, task: p.task, spec: p.spec, surfaces }), roleFile, p.signal, undefined, p.session);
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

  async function cont(p: { id: string; message?: string; cwd?: string; signal?: AbortSignal; session?: string }): Promise<RunResult> {
    const rec = records.get(p.id);
    if (!rec) return refuse(`Refused: there is no run "${p.id}".`);
    if (live.has(p.id) || rec.status === "running") return refuse(`Refused: ${p.id} is still running.`);
    if (rec.status === "done") return refuse(`Refused: ${p.id} finished (done); there is nothing to continue.`);
    if (!rec.session || !existsSync(rec.session)) {
      return refuse(`Refused: ${p.id} has no session file; relaunch the unit from the task file Log after the user's answer.`);
    }
    const bad = piRefusal();
    if (bad) return bad;
    const busy = tooMany();
    if (busy) return busy;
    rec.continuations += 1;
    const files = rec.touched.length > 0 ? `\nRe-read these files first: ${shownTouched(rec.touched).join(", ")}` : "";
    const prompt = `${p.message && p.message.trim() !== "" ? p.message.trim() : DEFAULT_CONTINUE}${files}\n\n`;
    return start(rec, prompt, join(workersDir, rec.id, "role.md"), p.signal, rec.session, p.session);
  }

  function cancel(id: string): RunResult {
    const entry = live.get(id);
    if (!entry) return refuse(`Refused: ${id} is not running.`);
    if (!entry.killReason) entry.stop("cancelled");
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
      entry.stop(entry.killReason ?? "cancelled");
      n++;
    }
    return n;
  }

  const running = () => runningRecs().map((r) => ({ id: r.id, agent: r.agent as string, surfaces: r.surfaces, cwd: r.cwd }));

  return { swept, run, continue: cont, cancel, killAll, status, result, continuable, running, records: () => [...records.values()] };
}

export type Runner = ReturnType<typeof createRunner>;
