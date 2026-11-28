// The high-risk list L01 as data (docs/build/phase4/04-size-risk-close.md 3.2). The text the model reads is the record's `## core`
// line; this reads the record's `items:` front matter, which the harness uses for the floor signals. No Pi imports.
import { packageRecords } from "./declarations.ts";
import type { RecordSet } from "./records.ts";

export interface RiskItem {
  n: number;
  label: string;
  /** Path patterns that make a written file look like this item (a heuristic: paths, not meaning). */
  floor: string[];
}

export const RISK_ITEM_COUNT = 6;

/** The items of the L01 record, validated: numbers 1 to 6 once each, a label, floor patterns that compile. */
export function riskItems(set: RecordSet): RiskItem[] {
  const rec = set.records.find((r) => r.id === "L01");
  if (!rec?.items) throw new Error("the L01 record has no items");
  const out = rec.items.map((raw) => {
    const o = (raw ?? {}) as Record<string, unknown>;
    if (!Number.isInteger(o.n) || typeof o.label !== "string" || o.label === "" || !Array.isArray(o.floor) || !o.floor.every((p) => typeof p === "string"))
      throw new Error(`L01: an item needs n, label and floor (list of patterns): ${JSON.stringify(raw)}`);
    for (const p of o.floor as string[]) globToRegExp(p);
    return { n: o.n as number, label: o.label, floor: o.floor as string[] };
  });
  const numbers = out.map((i) => i.n).sort((a, b) => a - b);
  if (numbers.length !== RISK_ITEM_COUNT || numbers.some((n, i) => n !== i + 1)) throw new Error("L01: the items are numbered 1 to 6, once each");
  return out.sort((a, b) => a.n - b.n);
}

let cached: RiskItem[] | undefined;
/** The items of the package's own records, read once. */
export function packageRiskItems(): RiskItem[] {
  cached ??= riskItems(packageRecords());
  return cached;
}

/**
 * A path pattern as a regular expression over a project-relative path with `/` separators. `*` stays inside a folder, `**` crosses
 * folders, `**` followed by `/` may match nothing. A pattern with no `/` matches the file name at any depth; one that starts with
 * `**` any depth; any other is anchored at the project root. Case-insensitive.
 */
export function globToRegExp(glob: string): RegExp {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        i++;
        if (glob[i + 1] === "/") {
          i++;
          re += "(?:.*/)?";
        } else re += ".*";
      } else re += "[^/]*";
    } else re += c.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  const loose = !glob.includes("/") && !glob.startsWith("**");
  return new RegExp(`^${loose ? "(?:.*/)?" : ""}${re}$`, "i");
}

/** The item numbers whose floor matches a project-relative path. */
export function floorMatches(items: readonly RiskItem[], relPath: string): number[] {
  const p = relPath.replace(/\\/g, "/").replace(/^\.\//, "");
  return items.filter((i) => i.floor.some((g) => globToRegExp(g).test(p))).map((i) => i.n);
}
