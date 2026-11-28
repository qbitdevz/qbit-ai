// R35, a Sensitive task closes unreviewed (docs/build/wave3/01-wave3.md section 3). Pure apart from reading a file.
// The runner decides when to look (agent_before_settle, a run that wrote files); this module reads the task file Log.
import { readFileSync } from "node:fs";
import { NOTICE_PREFIX } from "./a09.ts";

export type ReviewState = {
  /** A review result is logged and no later client-change line touches what it covers. */
  reviewed: boolean;
  /** Client-change lines in the Log (part of the once-per-state key). */
  changes: number;
};

const TOKENS = /\b(?:S\d+|RN-\d+)\b/g;
const tokensOf = (s: string): string[] => s.match(TOKENS) ?? [];
const NOT_A_RESULT = /^(?:not run|none|n\/a|pending|skipped)\b/i;

type Line = { n: number; text: string };

/** The `L<n>` lines under `## Log` (up to the next `## ` heading), in file order. */
function logLines(text: string): Line[] {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+Log\s*$/.test(l));
  if (start < 0) return [];
  const out: Line[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break;
    if (/^\s*L\d+\b/.test(lines[i])) out.push({ n: i, text: lines[i] });
  }
  return out;
}

/** What a client-change line touches: the tokens after `touches` up to the next `:`; `undefined` means everything. */
function touched(line: string): string[] | undefined {
  const m = /\btouches\b([^:]*)/i.exec(line);
  const found = m ? tokensOf(m[1]) : [];
  return found.length > 0 ? found : undefined;
}

/** What a review line covers: the tokens after `reviewed:`; `undefined` means everything. */
function covered(result: string): string[] | undefined {
  const found = tokensOf(result);
  return found.length > 0 ? found : undefined;
}

/** Reads the Log (design 4.1 rule 5 and 4.6 rule 4): position in the append-only Log decides, not the date. */
export function reviewState(text: string): ReviewState {
  const lines = logLines(text);
  const changes: { at: number; touches: string[] | undefined }[] = [];
  const reviews: { at: number; covers: string[] | undefined }[] = [];
  lines.forEach((l, at) => {
    if (/\bclient change\b/i.test(l.text)) {
      changes.push({ at, touches: touched(l.text) });
      return;
    }
    const m = /\breviewed:\s*(.*)$/i.exec(l.text);
    if (m && m[1].trim() !== "" && !NOT_A_RESULT.test(m[1].trim())) reviews.push({ at, covers: covered(m[1]) });
  });
  const valid = reviews.some((r) =>
    !changes.some(
      (c) => c.at > r.at && (c.touches === undefined || r.covers === undefined || c.touches.some((t) => r.covers!.includes(t))),
    ),
  );
  return { reviewed: valid, changes: changes.length };
}

/** `review` in the home settings file: `off` switches it off, anything else (or no file) is on (D12.6). */
export function readReviewSwitch(homeFile: string): "on" | "off" {
  try {
    const json = JSON.parse(readFileSync(homeFile, "utf8"));
    return json && typeof json === "object" && !Array.isArray(json) && json.review === "off" ? "off" : "on";
  } catch {
    return "on";
  }
}

export const r35Text = (file: string) =>
  `${NOTICE_PREFIX} R35: ${file} is Sensitive and no review result is logged after its last client change. Run one reviewer (subagent_run agent "review", Spec: ${file}) before the closing report, or write "not run" in the Review block. A review never authorizes delivery.`;
