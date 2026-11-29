// The evidence ledger (docs/build/phase4/05-claims-against-events.md 3.1 and 3.2). Pure: no Pi imports.
// One entry per tool result the harness saw: what ran, whether it succeeded, what it wrote. Facts, never content: the output of a
// command is not stored, and a command is stored redacted. Units 6, 8, 9 and 10 read this ledger; it is built here and nowhere else.
import { redact } from "../memory/redact.ts";
import { simpleCommands } from "./r44-parse.ts";

/** The custom session entry the ledger is persisted with (`pi.appendEntry`), one per ledger entry. */
export const EVIDENCE_ENTRY = "qbit-evidence";
export const LEDGER_CAP = 500;
export const COMMAND_MAX = 300;
/** At most this many `<command>: <result>` lines are kept from a worker's report. */
export const REPORTED_MAX = 8;
const RESULT_MAX = 120;

export type LedgerKind = "command" | "write" | "read" | "subagent" | "commit" | "declare" | "close";
const KINDS: readonly LedgerKind[] = ["command", "write", "read", "subagent", "commit", "declare", "close"];

export type Reported = { command: string; result: string };

export type LedgerEntry = {
  seq: number;
  /** Milliseconds since the epoch. */
  at: number;
  tool: string;
  kind: LedgerKind;
  /** Normalized (one line, redacted, at most 300 characters). */
  command?: string;
  /** Not `isError`. */
  ok: boolean;
  /** Project-relative paths written (a write or edit), or touched by a worker. */
  paths?: string[];
  isTest?: boolean;
  /** A worker run: its id, its role, and the `<command>: <result>` lines of its report. */
  runId?: string;
  agent?: string;
  reported?: Reported[];
};

export type NewEntry = Omit<LedgerEntry, "seq" | "at">;

// ---- commands

/** One line, credentials replaced, at most 300 characters. */
export function normalizeCommand(raw: string): string {
  const one = redact(raw.replace(/\s+/g, " ").trim()).text;
  return one.length > COMMAND_MAX ? one.slice(0, COMMAND_MAX) : one;
}

const CD_PREFIX = /^cd\s+(?:"[^"]*"|'[^']*'|\S+)\s*(?:&&|;)\s*/;
const ENV_PREFIX = /^(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+)+/;

/** The command with `cd x &&` and `NAME=value` prefixes removed, for comparing a claim with what ran. */
export function commandKey(raw: string): string {
  let c = normalizeCommand(raw);
  for (let i = 0; i < 4; i++) {
    const next = c.replace(CD_PREFIX, "").replace(ENV_PREFIX, "");
    if (next === c) break;
    c = next;
  }
  return c;
}

/** A claim names a command that ran when it equals it, or is a prefix of it at a word boundary (`npm test` for `npm test -- --x`). */
export function sameCommand(claimKey: string, ranKey: string): boolean {
  return claimKey !== "" && (ranKey === claimKey || ranKey.startsWith(`${claimKey} `));
}

const KNOWN_RUNNERS: readonly string[][] = [
  ["npm", "test"],
  ["npm", "run", "test"],
  ["pnpm", "test"],
  ["yarn", "test"],
  ["node", "--test"],
  ["npx", "vitest"],
  ["npx", "jest"],
  ["pytest"],
  ["python", "-m", "pytest"],
  ["python3", "-m", "pytest"],
  ["go", "test"],
  ["cargo", "test"],
  ["dotnet", "test"],
  ["mvn", "test"],
  ["gradle", "test"],
  ["make", "test"],
];

const wordsOf = (runner: string): string[] => runner.trim().split(/\s+/).filter((w) => w !== "");

/**
 * True when one of the simple commands of `command` starts with a known test runner, with the task file's `Test runner:` value
 * or with one of the home setting `testRunners`. `cd x &&`, `NAME=value` and pipes are read through (r44-parse splits them);
 * `echo npm test` and `git log --grep=test` are not test commands.
 */
export function isTestCommand(command: string, opts: { runner?: string; extra?: readonly string[] } = {}): boolean {
  const runners = [...KNOWN_RUNNERS];
  for (const r of [opts.runner, ...(opts.extra ?? [])]) {
    if (r && r.trim() !== "" && r.trim().toLowerCase() !== "none") runners.push(wordsOf(r));
  }
  let simples: ReturnType<typeof simpleCommands>;
  try {
    simples = simpleCommands(command);
  } catch {
    return false;
  }
  return simples.some((s) => {
    const words = [s.name, ...s.args];
    // the executable is compared by its base name, as r44-parse gives it (`./scripts/check.sh` is `check.sh`)
    return runners.some((r) => r.length > 0 && r.every((w, i) => (i === 0 ? words[0] === (w.split(/[\\/]/).pop() ?? w).toLowerCase() : words[i] === w)));
  });
}

