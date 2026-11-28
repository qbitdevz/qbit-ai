// A14, the declaration guard (docs/build/wave1/01-declaration-guard.md). No Pi imports.
// `declare` is what the `qbit_declare` tool does; `A14` is the write check. State lives in task-state.ts.
import { posix } from "node:path";
import {
  LEVEL_RANK,
  parseHeader,
  readTaskFile,
  record,
  validDeclaration,
  type Declaration,
  type Interface,
  type TaskState,
} from "./task-state.ts";
import type { GuardDef, GuardInput, TaskLevel } from "./types.ts";
import { toolDeclaration } from "../core/declarations.ts";

/** The description of `qbit_declare`: rules/records/TOOL-qbit_declare.md. */
export const DECLARE_DESCRIPTION = toolDeclaration("qbit_declare").description;

export const LEVELS: readonly TaskLevel[] = ["Routine", "Tracked", "Sensitive"];
export const INTERFACES: readonly Interface[] = ["none", "existing screen", "new screen"];

export const BLOCK_NO_DECLARATION = "A14 Blocked: call qbit_declare before the first write of this task.";
export const blockMissingTaskFile = (file: string) => `A14 Blocked: the task file ${file} does not exist yet. Write it first.`;

export type DeclareResult = {
  content: { type: "text"; text: string }[];
  details: { declaration?: Omit<Declaration, "prompt">; refused?: true };
  isError?: true;
  /** What the runner writes to the event log. */
  event: { outcome: "denied" | "declared"; detail: string };
  /** With `defer`, an accepted declaration is recorded only when the caller runs this (D37). */
  commit?: () => void;
};

const refuse = (text: string, detail: string): DeclareResult => ({
  content: [{ type: "text", text }],
  details: { refused: true },
  isError: true,
  event: { outcome: "denied", detail },
});

/** Project-relative `odd/tasks/<...>.md`, or undefined. */
export function normaliseTaskFile(raw: unknown): string | undefined {
  if (typeof raw !== "string" || raw.trim() === "") return undefined;
  const norm = posix.normalize(raw.trim().replaceAll("\\", "/"));
  if (norm.startsWith("../") || norm.startsWith("/") || /^[A-Za-z]:/.test(norm)) return undefined;
  return norm.startsWith("odd/tasks/") && norm.toLowerCase().endsWith(".md") && norm.length > "odd/tasks/.md".length
    ? norm
    : undefined;
}

export function declare(
  params: Record<string, unknown>,
  state: TaskState,
  projectRoot: string,
  opts: { defer?: boolean } = {},
): DeclareResult {
  const p = params ?? {};
  const level = p.level as TaskLevel;
  const iface = p.interface as Interface;
  const rules = p.rulesAtStake;
  const understood = typeof p.understood === "string" ? p.understood.trim() : "";
  if (
    understood === "" ||
    typeof p.assumed !== "string" ||
    !LEVELS.includes(level) ||
    !INTERFACES.includes(iface) ||
    !Array.isArray(rules) ||
    !rules.every((r) => typeof r === "string" && /^RN-\d+$/.test(r)) ||
    typeof p.reason !== "string"
  ) {
    return refuse(
      "A14 Refused: understood, assumed, level, rulesAtStake (RN-nn), interface and reason are all required, with their listed values.",
      "invalid parameters",
    );
  }
  const declaredRules = [...new Set(rules as string[])];
  const reason = p.reason.trim();
  if (declaredRules.length > 0 && level === "Routine") {
    return refuse(
      `A14 Refused: business rules are at stake (${declaredRules.join(", ")}), so the level is at least Tracked.`,
      "rules at stake at Routine",
    );
  }
  if (iface === "new screen" && level === "Routine") {
    return refuse(
      "A14 Refused: a new screen adds behavior a person can see, so the level is at least Tracked.",
      "new screen at Routine",
    );
  }
  if (level !== "Routine" && reason === "") {
    return refuse("A14 Refused: a Tracked or Sensitive task needs a reason for its level.", "no reason for the level");
  }
  const taskFile = normaliseTaskFile(p.taskFile);
  if (level !== "Routine" && taskFile === undefined) {
    return refuse("A14 Refused: a Tracked or Sensitive task names its task file under odd/tasks/.", "no task file");
  }

  // Never lower: the level kept is the higher of declared and header, the rules are the union.
  let keptLevel: TaskLevel = level;
  let keptRules = declaredRules;
  let fromHeader = "";
  const fileText = taskFile ? readTaskFile(projectRoot, taskFile) : undefined;
  if (taskFile && fileText !== undefined) {
    const h = parseHeader(fileText);
    if (h.level && LEVEL_RANK[h.level] > LEVEL_RANK[level]) keptLevel = h.level;
    keptRules = [...new Set([...declaredRules, ...h.rules])].sort();
    const same = keptLevel === level && keptRules.length === declaredRules.length;
    if (!same) fromHeader = `Level and rules at stake from ${taskFile}: ${keptLevel} | ${keptRules.join(", ") || "none"}.`;
  }

  const lines = [`Understood: ${understood}  Assumed: ${p.assumed}`];
  if (iface !== "none") lines.push(`Interface: ${iface}`);
  if (keptLevel !== "Routine") {
    lines.push(`Level ${keptLevel} | RN ${keptRules.join(", ") || "none"} | ${reason || "from the task file"}`);
  }
  if (fromHeader) lines.push(fromHeader);

  const declaration = { taskFile, level: keptLevel, rulesAtStake: keptRules, interface: iface };
  const commit = () => record(state, { ...declaration, prompt: state.prompt });
  if (!opts.defer) commit();
  return {
    content: [{ type: "text", text: lines.join("\n") }],
    details: { declaration },
    event: { outcome: "declared", detail: `${keptLevel} ${iface}` },
    ...(opts.defer ? { commit } : {}),
  };
}

const lowerIfWindows = (root: string, s: string) => (/^[A-Za-z]:/.test(root) ? s.toLowerCase() : s);

function underOdd(projectRoot: string, path: string): boolean {
  const root = projectRoot.replace(/\/+$/, "");
  return lowerIfWindows(root, path).startsWith(lowerIfWindows(root, root) + "/odd/");
}

function run(input: GuardInput) {
  if (input.isChild) return { kind: "allow" as const };
  const writer =
    input.tool === "subagent_run" &&
    typeof input.input.agent === "string" &&
    input.settings.writerAgents.includes(input.input.agent);
  if (input.tool !== "write" && input.tool !== "edit" && !writer) return { kind: "allow" as const };

  const d = input.taskState ? validDeclaration(input.taskState, input.projectRoot) : undefined;
  if (!d) {
    return { kind: "deny" as const, id: "A14", reason: BLOCK_NO_DECLARATION, detail: "no declaration" };
  }
  if (d.level !== "Routine" && d.taskFile && readTaskFile(input.projectRoot, d.taskFile) === undefined) {
    const outside = input.paths.length === 0 || input.paths.some((p) => !underOdd(input.projectRoot, p));
    if (outside) {
      return {
        kind: "deny" as const,
        id: "A14",
        reason: blockMissingTaskFile(d.taskFile),
        detail: "missing task file",
      };
    }
  }
  return { kind: "allow" as const };
}

export const A14: GuardDef = { id: "A14", run };
