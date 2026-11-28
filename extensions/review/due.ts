// D32 review, R3: the due notice at session start (docs/build/review/01-review.md section 5).
// Pure: no Pi imports, no model. Never throws; any failure means no notice.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { readEvents } from "./patterns.ts";

export const DUE_DAYS = 30;
export const DUE_EVENTS = 50;

const PROPOSAL_FILE = /^(\d{4}-\d{2}-\d{2})(?:-\d+)?\.md$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of the day named by the newest proposal file, or undefined when there is none. */
export function latestProposalDate(home: string): Date | undefined {
  try {
    const dates = readdirSync(join(home, "proposals"))
      .map((f) => PROPOSAL_FILE.exec(f)?.[1])
      .filter((d): d is string => d !== undefined)
      .sort();
    const last = dates[dates.length - 1];
    return last ? new Date(`${last}T00:00:00.000Z`) : undefined;
  } catch {
    return undefined;
  }
}

export function dueNotice(home: string, now: Date, isChild: boolean): string | undefined {
  try {
    if (isChild) return undefined;
    const proposal = latestProposalDate(home);
    const { events, unreadable } = readEvents(home, proposal);
    if (unreadable) return undefined;
    const first = events.length ? events.map((e) => e.ts).sort()[0] : undefined;
    const last = proposal ?? (first ? new Date(first) : undefined);
    if (!last) return undefined;
    const days = Math.floor((now.getTime() - last.getTime()) / DAY_MS);
    const count = events.length;
    if (days < DUE_DAYS && count <= DUE_EVENTS) return undefined;
    return `qbit: review due (${days} days, ${count} events). Run /qbit-review.`;
  } catch {
    return undefined;
  }
}