/** The task file header's `Test runner:` value: a command (in backticks, or the text up to a bracket or full stop), `none`, or nothing. */
export function parseTestRunner(taskText: string): { runner?: string; none: boolean } {
  const head = taskText.split(/\r?\n## /)[0];
  const m = /Test runner:[ \t]*([^\r\n]*)/i.exec(head);
  if (!m) return { none: false };
  const raw = m[1].trim();
  if (/^none\b/i.test(raw)) return { none: true };
  const tick = /^`([^`]+)`/.exec(raw);
  if (tick) return { runner: tick[1].trim(), none: false };
  if (raw === "" || raw.includes("<")) return { none: false };
  const plain = raw.replace(/\s+\(.*$/, "").replace(/\.\s.*$/, "").replace(/\.$/, "").trim();
  return plain === "" ? { none: false } : { runner: plain, none: false };
}

/** The simple commands of a command as plain words, redirections dropped: `cd s && node --test a.js 2>&1 | grep x` holds `node --test a.js`. */
export function simpleKeys(command: string): string[] {
  try {
    return simpleCommands(command).map((s) => [s.name, ...s.args].filter((w) => !/^\d*[<>]/.test(w)).join(" "));
  } catch {
    return [];
  }
}

/** A command whose exit status is not its own: it ends in another command (a pipe, `;`, `||`) or runs in the background. */
const statusUnreliable = (command: string): boolean => /\|\||[|;]|(?<!&)&(?!&)/.test(command);

const FAILURE_MARKERS: readonly RegExp[] = [
  /^\s*(?:#|ℹ)\s*fail\s+[1-9]/im, // node:test and TAP
  /\b[1-9]\d*\s+(?:failed|failing|failures?)\b/i, // jest, pytest, mocha, go
  /^\s*(?:FAIL|not ok)\b/m,
  /✖|npm ERR!|ERR_MODULE_NOT_FOUND|Cannot find (?:module|package)/,
];

/** The output of a test run says that it failed. Read once and dropped. */
export function outputFailed(text: string): boolean {
  return FAILURE_MARKERS.some((re) => re.test(text));
}

// ---- a worker's report

/** Commands a worker reports: the first word is a tool that runs checks, so `status: completed` and `Note: x` are not commands. */
const COMMAND_WORDS = new Set(["npm", "pnpm", "yarn", "npx", "node", "python", "python3", "pytest", "go", "cargo", "dotnet", "mvn", "gradle", "make", "tsc", "eslint", "ruff", "bash", "sh", "deno", "bun", "git", "./scripts"]);

/** The `<command>: <observed result>` lines of a worker's report (the form of gentle-ai's verification contract), at most 8. */
export function parseReported(text: string): Reported[] {
  const out: Reported[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, "");
    // `cmd` (a note) or `cmd` and some words, then `: result`; or a plain `cmd (a note): result`
    const m = /^`([^`]+)`[^:]*:\s+(\S.*)$/.exec(line) ?? /^(.+?)\s*:\s+(\S.*)$/.exec(line);
    if (!m) continue;
    const command = m[1].replace(/`/g, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
    const first = command.split(/\s+/)[0]?.toLowerCase() ?? "";
    if (!COMMAND_WORDS.has(first) && !isTestCommand(command)) continue;
    out.push({ command: normalizeCommand(command), result: m[2].trim().replace(/`$/, "").trim().slice(0, RESULT_MAX) });
    if (out.length >= REPORTED_MAX) break;
  }
  return out;
}

// ---- entries

export type CallFacts = {
  /** The tool name as the guards see it (no bridge prefix, lower case). */
  tool: string;
  input: Record<string, unknown>;
  isError: boolean;
  /** Paths of the call that are inside the project, relative to its root. */
  relPaths: string[];
  /** `details` of the result (a worker's id, status and touched files). */
  details?: unknown;
  /** The text of the result: read for a worker's report and for a test run behind a pipe, never stored. */
  text?: string;
};

