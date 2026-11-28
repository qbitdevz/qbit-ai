// Pure logic of the qbit-ai core injection: mode, the personal rules path, appending. The text itself is rendered from the rule
// records (extensions/core/render.ts). No Pi imports: tests load this module directly.
import { join } from "node:path";

export const CORE_BUDGET_BYTES = 6000;

export type Mode = "organic" | "full-delegation";
export const MODES: readonly Mode[] = ["organic", "full-delegation"];
export const DEFAULT_MODE: Mode = "organic";

type Env = Record<string, string | undefined>;

/** `QBIT_MODE` picks the mode; an unknown non-empty value falls back and is returned in `unknown`. */
export function resolveMode(env: Env): { mode: Mode; unknown?: string } {
  const value = env.QBIT_MODE;
  if (value === undefined || value === "") return { mode: DEFAULT_MODE };
  if ((MODES as readonly string[]).includes(value)) return { mode: value as Mode };
  return { mode: DEFAULT_MODE, unknown: value };
}

/** The personal rules file is Pi's own user context file: `AGENTS.md` in the agent directory. */
export function personalRulesPath(env: Env, home: string): string {
  const agentDir = env.PI_CODING_AGENT_DIR || join(home, ".pi", "agent");
  return join(agentDir, "AGENTS.md");
}

/** Append `text` to `options.appendSystemPrompt` unless it is already there. Returns true when it changed. */
export function appendCore(options: { appendSystemPrompt?: string }, text: string): boolean {
  const current = options.appendSystemPrompt ?? "";
  if (current.includes(text)) return false;
  options.appendSystemPrompt = current === "" ? text : current + "\n\n" + text;
  return true;
}
