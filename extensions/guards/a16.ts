// A16, the close declaration (docs/build/phase4/04-size-risk-close.md 3.3 and 3.4). Pure: no Pi imports.
// `qbit_close` is registered by memory/register.ts (it keeps the memory step of A07); the rows it can be refused for and the blocks the
// harness prints come from here, and the facts (level, risk items, paths written, floor notices) from the guards runner through a bridge.
import { RISK_ITEM_COUNT } from "../core/l01.ts";
import { judgeChecks, observedTest, parseCheck, spotCheck, spotNotice, type EvidenceFacts, type Notice } from "./r25.ts";
import type { TaskLevel } from "./types.ts";

/** A file with one of these extensions needs no risk line (gentle-ai: passive). `close.docExtensions` in the home settings adds to the list. */
export const DOC_EXTENSIONS: readonly string[] = ["md", "mdx", "txt", "rst", "adoc", "png", "jpg", "jpeg", "gif", "svg", "webp"];
export const MAX_NOT_CHECKED = 2;
export const MAX_EXTRAS = 2;
export const MAX_CHECKS = 8;
/** A close refused this many times in a row is accepted, as partial, the next time it would be refused (the harness never traps a session). */
export const PARTIAL_AFTER = 2;
/** A floor notice is answered by naming the item or by a reason at least this long. */
export const REASON_MIN = 12;

export function isDocumentation(path: string, extra: readonly string[] = []): boolean {
  const base = path.replace(/\\/g, "/").split("/").pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot < 0) return false;
  const ext = base.slice(dot + 1).toLowerCase();
  return DOC_EXTENSIONS.includes(ext) || extra.map((e) => e.toLowerCase().replace(/^\./, "")).includes(ext);
}

/** What the guards runner knows when a close arrives. */
export type CloseFacts = {
  /** `guards.A16` is not off: refusals apply. The blocks are printed either way. */
  guardOn: boolean;
  /** The level of the declaration that counts, never lowered by the task file's header; undefined when nothing was declared. */
  level?: TaskLevel;
  /** L01 items the declaration (and the task file's header) names. */
  declared: number[];
  /** Business rules at stake; undefined when the contract module is off. */
  rules?: string[];
  /** Any file was written since the last user message. */
  wrote: boolean;
  /** A file that is not documentation was written since the last user message. */
  wroteCode: boolean;
  /** The floor notices of this request. */
  floor: { n: number; path: string }[];
  /** Closes refused in a row since the last user message or accepted close. */
  refusedInARow: number;
  /** The evidence ledger and what the task file says about the test runner (R25, docs/build/phase4/05-claims-against-events.md); missing means no ledger, so no claim is judged. */
  evidence?: EvidenceFacts;
};

export const NO_FACTS: CloseFacts = { guardOn: false, declared: [], wrote: false, wroteCode: false, floor: [], refusedInARow: 0 };

/** What the runner learns from a close. */
export type CloseRecord = {
  accepted: boolean;
  /** Accepted after the refusals ran out. */
  partial: boolean;
  /** The refusal rows (without the `A16 Refused: ` words), `; ` joined for the event. */
  rows: string[];
  level?: TaskLevel;
  items?: number[];
  checks: number;
  memory: number;
  /** The facts of this close could not be read: the guard rows were not checked. */
  factsError?: string;
  /** The event details of the R25 notices this close printed (`no spot check`, `fail without run: ...`). */
  notices?: string[];
};

export type CloseBridge = {
  facts(ctx: unknown): CloseFacts;
  record(ctx: unknown, r: CloseRecord): void;
};

// Pi loads each extension file on its own, so the link between qbit-memory.ts (the tool) and qbit-guards.ts (the facts) is a global slot.
const KEY = Symbol.for("qbit-ai.close");
const slot = (): { bridge?: CloseBridge } => {
  const g = globalThis as Record<symbol, unknown>;
  return (g[KEY] ??= {}) as { bridge?: CloseBridge };
};
export const setCloseBridge = (b: CloseBridge | undefined): void => {
  slot().bridge = b;
};
export const sharedCloseBridge = (): CloseBridge | undefined => slot().bridge;

export type ParsedRisk = { items: number[]; reason: string };

/** The risk line of the parameters, or undefined when it is missing, malformed or has no reason. */
export function parseRisk(raw: unknown): ParsedRisk | undefined {
  if (raw === null || typeof raw !== "object") return undefined;
  const r = raw as { items?: unknown; reason?: unknown };
  if (!Array.isArray(r.items) || !r.items.every((n) => Number.isInteger(n) && n >= 1 && n <= RISK_ITEM_COUNT)) return undefined;
  if (typeof r.reason !== "string" || r.reason.trim() === "") return undefined;
  return { items: [...new Set(r.items as number[])].sort((a, b) => a - b), reason: r.reason.trim() };
}

