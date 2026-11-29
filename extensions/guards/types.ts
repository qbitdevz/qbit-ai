import type { TaskState } from "./task-state.ts";
// Shared types of the wave 1 guards (docs/build/wave1/00-foundation.md section 2). No Pi imports.

export type GuardId = "A03" | "A04" | "A08" | "A12" | "A14" | "A15" | "A16" | "R08" | "R09" | "R12" | "R15" | "R21" | "R25" | "R35" | "R44" | "R45" | "F0";
export const GUARD_IDS: readonly GuardId[] = ["A03", "A04", "A08", "A12", "A14", "A15", "A16", "R08", "R09", "R12", "R15", "R21", "R25", "R35", "R44", "R45", "F0"];

export type Settings = {
  /** `guards.<ID>`: only values from the home file count. Missing means on. */
  guards: Partial<Record<GuardId, "on" | "off">>;
  interface: { extensions?: string[]; exclude?: string[] };
  writerAgents: string[];
  contract: { path?: string };
  /** `modules.bcdd`: home file only; "on" or "off" wins over detection (docs/build/phase4/03-method-module.md section 2). Missing means auto. */
  modules: { bcdd?: "on" | "off" };
  /** `integrations.vault`: home file only; the name of a tool that uses a credential without showing it. A12 names it in its message. */
  integrations: { vault?: string };
  /** `close.docExtensions`: home file only; extensions that need no risk line at close, added to the built-in list (docs/build/phase4/04-size-risk-close.md 3.3). */
  close: { docExtensions?: string[] };
  /** `testRunners`: home file only; commands (one or more words) that count as test commands for the evidence ledger, added to the known runners (docs/build/phase4/05-claims-against-events.md 3.2). */
  testRunners: string[];
};

export const DEFAULT_WRITER_AGENTS: readonly string[] = ["worker", "gentle-ai-worker", "jd-fix-agent"];

export type TaskLevel = "Routine" | "Tracked" | "Sensitive";

/** What the runner of workers lets the delegation guards see (docs/build/delegation/02-wave2-guards.md section 1). */
export type DelegationSource = {
  running(): { id: string; agent: string; surfaces: string[] }[];
  continuable(unit: string, cwd: string): { id: string; status: string } | undefined;
};

/** The view of delegation one guard call gets. */
export type DelegationView = {
  running: { id: string; agent: string; surfaces: string[] }[];
  continuable(unit: string): { id: string; status: string } | undefined;
  /** `subagent_run` calls of the assistant message being executed, this call included. */
  siblings: { agent: string; surfaces: string[] }[];
  /** R12: the context is at or above the line. */
  backstop: boolean;
};

export type GuardInput = {
  tool: string;
  input: Record<string, unknown>;
  paths: string[];
  command?: string;
  cwd: string;
  projectRoot: string;
  vcs: "git" | "none";
  isChild: boolean;
  settings: Settings;
  task?: { file: string; level: TaskLevel };
  /** `organic` or `full-delegation`, from QBIT_MODE. */
  mode?: "organic" | "full-delegation";
  delegation?: DelegationView;
  /** A worker's own allowed edit surfaces (QBIT_AI_SURFACES); only set in a child process. */
  surfaces?: string[];
  /** Session task state (piece 1 section 6), owned by the runner; A14 reads it. */
  taskState?: TaskState;
  /** Persists that the first post-Data-change command of a task file asked (R44); the runner's. */
  markDataChangeAsked?: (file: string) => void;
};

/** `detail` (proposed) is what the event log records; without it the reason is recorded, cut to 200 characters. */
export type GuardVerdict =
  | { kind: "allow" }
  | { kind: "deny"; id: string; reason: string; detail?: string }
  | { kind: "confirm"; id: string; title: string; question: string; reason: string; detail?: string; onConfirmed?: () => void };

/** A notice never blocks; its text is appended to the call's result. */
export type GuardNotice = { kind: "notice"; id: string; text: string; detail?: string; outcome?: "notice" | "error" };

export type GuardResult = GuardVerdict | GuardNotice;

export type GuardDef = {
  id: GuardId | "R44-hard"; // "R44-hard" is always on: not in GUARD_IDS, so no setting switches it off (D35)
  /** The guard belongs to an optional module and runs only while that module is on for the session. */
  module?: "bcdd";
  run: (input: GuardInput) => GuardResult;
};

export type EventOutcome = "denied" | "confirmed" | "declined" | "blocked-no-ui" | "notice" | "error" | "declared" | "closed";

export type GuardEvent = {
  v: 1;
  ts: string;
  guard: string;
  outcome: EventOutcome;
  tool: string;
  project: string;
  session: string;
  child: boolean;
  detail: string;
  /** Set only by trial runs (QBIT_TRIAL=1); missing means not a trial (docs/build/review/01-review.md R1). */
  trial?: true;
};
