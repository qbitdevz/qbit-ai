// Session task state shared by A14 and pieces 2 and 5 (docs/build/wave1/01-declaration-guard.md sections 5, 6).
// Pure apart from reading task files. No Pi imports.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { TaskLevel } from "./types.ts";

export type Interface = "none" | "existing screen" | "new screen";

export type Declaration = {
  taskFile?: string; // project-relative, `/` separators, under odd/tasks/
  level: TaskLevel;
  rulesAtStake: string[];
  interface: Interface;
  /** L01 item numbers (1 to 6) the declaration names, with those of the task file's header (docs/build/phase4/04-size-risk-close.md 3.1). */
  risk: number[];
  /** Prompt counter when it was made; -1 for one rebuilt from a resumed session. */
  prompt: number;
};

export type TaskState = {
  declaredAtPrompt: number | null;
  prompt: number;
  current?: { taskFile?: string; level: TaskLevel; rulesAtStake: string[]; interface: Interface; risk: number[] };
  /** Every declaration of this session, oldest first. */
  declarations: Declaration[];
  dataChangeAsked: string[];
};

export const DATA_CHANGE_ENTRY = "qbit-data-change-asked";
export const LEVEL_RANK: Record<TaskLevel, number> = { Routine: 0, Tracked: 1, Sensitive: 2 };

export const newTaskState = (): TaskState => ({
  declaredAtPrompt: null,
  prompt: 0,
  declarations: [],
  dataChangeAsked: [],
});

/** An `input` event whose source is not `extension` is a new user message. */
export function onInput(state: TaskState, source: unknown): void {
  if (source !== "extension") state.prompt += 1;
}

export function record(state: TaskState, d: Declaration): void {
  state.declarations.push(d);
  state.declaredAtPrompt = d.prompt < 0 ? null : d.prompt;
  state.current = { taskFile: d.taskFile, level: d.level, rulesAtStake: d.rulesAtStake, interface: d.interface, risk: d.risk };
}

/** Text before the first `## ` heading. */
const headerOf = (text: string) => text.split(/\r?\n## /)[0];

export type Header = { level?: TaskLevel; rules: string[]; hasRulesLine: boolean; /** L01 items of the `Risk items:` line. */ risk: number[] };

/** The level and rules of a task file header. A template placeholder (`Tracked | Sensitive`) is not a level. */
export function parseHeader(text: string): Header {
  const head = headerOf(text);
  const lvl = /Level:\s*(Routine|Tracked|Sensitive)\b(?!\s*\|)/.exec(head);
  const rulesLine = /Rules at stake:[ \t]*([^\r\n]*)/.exec(head);
  const rules = rulesLine ? [...new Set(rulesLine[1].match(/RN-\d+/g) ?? [])] : [];
  const riskLine = /Risk items:[ \t]*([^\r\n]*)/.exec(head);
  const risk = riskLine && !riskLine[1].includes("<") ? [...new Set((riskLine[1].match(/\b[1-6]\b/g) ?? []).map(Number))].sort() : [];
  return { level: lvl ? (lvl[1] as TaskLevel) : undefined, rules, hasRulesLine: rulesLine !== null, risk };
}

/** Closed: at least one `T` line in `## Tasks`, and every one contains the whole word done or dropped. */
export function isClosed(text: string): boolean {
  const m = /^## Tasks[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text);
  if (!m) return false;
  const lines = m[1].split(/\r?\n/).filter((l) => /^T\d+\b/.test(l));
  return lines.length > 0 && lines.every((l) => /\b(done|dropped)\b/i.test(l));
}

export function readTaskFile(projectRoot: string, taskFile: string): string | undefined {
  try {
    return readFileSync(join(projectRoot, taskFile), "utf8");
  } catch {
    return undefined;
  }
}

const openFile = (projectRoot: string, d: Declaration) => {
  if (!d.taskFile) return false;
  const text = readTaskFile(projectRoot, d.taskFile);
  return text !== undefined && !isClosed(text);
};

/** The declaration that counts now: made after the current user message, else the latest naming an open task file. */
export function validDeclaration(state: TaskState, projectRoot: string): Declaration | undefined {
  for (let i = state.declarations.length - 1; i >= 0; i--) {
    const d = state.declarations[i];
    if (d.prompt === state.prompt) return d;
    if (openFile(projectRoot, d)) return d;
  }
  return undefined;
}

/** The open task file of section 5, for the guards' `task` field. */
export function openTask(state: TaskState, projectRoot: string): { file: string; level: TaskLevel } | undefined {
  for (let i = state.declarations.length - 1; i >= 0; i--) {
    const d = state.declarations[i];
    if (d.taskFile && openFile(projectRoot, d)) return { file: d.taskFile, level: d.level };
  }
  return undefined;
}

type Entry = { type?: string; customType?: string; data?: unknown; message?: { role?: string; toolName?: string; details?: unknown } };

/** Rebuilds the state from the branch entries: `qbit_declare` results and the data-change entries. */
export function rebuild(entries: readonly unknown[]): TaskState {
  const state = newTaskState();
  for (const raw of entries) {
    const e = raw as Entry;
    if (e?.type === "message" && e.message?.role === "toolResult" && e.message.toolName === "qbit_declare") {
      const d = (e.message.details as { declaration?: Partial<Declaration> } | undefined)?.declaration;
      if (d && d.level && d.interface && Array.isArray(d.rulesAtStake)) {
        const risk = Array.isArray(d.risk) ? d.risk.filter((n): n is number => Number.isInteger(n)) : [];
        record(state, { taskFile: d.taskFile, level: d.level, rulesAtStake: d.rulesAtStake, interface: d.interface, risk, prompt: -1 });
      }
    } else if (e?.type === "custom" && e.customType === DATA_CHANGE_ENTRY) {
      const file = (e.data as { file?: unknown } | undefined)?.file;
      if (typeof file === "string" && !state.dataChangeAsked.includes(file)) state.dataChangeAsked.push(file);
    }
  }
  return state;
}
