// The results table of the eval kit (docs/build/phase4/02-eval-kit.md 3.2): one dated row per case, model and arm. Counts only;
// no transcript text is ever passed to these functions, so none can reach the results file.
import { parsePass } from "./cases.mjs";

export const RESULTS_HEADER = [
  "| Date | Case | Model | Arm | Runs (n) | Passes | Errors | Failed most | Tokens processed | Verdict |",
  "|---|---|---|---|---|---|---|---|---|---|",
].join("\n");

/** Counts of the runs of one cell. A run is { pass, failed: [assertion names], processed, errored }. */
export function summarizeRuns(results) {
  const tally = new Map();
  let passes = 0;
  let errors = 0;
  let processed = 0;
  for (const r of results) {
    processed += r.processed ?? 0;
    if (r.errored) {
      errors++;
      continue;
    }
    if (r.pass) passes++;
    for (const f of new Set(r.failed ?? [])) tally.set(f, (tally.get(f) ?? 0) + 1);
  }
  const top = [...tally].sort((a, b) => b[1] - a[1])[0];
  return { runs: results.length, passes, errors, topFail: top ? top[0] : "none", processed };
}

/** `pass`, `fail`, or `incomplete` when an error left fewer runs than the threshold needs to decide. */
export function verdict(sum, threshold) {
  const { need } = parsePass(threshold);
  if (sum.passes >= need) return "pass";
  return sum.passes + sum.errors >= need ? "incomplete" : "fail";
}

export function formatRow({ date, caseId, model, arm, runs, passes, errors, topFail, processed, verdict: v }) {
  return `| ${date} | ${caseId} | ${model} | ${arm} | ${runs} | ${passes} | ${errors} | ${topFail} | ${processed.toLocaleString("en-US")} | ${v} |`;
}
