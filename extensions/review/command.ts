// D32 review, R4: /qbit-review and the proposal file (docs/build/review/01-review.md section 6).
// Code finds the evidence and writes the file; the model only replaces each TO WRITE.
// Pi API used (through the caller): `registerCommand`, `sendUserMessage`, `ctx.hasUI`, `ctx.ui.notify`.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { dueNotice, latestProposalDate } from "./due.ts";
import { findPatterns, readEvents, type Pattern, type PatternId } from "./patterns.ts";

export const REVIEW_RULES = resolve(fileURLToPath(new URL("../../rules/review.md", import.meta.url)));
export const TO_WRITE = "TO WRITE";

const TITLES: Record<PatternId, string> = {
  error: "Error",
  "repeated-denial": "Repeated denial",
  "declined-confirmation": "Declined confirmation",
  "always-confirmed": "Always confirmed",
  "recurring-notice": "Recurring notice",
  "cap-reached": "Event log at its cap",
};

/** `<home>/proposals/<YYYY-MM-DD>.md`, or `-2`, `-3` and so on when it exists. */
export function proposalPath(home: string, now: Date): string {
  const day = now.toISOString().slice(0, 10);
  const dir = join(home, "proposals");
  let path = join(dir, `${day}.md`);
  for (let n = 2; existsSync(path); n++) path = join(dir, `${day}-${n}.md`);
  return path;
}

function example(e: Pattern["examples"][number]): string {
  const { session: _session, ...rest } = e;
  return `- \`${JSON.stringify(rest)}\``;
}

function section(n: number, p: Pattern): string {
  const lines = [`## P${n}. ${TITLES[p.id]}: ${p.key}`, "", "Status: pending"];
  if (p.id === "cap-reached") {
    lines.push("Rule: event log (events.ts)", `Evidence: ${p.key} reached the 5 MB cap; later events of that month were not written.`);
  } else {
    lines.push(
      `Rule: ${p.guard}`,
      `Evidence: ${p.count} records in ${p.sessions} sessions, ${p.projects} projects, ${p.first} to ${p.last}. Examples:`,
      ...p.examples.map(example),
    );
  }
  lines.push(`Change: ${TO_WRITE}`, `Confirm with: ${TO_WRITE}`, "Applies to: qbit-ai package");
  return lines.join("\n");
}

export type ReviewRun = { path: string; proposals: number; message?: string };

export function runReview(home: string, now: Date): ReviewRun {
  const since = latestProposalDate(home);
  const read = readEvents(home, since);
  const patterns = findPatterns(read.events, read.capped);
  const day = now.toISOString().slice(0, 10);
  const head = [
    `# Review ${day}`,
    "",
    `Events read: ${since ? since.toISOString() : "all"} to ${now.toISOString()}, ${read.events.length} records ` +
      `(${read.trialsSkipped} trial records skipped, ${read.badLines} unreadable lines).`,
  ].join("\n");
  const body = patterns.length ? patterns.map((p, i) => section(i + 1, p)).join("\n\n") : "No proposals.";
  const path = proposalPath(home, now);
  mkdirSync(join(home, "proposals"), { recursive: true });
  writeFileSync(path, `${head}\n\n${body}\n`, { encoding: "utf8", flag: "wx" });
  if (!patterns.length) return { path, proposals: 0 };
  const message =
    `Run the qbit-ai review. Read ${REVIEW_RULES} and follow it for the proposal file ${path}: ` +
    `replace each "${TO_WRITE}" in that file and edit nothing else.`;
  return { path, proposals: patterns.length, message };
}

type PiLike = {
  registerCommand(name: string, options: { description: string; handler: (args: string, ctx: any) => unknown }): void;
  sendUserMessage(content: string): void;
};
type UiCtx = { hasUI?: boolean; ui?: { notify(message: string, level?: string): void } };
type ReviewOptions = { home: () => string; now?: () => Date; isChild: () => boolean };

const notify = (ctx: UiCtx, message: string, level: string) => {
  try {
    if (ctx.hasUI) ctx.ui?.notify(message, level);
    else console.error(message);
  } catch {
    // printing never changes the outcome
  }
};

/** Registers /qbit-review; returns the session-start hook for the due notice (R3). */
export function registerReview(pi: PiLike, opts: ReviewOptions) {
  const now = opts.now ?? (() => new Date());
  pi.registerCommand("qbit-review", {
    description: "Review the qbit-ai guard events and write a proposal file for the owner to approve or reject",
    handler: async (_args: string, ctx: UiCtx) => {
      let run: ReviewRun;
      try {
        run = runReview(opts.home(), now());
      } catch (e) {
        notify(ctx, `qbit review failed: ${(e as Error).message}`, "error");
        return;
      }
      notify(ctx, `qbit review: ${run.path} (${run.proposals} proposals)`, "info");
      if (run.message) pi.sendUserMessage(run.message);
    },
  });
  return {
    sessionStart(ctx: UiCtx) {
      try {
        if (!ctx.hasUI) return;
        const line = dueNotice(opts.home(), now(), opts.isChild());
        if (line) ctx.ui?.notify(line, "info");
      } catch {
        // a broken notice never feeds the review it announces
      }
    },
  };
}
