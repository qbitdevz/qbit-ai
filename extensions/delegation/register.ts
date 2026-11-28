// Wiring of the five subagent tools over the runner, over structural types so tests drive it with a fake `pi`
// (docs/build/delegation/01-runner.md section 1). The typebox schemas come from the caller (qbit-delegation.ts).
// Pi API used: `registerTool`. A worker process (QBIT_AI_CHILD=1) registers nothing.
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { loadDelegationConfig } from "./config.ts";
import { spawnChild, type SpawnFn } from "./process.ts";
import { createRunner, type RunResult } from "./runner.ts";
import { setSharedRunner } from "./state.ts";
import { homeSettingsPath, qbitHome } from "../guards/settings.ts";

export const RUN_DESCRIPTION =
  "Start one worker (a separate pi process) and wait for its report. agent: explore (read-only questions), worker (writes code; needs surfaces), verify (independent check; needs spec), review (independent review; needs spec). task: what to do, at most 8,000 bytes, self-contained. spec: the task file reference, e.g. 'odd/tasks/x.md, T2, S1'. surfaces: the files or folders a worker may write, narrow. The worker gets no rules from this session. The result is its report (at most 2,000 bytes). At most 2 workers run at once. A cut-off worker is never retried: ask the user, then use subagent_continue.";

export type Schemas = { run: unknown; cont: unknown; status: unknown; result: unknown; cancel: unknown };

export type Deps = {
  schemas?: Schemas;
  env?: Record<string, string | undefined>;
  home?: string;
  packageRoot?: string;
  spawn?: SpawnFn;
};

const sessionIdOf = (ctx: any): string | undefined => {
  try {
    const id = ctx?.sessionManager?.getSessionId?.();
    return typeof id === "string" ? id : undefined;
  } catch {
    return undefined;
  }
};

const reply = (r: RunResult) => ({
  content: [{ type: "text" as const, text: r.text }],
  details: { id: r.id, status: r.status, turns: r.turns, session: r.session, touched: r.touched },
  ...(r.refused ? { isError: true as const } : {}),
});

export function registerDelegation(pi: { registerTool(tool: any): unknown; on?(event: string, handler: (...a: any[]) => unknown): unknown }, deps: Deps = {}): void {
  const schemas: Schemas = deps.schemas ?? { run: {}, cont: {}, status: {}, result: {}, cancel: {} };
  const env = deps.env ?? process.env;
  if (env.QBIT_AI_CHILD === "1") return; // workers cannot delegate
  const home = deps.home ?? qbitHome(env, homedir());
  const runner = createRunner({
    spawn: deps.spawn ?? spawnChild,
    home,
    packageRoot: deps.packageRoot ?? resolve(fileURLToPath(new URL("../..", import.meta.url))),
    config: loadDelegationConfig(homeSettingsPath(home)),
    env,
  });
  setSharedRunner(runner);

  // Workers must not outlive the session that started them (docs/extensions.md: session_shutdown, idempotent).
  pi.on?.("session_shutdown", () => {
    runner.killAll();
  });

  pi.registerTool({
    name: "subagent_run",
    label: "Run a worker",
    description: RUN_DESCRIPTION,
    parameters: schemas.run,
    async execute(_id: string, params: any, signal: AbortSignal | undefined, _onUpdate: unknown, ctx: any) {
      return reply(await runner.run({ ...params, cwd: ctx.cwd, signal, session: sessionIdOf(ctx) }));
    },
  } as any);

  pi.registerTool({
    name: "subagent_continue",
    label: "Continue a worker",
    description:
      "Continue a cut-off worker in its own session, with a new window of limits. Only after the user decided (continue, switch model or stop). message: what to tell it; default says to continue without repeating completed steps.",
    parameters: schemas.cont,
    async execute(_id: string, params: any, signal: AbortSignal | undefined, _onUpdate: unknown, ctx: any) {
      return reply(await runner.continue({ id: params.id, message: params.message, cwd: ctx.cwd, signal, session: sessionIdOf(ctx) }));
    },
  } as any);

  pi.registerTool({
    name: "subagent_status",
    label: "Worker status",
    description: "One run (id) or the list of runs of this project: status, turns, seconds since the last event.",
    parameters: schemas.status,
    async execute(_id: string, params: any, _signal: unknown, _onUpdate: unknown, ctx: any) {
      return reply(runner.status({ id: params.id, cwd: ctx.cwd }));
    },
  } as any);

  pi.registerTool({
    name: "subagent_result",
    label: "Worker result",
    description: "The report of a finished run; says so when it is still running.",
    parameters: schemas.result,
    async execute(_id: string, params: any) {
      return reply(runner.result(params.id));
    },
  } as any);

  pi.registerTool({
    name: "subagent_cancel",
    label: "Cancel a worker",
    description: "Stop a running worker. Its session is kept and can be continued after the user decides.",
    parameters: schemas.cancel,
    async execute(_id: string, params: any) {
      return reply(runner.cancel(params.id));
    },
  } as any);
}

