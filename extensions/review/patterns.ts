// D32 review, R2: reads the event log and finds patterns (docs/build/review/01-review.md section 4).
// Pure: no Pi imports, no model. Never throws on bad input.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { EVENT_CAP_BYTES } from "../guards/events.ts";
import type { GuardEvent } from "../guards/types.ts";

// Thresholds of review-step.md section 4: starting estimates, corrected by the first real reviews.
export const REPEATED_DENIAL_MIN = 3;
export const REPEATED_DENIAL_SESSIONS_MIN = 2;
export const DECLINED_MIN = 3;
export const ALWAYS_CONFIRMED_MIN = 10;
export const RECURRING_NOTICE_MIN = 3;
export const EXAMPLES_MAX = 3;

const MONTH_FILE = /^\d{4}-\d{2}\.jsonl$/;

/** `unreadable`: the events folder exists but could not be listed. */
export type ReadResult = { events: GuardEvent[]; trialsSkipped: number; badLines: number; capped: string[]; unreadable: boolean };

export type PatternId =
  | "error"
  | "repeated-denial"
  | "declined-confirmation"
  | "always-confirmed"
  | "recurring-notice"
  | "cap-reached";

export type Pattern = {
  id: PatternId;
  key: string;
  guard: string;
  count: number;
  sessions: number;
  projects: number;
  first?: string;
  last?: string;
  examples: GuardEvent[];
};

/** A trial record: tagged by R1, or written before R1 from a trials/run.sh copy. */
export function isTrial(e: Partial<GuardEvent>): boolean {
  if (e.trial === true) return true;
  return typeof e.project === "string" && /(^|[\\/])qbit-trial-run-/.test(e.project);
}

/** Reads every month file from the month of `since` (all when absent), in month order. */
export function readEvents(home: string, since?: Date): ReadResult {
  const out: ReadResult = { events: [], trialsSkipped: 0, badLines: 0, capped: [], unreadable: false };
  const dir = join(home, "events");
  let names: string[];
  try {
    if (!existsSync(dir)) return out;
    names = readdirSync(dir).filter((f) => MONTH_FILE.test(f)).sort();
  } catch {
    out.unreadable = true;
    return out;
  }
  const fromMonth = since ? since.toISOString().slice(0, 7) : "";
  const sinceIso = since ? since.toISOString() : "";
  for (const name of names) {
    const file = join(dir, name);
    try {
      if (statSync(file).size >= EVENT_CAP_BYTES) out.capped.push(name);
    } catch {
      // a file that cannot be stat'ed is read below or skipped
    }
    if (name.slice(0, 7) < fromMonth) continue;
    let text: string;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const line of text.split("\n")) {
      if (line.trim() === "") continue;
      let rec: Partial<GuardEvent>;
      try {
        rec = JSON.parse(line);
      } catch {
        out.badLines++;
        continue;
      }
      if (!rec || typeof rec !== "object" || typeof rec.guard !== "string" || typeof rec.outcome !== "string" || typeof rec.ts !== "string") {
        out.badLines++;
        continue;
      }
      if (sinceIso && rec.ts <= sinceIso) continue;
      if (isTrial(rec)) {
        out.trialsSkipped++;
        continue;
      }
      out.events.push(rec as GuardEvent);
    }
  }
  return out;
}

/** R44 writes `<rule> <command>` (r44.ts detailOf); the rule is the text before the first space. */
const ruleOf = (detail: string) => detail.split(" ")[0] ?? "";

function group(events: GuardEvent[], keyOf: (e: GuardEvent) => string | undefined): Map<string, GuardEvent[]> {
  const m = new Map<string, GuardEvent[]>();
  for (const e of events) {
    const k = keyOf(e);
    if (k === undefined) continue;
    const list = m.get(k);
    if (list) list.push(e);
    else m.set(k, [e]);
  }
  return m;
}

function pattern(id: PatternId, key: string, list: GuardEvent[]): Pattern {
  const ts = list.map((e) => e.ts).sort();
  return {
    id,
    key,
    guard: list[0]?.guard ?? "",
    count: list.length,
    sessions: new Set(list.map((e) => e.session)).size,
    projects: new Set(list.map((e) => e.project)).size,
    first: ts[0],
    last: ts[ts.length - 1],
    examples: list.slice(0, EXAMPLES_MAX),
  };
}

export function findPatterns(events: GuardEvent[], capped: string[]): Pattern[] {
  const found: Pattern[] = [];
  const detail = (e: GuardEvent) => `${e.guard} ${e.detail}`;

  for (const [k, list] of group(events, (e) => (e.outcome === "error" ? detail(e) : undefined))) {
    found.push(pattern("error", k, list));
  }
  for (const [k, list] of group(events, (e) => (e.outcome === "denied" ? detail(e) : undefined))) {
    const p = pattern("repeated-denial", k, list);
    if (p.count >= REPEATED_DENIAL_MIN && p.sessions >= REPEATED_DENIAL_SESSIONS_MIN) found.push(p);
  }
  const r44 = group(events, (e) => (e.guard === "R44" ? `R44 ${ruleOf(e.detail)}` : undefined));
  for (const [k, list] of r44) {
    const declined = list.filter((e) => e.outcome === "declined");
    const confirmed = list.filter((e) => e.outcome === "confirmed");
    if (declined.length >= DECLINED_MIN) found.push(pattern("declined-confirmation", k, declined));
    if (confirmed.length >= ALWAYS_CONFIRMED_MIN && declined.length === 0) found.push(pattern("always-confirmed", k, confirmed));
  }
  const noticeKey = (e: GuardEvent) => (e.outcome === "notice" && (e.guard === "A03" || e.guard === "R44") ? detail(e) : undefined);
  for (const [k, list] of group(events, noticeKey)) {
    if (list.length >= RECURRING_NOTICE_MIN) found.push(pattern("recurring-notice", k, list));
  }
  for (const name of capped) {
    found.push({ id: "cap-reached", key: name, guard: "", count: 0, sessions: 0, projects: 0, examples: [] });
  }
  return found.sort((a, b) => Number(b.id === "error") - Number(a.id === "error") || b.count - a.count);
}
