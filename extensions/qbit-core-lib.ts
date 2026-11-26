// Pure logic of the qbit-ai core injection. No Pi imports: tests load this module directly.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const CORE_BUDGET_BYTES = 6000;

export type Mode = "organic" | "full-delegation";
export const MODES: readonly Mode[] = ["organic", "full-delegation"];
export const DEFAULT_MODE: Mode = "organic";

type Env = Record<string, string | undefined>;

/** Read `rules/core.md` as written, with `{R}` and `{P}` unresolved. */
export function loadCore(rulesDir: string): string {
  return readFileSync(join(rulesDir, "core.md"), "utf8");
}

export function loadModeParagraph(rulesDir: string, mode: Mode): string {
  return readFileSync(join(rulesDir, `mode-${mode}.md`), "utf8");
}

/**
 * Status paragraph for pieces not built yet. Temporary by design: an empty or missing
 * `rules/status.md` returns "" and nothing is appended, so deleting the file removes it.
 */
export function loadStatusParagraph(rulesDir: string): string {
  try {
    const text = readFileSync(join(rulesDir, "status.md"), "utf8");
    return text.trim() === "" ? "" : text;
  } catch {
    return "";
  }
}

/** Whether the status paragraph is part of the injection. */
export function hasStatusParagraph(rulesDir: string): boolean {
  return loadStatusParagraph(rulesDir) !== "";
}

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

/** Core with placeholders resolved, exactly one mode paragraph, then the status paragraph if any. Deterministic: no date, no counter. */
export function buildInjection(input: { rulesDir: string; personalPath: string; mode: Mode }): string {
  const core = loadCore(input.rulesDir)
    .split("{R}")
    .join(input.rulesDir)
    .split("{P}")
    .join(input.personalPath);
  const status = loadStatusParagraph(input.rulesDir);
  return core + "\n" + loadModeParagraph(input.rulesDir, input.mode) + (status === "" ? "" : "\n" + status);
}

/** Append `text` to `options.appendSystemPrompt` unless it is already there. Returns true when it changed. */
export function appendCore(options: { appendSystemPrompt?: string }, text: string): boolean {
  const current = options.appendSystemPrompt ?? "";
  if (current.includes(text)) return false;
  options.appendSystemPrompt = current === "" ? text : current + "\n\n" + text;
  return true;
}
