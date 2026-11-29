// R25, claims against events (docs/build/phase4/05-claims-against-events.md 3.3 to 3.5). Pure: no Pi imports.
// What the closing report claims is compared with the evidence ledger: the structured `checks` of the close (a pass without a run
// after the last edit is refused), the closing text (a notice), and a worker's reported checks (a notice when none was re-run).
import { findClaims, type ClaimPattern } from "../core/claims.ts";
import { commandKey, isTestCommand, lastCodeWriteSeq, sameCommand, simpleKeys, type LedgerEntry, type Reported } from "./ledger.ts";

export const R25_ID = "R25";

/** What the guard knows when a close or a final message is judged. */
export type EvidenceFacts = {
  entries: readonly LedgerEntry[];
  /** The ledger's sequence number at the last user message: a worker's report before it was dealt with then. */
  sinceSeq: number;
  /** The task file's `Test runner:` command, when it names one. */
  runner?: string;
  /** The task file says `Test runner: none`. */
  noRunner: boolean;
  /** A path is documentation (it cannot break a test, so it does not make a pass stale). */
  isDoc: (path: string) => boolean;
  /** `guards.R25` is not off: refusals and notices apply. The facts the report prints are taken from the ledger either way. */
  r25On: boolean;
};

export type CheckClaim = { text: string; command?: string; result?: "pass" | "fail" | "not run" };
export type Notice = { text: string; detail: string };

export type CheckJudgement = {
  /** `R25 Refused: ...` rows. */
  rows: string[];
  notices: Notice[];
  /** The Checks line items: the claim as the ledger supports it. */
  printed: string[];
};

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * The checks the model listed, parsed: `command: pass|fail|not run`, with detail allowed after the result word (`npm test: pass 12/12`):
 * a claim must not escape the judgement by adding words. `passed` and `failed` read as `pass` and `fail`. One that does not parse is kept as written.
 */
export function parseCheck(raw: string): CheckClaim {
  const text = raw.replace(/\s+/g, " ").trim();
  const m = /^(.+?)\s*[:=-]\s*(pass(?:ed)?|fail(?:ed)?|not run)(?![A-Za-z])(.*)$/i.exec(text);
  if (!m) return { text };
  const word = m[2].toLowerCase();
  const result = (word.startsWith("pass") ? "pass" : word.startsWith("fail") ? "fail" : "not run") as CheckClaim["result"];
  return { text: `${m[1]} ${result}${m[3]}`.trim(), command: m[1].trim(), result };
}

/** A command ran when the whole command or any simple command inside it (`cd s && node --test a.js | tail`) is the one named. */
const named = (e: LedgerEntry, key: string): boolean => e.command !== undefined && (sameCommand(key, commandKey(e.command)) || simpleKeys(e.command).some((k) => sameCommand(key, k)));

const ranCommands = (entries: readonly LedgerEntry[], key: string) => entries.filter((e) => (e.kind === "command" || e.kind === "commit") && named(e, key));

/** Compares the claims of `checks` with the ledger: a `pass` needs a passing run after the last edit of a code file. */
export function judgeChecks(claims: readonly CheckClaim[], ev: EvidenceFacts): CheckJudgement {
  const rows: string[] = [];
  const notices: Notice[] = [];
  const printed: string[] = [];
  const lastEdit = lastCodeWriteSeq(ev.entries, ev.isDoc);
  for (const c of claims) {
    if (c.command === undefined || c.result === undefined) {
      // the form is the contract of the field (`command: pass|fail|not run`): a claim in other words cannot be set against an event
      printed.push(`${cut(c.text, 60)} not verified`);
      rows.push(`R25 Refused: check "${cut(c.text, 80)}" is not "<command>: pass|fail|not run". Write the command you ran, a colon and the result word.`);
      continue;
    }
    // a note in brackets after the command (`npm test (in a copy)`) is not part of it
    const key = commandKey(c.command.replace(/\s*\([^)]*\)\s*$/, ""));
    const ran = ranCommands(ev.entries, key);
    if (c.result === "pass") {
      // a model describes the run it made ("node --test in a copy"): a pass on a test command is held by any passing test run after
      // the last edit; what the guard must catch is a pass with no run behind it. Another command needs its own run.
      const held = ran.some((e) => e.ok && e.seq > lastEdit) || (isTestCommand(c.command) && ev.entries.some((e) => e.kind === "command" && e.isTest && e.ok && e.seq > lastEdit));
      if (held) printed.push(c.text);
      else {
        printed.push(`${c.command} not verified`);
        rows.push(`R25 Refused: "${cut(c.command, 80)}" is reported as pass, but this session holds no passing run after your last edit. Give the exact command you ran, run it again, or report it as not run.`);
      }
      continue;
    }
    printed.push(c.text);
    if (c.result === "fail" && !ran.some((e) => !e.ok)) {
      notices.push({ text: `R25 "${cut(c.command, 80)}" is reported as fail, but this session holds no failing run of it. Say what actually happened.`, detail: `fail without run: ${cut(c.command, 80)}` });
    }
  }
  if (ev.noRunner) {
    const named = claims.find((c) => c.command !== undefined && c.result !== undefined && c.result !== "not run" && isTestCommand(c.command));
    if (named) notices.push({ text: `R25 The task file says Test runner: none, but the checks name a test command: "${cut(named.command!, 80)}".`, detail: "test command with Test runner none" });
  }
  return { rows: ev.r25On ? rows : [], notices: ev.r25On ? notices : [], printed };
}

