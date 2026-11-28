// Wiring of the five subagent tools over the runner, over structural types so tests drive it with a fake `pi`
// (docs/build/delegation/01-runner.md section 1). Descriptions and parameters are the tool records' (rules/records/TOOL-subagent_*.md);
// the caller (qbit-delegation.ts) wraps the parameters with `Type.Unsafe`.
// Pi API used: `registerTool`. A worker process (QBIT_AI_CHILD=1) registers nothing.
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { toolDeclaration } from "../core/declarations.ts";
import { loadDelegationConfig } from "./config.ts";
import { spawnChild, type SpawnFn } from "./process.ts";
import { createRunner, type RunResult } from "./runner.ts";
import { setSharedRunner } from "./state.ts";
import { homeSettingsPath, qbitHome } from "../guards/settings.ts";

/** The description of `subagent_run`: rules/records/TOOL-subagent_run.md. */
export const RUN_DESCRIPTION = toolDeclaration("subagent_run").description;

export type Schemas = { run: unknown; cont: unknown; status: unknown; result: unknown; cancel: unknown };

const declared = (name: string) => toolDeclaration(name);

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
  const schemas: Schemas = deps.schemas ?? {
    run: declared("subagent_run").parameters,
    cont: declared("subagent_continue").parameters,
    status: declared("subagent_status").parameters,
    result: declared("subagent_result").parameters,
    cancel: declared("subagent_cancel").parameters,
  };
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
    description: declared("subagent_run").description,
    parameters: schemas.run,
    async execute(_id: string, params: any, signal: AbortSignal | undefined, _onUpdate: unknown, ctx: any) {
      return reply(await runner.run({ ...params, cwd: ctx.cwd, signal, session: sessionIdOf(ctx) }));
    },
  } as any);

  pi.registerTool({
    name: "subagent_continue",
    label: "Continue a worker",
    description: declared("subagent_continue").description,
    parameters: schemas.cont,
    async execute(_id: string, params: any, signal: AbortSignal | undefined, _onUpdate: unknown, ctx: any) {
      return reply(await runner.continue({ id: params.id, message: params.message, cwd: ctx.cwd, signal, session: sessionIdOf(ctx) }));
    },
  } as any);

  pi.registerTool({
    name: "subagent_status",
    label: "Worker status",
    description: declared("subagent_status").description,
    parameters: schemas.status,
    async execute(_id: string, params: any, _signal: unknown, _onUpdate: unknown, ctx: any) {
      return reply(runner.status({ id: params.id, cwd: ctx.cwd }));
    },
  } as any);

  pi.registerTool({
    name: "subagent_result",
    label: "Worker result",
    description: declared("subagent_result").description,
    parameters: schemas.result,
    async execute(_id: string, params: any) {
      return reply(runner.result(params.id));
    },
  } as any);

  pi.registerTool({
    name: "subagent_cancel",
    label: "Cancel a worker",
    description: declared("subagent_cancel").description,
    parameters: schemas.cancel,
    async execute(_id: string, params: any) {
      return reply(runner.cancel(params.id));
    },
  } as any);
}