const linesOf = (text: string): string[] => text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== "");
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);


export type CloseEval = {
  /** The refusals of the guard (not those of memory), each starting `A16 Refused: `. Empty when the guard is off. */
  guardRows: string[];
  /** The lines the harness prints, in order, up to and excluding the memory line. */
  blocks: string[];
  risk?: ParsedRisk;
  checks: number;
  /** R25 notices for the model, printed as marked lines after the blocks; `detail` is the event detail. */
  notices: Notice[];
};

export function evaluateClose(params: Record<string, unknown>, facts: CloseFacts): CloseEval {
  const rows: string[] = [];
  const risk = parseRisk(params.risk);
  const notChecked = strings(params.notChecked).flatMap(linesOf);
  const extras = typeof params.extras === "string" ? linesOf(params.extras) : [];
  const claims = strings(params.checks).map(parseCheck).filter((c) => c.text !== "");
  const rawChecks = claims.length;

  if (facts.wroteCode && !risk) rows.push("A16 Refused: add the risk line: L01 items, or none with a reason.");
  if (risk) {
    for (const n of facts.declared) if (!risk.items.includes(n)) rows.push(`A16 Refused: the declaration named L01 item ${n}; the close cannot lower it.`);
    for (const f of facts.floor) {
      if (!risk.items.includes(f.n) && risk.reason.length < REASON_MIN) rows.push(`A16 Refused: ${f.path} looked like L01 item ${f.n}. Name it or say why not.`);
    }
  }
  if (notChecked.length > MAX_NOT_CHECKED) rows.push(`A16 Refused: notChecked allows ${MAX_NOT_CHECKED} lines.`);
  if (extras.length > MAX_EXTRAS) rows.push(`A16 Refused: extras allows ${MAX_EXTRAS} lines.`);
  if (rawChecks > MAX_CHECKS) rows.push(`A16 Refused: checks allows ${MAX_CHECKS} lines.`);
  const routine = facts.level === undefined || facts.level === "Routine";
  if (!routine && facts.wrote && extras.length === 0) {
    rows.push("A16 Refused: Tracked and Sensitive work states its extras: what you added unasked, or none.");
  }

  const blocks: string[] = [];
  if (risk) {
    const what = risk.items.length === 0 ? "none" : `item ${risk.items.join(", ")}`;
    const raised = risk.items.length > 0 && facts.level !== undefined && facts.level !== "Sensitive" ? `; declared ${facts.level}` : "";
    blocks.push(`Risk: ${what} (${risk.reason})${raised}`);
  }
  // R25: the Checks line is what the ledger supports, not what the model typed; a claim without an event is refused, never printed as a pass.
  let printed = claims.map((c) => c.text);
  const r25Rows: string[] = [];
  const notices: Notice[] = [];
  let noSpotCheck = false;
  if (facts.evidence) {
    const j = judgeChecks(claims, facts.evidence);
    printed = j.printed;
    r25Rows.push(...j.rows);
    notices.push(...j.notices);
    if (claims.length === 0 && facts.wroteCode) {
      const seen = observedTest(facts.evidence);
      if (seen) printed = [`${seen.command} ${seen.ok ? "pass" : "fail"} (observed)`];
      else if (facts.evidence.runner) printed = ["none run"];
    }
    const spot = spotCheck(facts.evidence);
    if (spot && spot.unchecked.length > 0) {
      noSpotCheck = true;
      if (facts.evidence.r25On) notices.push(spotNotice(spot.unchecked[0]));
    }
  }
  if (printed.length > 0) blocks.push(`Checks: ${printed.join("; ")}`);
  if (noSpotCheck) blocks.push("Spot check: none");
  for (const l of notChecked) blocks.push(`Not checked: ${l}`);
  if (!routine && extras.length > 0) blocks.push(`Extras: ${extras.join("\n")}`);
  if (facts.rules && facts.rules.length > 0) blocks.push(`Rules: ${facts.rules.join(", ")}`);
  return { guardRows: [...(facts.guardOn ? rows : []), ...r25Rows], blocks, risk, checks: claims.length, notices };
}

const stripRow = (row: string) => row.replace(/^(?:[A-Z]\d+ )?Refused: /, "");

/** The result of a refused close: every open row at once. */
export const refusalText = (rows: string[]): string =>
  `${rows.join("\n")}\nNothing was recorded or saved; call qbit_close again with every row fixed.`;

/** The rows of a close accepted as partial, printed under Not checked. */
export const partialBlocks = (rows: string[]): string[] => rows.map((r) => `Not checked: ${stripRow(r)}`);

/** The event detail of refusals: the rows without their prefix, `; ` joined. */
export const rowsDetail = (rows: string[]): string => rows.map(stripRow).join("; ");