/** The passing test run after the last code edit, or the last failing one, as an observed fact; undefined when no test command ran since. */
export function observedTest(ev: EvidenceFacts): { command: string; ok: boolean } | undefined {
  const lastEdit = lastCodeWriteSeq(ev.entries, ev.isDoc);
  for (let i = ev.entries.length - 1; i >= 0; i--) {
    const e = ev.entries[i];
    if (e.seq <= lastEdit) return undefined;
    if (e.kind === "command" && e.isTest && e.command) return { command: e.command, ok: e.ok };
  }
  return undefined;
}

// ---- the closing text

const NEEDS: Record<string, string> = {
  tests: "no passing test run after your last edit",
  reviewed: "no review run",
  verified: "no passing run after your last edit and no verification run",
  independent: "no verification run",
};

/**
 * The claims of the closing text that the ledger does not hold. A review or a verification is held by a worker run of that role
 * (`review`, `verify`); a test pass by a passing test command after the last code edit. Plain "verified" also accepts any passing
 * command after the last edit (running something is a verification of a kind); "independent verification" needs the verify run.
 */
export function proseNotices(text: string, patterns: readonly ClaimPattern[], ev: EvidenceFacts): Notice[] {
  const lastEdit = lastCodeWriteSeq(ev.entries, ev.isDoc);
  const after = ev.entries.filter((e) => e.seq > lastEdit);
  const held: Record<string, boolean> = {
    tests: after.some((e) => e.kind === "command" && e.isTest && e.ok),
    reviewed: ev.entries.some((e) => e.kind === "subagent" && e.agent === "review"),
    independent: ev.entries.some((e) => e.kind === "subagent" && e.agent === "verify"),
    verified: ev.entries.some((e) => e.kind === "subagent" && e.agent === "verify") || after.some((e) => e.kind === "command" && e.ok),
  };
  const out: Notice[] = [];
  for (const claim of findClaims(text, patterns)) {
    if (held[claim.kind]) continue;
    const detail = claim.kind === "tests" ? "claim tests" : claim.kind === "reviewed" ? "claim review" : "claim verified";
    out.push({ text: `Your closing text says "${claim.quote}" but this session shows ${NEEDS[claim.kind]}. Correct it or run it.`, detail });
  }
  return out;
}

// ---- a worker's report

/** The spot check of A02: reports of workers in this request, and whether the parent re-ran any command each one reported. */
export function spotCheck(ev: EvidenceFacts): { reported: Reported[]; unchecked: Reported[] } | undefined {
  const runs = ev.entries.filter((e) => e.kind === "subagent" && e.seq >= ev.sinceSeq && (e.reported?.length ?? 0) > 0);
  if (runs.length === 0) return undefined;
  const reported: Reported[] = [];
  const unchecked: Reported[] = [];
  for (const run of runs) {
    const keys = run.reported!.map((r) => commandKey(r.command));
    reported.push(...run.reported!);
    const rerun = ev.entries.some(
      (e) =>
        e.kind === "command" &&
        e.seq > run.seq &&
        e.command !== undefined &&
        // the same command, or a test command for a reported test command (the worker's `node --test` and the parent's `npm test` are the one suite)
        (keys.some((k) => named(e, k) || simpleKeys(e.command!).some((s) => sameCommand(s, k))) || (e.isTest === true && keys.some((k) => isTestCommand(k)))),
    );
    if (!rerun) unchecked.push(run.reported![0]);
  }
  return { reported, unchecked };
}

export function spotNotice(unchecked: Reported): Notice {
  return { text: `A worker reported "${cut(unchecked.command, 80)}: ${cut(unchecked.result, 40)}"; you have not re-run any reported command (A02).`, detail: "no spot check" };
}
