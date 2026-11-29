// The claim patterns of R25 as data (docs/build/phase4/05-claims-against-events.md 3.4). The patterns live in the record's `claims:`
// front matter, Spanish and English; this reads and validates them and finds claims in a text. The text the model reads is the
// record's `## core` line; the patterns are never rendered into a prompt. No Pi imports.
import { packageRecords } from "./declarations.ts";
import type { RecordSet } from "./records.ts";

export const CLAIM_KINDS = ["tests", "reviewed", "verified", "independent", "negation"] as const;
export type ClaimKind = (typeof CLAIM_KINDS)[number];

export type ClaimPattern = { kind: ClaimKind; re: RegExp };
export type Claim = { kind: Exclude<ClaimKind, "negation">; quote: string };

/** The patterns of the R25 record, validated: a known kind and a regular expression that compiles. Flags are always `iu`. */
export function claimPatterns(set: RecordSet): ClaimPattern[] {
  const rec = set.records.find((r) => r.id === "R25");
  if (!rec?.claims || rec.claims.length === 0) throw new Error("the R25 record has no claims");
  return rec.claims.map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    if (typeof o.kind !== "string" || !(CLAIM_KINDS as readonly string[]).includes(o.kind) || typeof o.re !== "string" || o.re === "")
      throw new Error(`R25: a claim needs a kind (${CLAIM_KINDS.join(", ")}) and a re: ${JSON.stringify(raw)}`);
    try {
      return { kind: o.kind as ClaimKind, re: new RegExp(o.re, "iu") };
    } catch (e) {
      throw new Error(`R25: the pattern ${JSON.stringify(o.re)} does not compile (${(e as Error).message})`);
    }
  });
}

let cached: ClaimPattern[] | undefined;
/** The patterns of the package's own records, read once. */
export function packageClaimPatterns(): ClaimPattern[] {
  cached ??= claimPatterns(packageRecords());
  return cached;
}

/** Sentences of a text: split at a full stop, question or exclamation mark followed by a space, and at line breaks. */
export function sentencesOf(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s !== "");
}

/**
 * The claims of a text, one per kind at most. A sentence that holds a negation (`not run`, `no ejecuté`, `sin revisar`, `pendiente`)
 * makes no claim, so "tests not run" and "no ejecuté los tests" are silent. A heuristic: it cannot see a paraphrase it has no pattern for.
 */
export function findClaims(text: string, patterns: readonly ClaimPattern[]): Claim[] {
  const out: Claim[] = [];
  const seen = new Set<string>();
  for (const sentence of sentencesOf(text)) {
    if (patterns.some((p) => p.kind === "negation" && p.re.test(sentence))) continue;
    for (const p of patterns) {
      if (p.kind === "negation" || seen.has(p.kind)) continue;
      const m = p.re.exec(sentence);
      if (!m) continue;
      seen.add(p.kind);
      out.push({ kind: p.kind, quote: m[0].trim().slice(0, 60) });
    }
  }
  return out;
}