const SUBAGENT_TOOLS = new Set(["subagent_run", "subagent_continue", "subagent_result"]);

const isCommit = (command: string): boolean => {
  try {
    return simpleCommands(command).some((s) => s.name === "git" && s.args[0] === "commit");
  } catch {
    return false;
  }
};

/** The ledger entry for one tool result, or undefined for a tool that is not recorded (reads, searches, status calls). */
export function entryFor(call: CallFacts, opts: { runner?: string; extra?: readonly string[] }): NewEntry | undefined {
  const ok = !call.isError;
  switch (call.tool) {
    case "bash": {
      if (typeof call.input.command !== "string") return undefined;
      const command = normalizeCommand(call.input.command);
      if (isCommit(call.input.command)) return { tool: "bash", kind: "commit", command, ok };
      const isTest = isTestCommand(call.input.command, opts);
      // `npm test 2>&1 | tail -30` exits 0 whatever the tests did: when the status is not the test's own, the output summary decides
      const verdict = isTest && ok && statusUnreliable(call.input.command) && call.text ? !outputFailed(call.text) : ok;
      return { tool: "bash", kind: "command", command, ok: verdict, isTest };
    }
    case "write":
    case "edit":
      return { tool: call.tool, kind: "write", ok, paths: call.relPaths };
    case "qbit_declare":
      return { tool: call.tool, kind: "declare", ok };
    case "qbit_close":
      return { tool: call.tool, kind: "close", ok };
    default: {
      if (!SUBAGENT_TOOLS.has(call.tool)) return undefined;
      const d = (call.details ?? {}) as { id?: unknown; touched?: unknown };
      const agent = typeof call.input.agent === "string" ? (call.input.agent === "writer" ? "worker" : call.input.agent) : undefined;
      const reported = call.text ? parseReported(call.text) : [];
      const touched = Array.isArray(d.touched) ? d.touched.filter((p): p is string => typeof p === "string") : [];
      return {
        tool: call.tool,
        kind: "subagent",
        ok,
        ...(typeof d.id === "string" ? { runId: d.id } : {}),
        ...(agent ? { agent } : {}),
        ...(touched.length > 0 ? { paths: touched } : {}),
        ...(reported.length > 0 ? { reported } : {}),
      };
    }
  }
}

// ---- the ledger

function valid(raw: unknown): LedgerEntry | undefined {
  if (raw === null || typeof raw !== "object") return undefined;
  const e = raw as Record<string, unknown>;
  if (!Number.isInteger(e.seq) || typeof e.at !== "number" || typeof e.tool !== "string" || typeof e.ok !== "boolean") return undefined;
  if (!(KINDS as readonly unknown[]).includes(e.kind)) return undefined;
  return e as unknown as LedgerEntry;
}

export function createLedger(now: () => number = Date.now) {
  let entries: LedgerEntry[] = [];
  let next = 0;
  return {
    /** Adds an entry and returns it (with its sequence number and time). The oldest beyond 500 are dropped. */
    add(e: NewEntry): LedgerEntry {
      const entry: LedgerEntry = { seq: next++, at: now(), ...e };
      entries.push(entry);
      if (entries.length > LEDGER_CAP) entries = entries.slice(entries.length - LEDGER_CAP);
      return entry;
    },
    /** Replaces the content with persisted entries (a resumed session); what is not an entry is skipped. */
    restore(list: readonly unknown[]): void {
      entries = list.map(valid).filter((e): e is LedgerEntry => e !== undefined).sort((a, b) => a.seq - b.seq).slice(-LEDGER_CAP);
      next = entries.length > 0 ? entries[entries.length - 1].seq + 1 : 0;
    },
    all: (): readonly LedgerEntry[] => entries,
    /** The sequence number the next entry will get. */
    nextSeq: () => next,
    clear(): void {
      entries = [];
      next = 0;
    },
  };
}

// ---- reading the ledger

const isWrite = (e: LedgerEntry) => e.ok && (e.kind === "write" || (e.kind === "subagent" && e.agent === "worker")) && (e.paths?.length ?? 0) > 0;

/** The sequence number of the last successful write of a file that is not documentation (a worker's touched files count), or -1. */
export function lastCodeWriteSeq(entries: readonly LedgerEntry[], isDoc: (path: string) => boolean): number {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (isWrite(e) && e.paths!.some((p) => !isDoc(p))) return e.seq;
  }
  return -1;
}
