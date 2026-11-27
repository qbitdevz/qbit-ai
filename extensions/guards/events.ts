// The event log (00-foundation.md section 4; every detail proposed, D32 open). No Pi imports.
import { appendFileSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import type { GuardEvent } from "./types.ts";

export const EVENT_CAP_BYTES = 5 * 1024 * 1024;
export const DETAIL_MAX = 200;

export const monthFile = (home: string, ts: string) => join(home, "events", `${ts.slice(0, 7)}.jsonl`);

export const clip = (text: string, max = DETAIL_MAX) => (text.length > max ? text.slice(0, max) : text);

/** True when the month file is already at the cap. */
export function capReached(file: string): boolean {
  try {
    return statSync(file).size >= EVENT_CAP_BYTES;
  } catch {
    return false;
  }
}

/** Appends one line. Returns an error message when it was not written; the cap is a silent skip. Never throws. */
export function writeEvent(home: string, event: GuardEvent): string | undefined {
  try {
    const file = monthFile(home, event.ts);
    mkdirSync(join(home, "events"), { recursive: true });
    if (capReached(file)) return undefined;
    appendFileSync(file, JSON.stringify({ ...event, detail: clip(event.detail) }) + "\n", "utf8");
    return undefined;
  } catch (e) {
    return (e as Error).message;
  }
}
