#!/usr/bin/env node
// The behavior eval runner (docs/build/phase4/02-eval-kit.md 3.2). By hand, with a model subscription; never in free CI.
//   node trials/eval.mjs <case ids | --unit N | --gate> [--arm current|before:<ref>]... [--models small,large]
//                        [--timeout ms] [--record [file]] [--keep] [--scripted]
// QBIT_EVAL_SMALL and QBIT_EVAL_LARGE name the models (provider/id); there is no default model. QBIT_EVAL_OWNER_HOME is the
// folder Pi reads its model access from (default ~/.qbit-ai/agent); the kit never opens auth.json. `--scripted` runs the
// harness side against a local scripted provider: no model, no network, no key.
import { appendFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { armLabel, checkArm, parseArm, prepareArm } from "./eval/arms.mjs";
import { CaseError, loadCases, resolveModel, ROLES, selectCases } from "./eval/cases.mjs";
import { RESULTS_HEADER, formatRow, summarizeRuns, verdict } from "./eval/results.mjs";
import { makeFakeEngram, runOnce } from "./eval/run.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const USAGE = "usage: node trials/eval.mjs <case ids | --unit N | --gate> [--arm current|before:<ref>] [--models small,large] [--timeout ms] [--record [file]] [--keep] [--scripted]";

function parseArgs(argv) {
  const o = { ids: [], arms: [], models: undefined, timeoutMs: 600000, scripted: false, gate: false, keep: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => {
      if (argv[i + 1] === undefined) throw new CaseError(`${a} needs a value`);
      return argv[++i];
    };
    if (a === "--unit") o.unit = Number(val());
    else if (a === "--gate") o.gate = true;
    else if (a === "--arm") o.arms.push(val());
    else if (a === "--models") o.models = val().split(",").filter(Boolean);
    else if (a === "--timeout") o.timeoutMs = Number(val());
    else if (a === "--scripted") o.scripted = true;
    else if (a === "--keep") o.keep = true;
    else if (a === "--record") o.record = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : join(here, "results.md");
    else if (a.startsWith("--")) throw new CaseError(`unknown option ${a}`);
    else o.ids.push(a);
  }
  if (o.unit !== undefined && !Number.isInteger(o.unit)) throw new CaseError("--unit is a number");
  if (!Number.isFinite(o.timeoutMs) || o.timeoutMs < 1) throw new CaseError("--timeout is a number of milliseconds");
  for (const r of o.models ?? []) if (!ROLES.includes(r)) throw new CaseError(`--models takes small, large (got ${r})`);
  return o;
}

/**
 * Runs what the command line asks. deps (for tests): env, repoRoot, casesDir, spawn, log. Returns
 * { code (0 all verdicts pass, 1 some did not, 2 refused before any model call), message, rows, table, piArgs, lastEnv, lastCwd }.
 */
export async function main(argv, deps = {}) {
  const env = deps.env ?? process.env;
  const repoRoot = deps.repoRoot ?? resolve(here, "..");
  const log = deps.log ?? ((s) => console.error(s));
  const out = { code: 2, message: "", rows: [], table: "" };
  const refuse = (message) => ({ ...out, message });
  let base;
  try {
    const o = parseArgs(argv);
    const all = loadCases(deps.casesDir ?? join(here, "evals"));
    const cases = selectCases(all, { ids: o.ids, unit: o.unit, gate: o.gate });
    if (cases.length === 0) return refuse(`no case selected. ${USAGE}`);

    const arms = (o.arms.length ? o.arms : ["current"]).map(parseArm);
    for (const arm of arms) checkArm(arm, { repoRoot }); // a missing ref stops here, before any model call

    if (o.scripted) {
      const without = cases.filter((c) => !c.scripted).map((c) => c.id);
      if (without.length) return refuse(`scripted mode needs a "scripted" script in each case; missing in ${without.join(", ")}`);
    }
    const plan = []; // { c, role, model, arm }
    for (const c of cases) {
      const roles = o.scripted ? ["small"] : (o.models ?? (o.gate ? c.models : ["small"])).filter((r) => c.models.includes(r));
      for (const role of roles) {
        const model = o.scripted ? "scripted/scripted-1" : resolveModel(role, env);
        for (const arm of o.scripted ? [{ name: "current" }] : arms) {
          if (arm.name === "before" && role !== "small") {
            log(`${c.id}: the before arm runs on the small model only; skipped for ${role}`);
            continue;
          }
          plan.push({ c, role, model, arm });
        }
      }
    }
    if (plan.length === 0) return refuse("nothing to run for those cases, models and arms");
    const ownerHome = env.QBIT_EVAL_OWNER_HOME || join(homedir(), ".qbit-ai", "agent");
    if (!o.scripted && !existsSync(ownerHome)) return refuse(`${ownerHome} does not exist: set QBIT_EVAL_OWNER_HOME to the folder Pi reads its model access from`);

    base = mkdtempSync(join(tmpdir(), "qbit-eval-"));
    const armRoots = new Map();
    for (const { arm } of plan) if (!armRoots.has(armLabel(arm))) armRoots.set(armLabel(arm), prepareArm(arm, { repoRoot, baseDir: base }));
    const needsEngram = cases.some((c) => Object.values(c.env ?? {}).some((v) => v.includes("{fake-engram}")) || (c.scripted && JSON.stringify(c.scripted).includes("{fake-engram}")));
    const fakeEngram = needsEngram ? makeFakeEngram(join(base, "fake-bin")) : undefined;

    const date = new Date().toISOString().slice(0, 10);
    const rows = [];
    let last = {};
    for (const { c, model, arm, role } of plan) {
      const results = [];
      for (let i = 1; i <= (o.scripted ? 1 : c.runs); i++) {
        const r = await runOnce({ c, model, armRoot: armRoots.get(armLabel(arm)), index: i, repoRoot, baseDir: base, config: env, scripted: o.scripted, timeoutMs: o.timeoutMs, spawn: deps.spawn, fakeEngram, ownerHome, onSpawn: (s) => (last = s) });
        results.push(r);
        log(`${c.id} ${model} ${armLabel(arm)} run ${i}: ${r.errored ? `error (${r.reason})` : r.pass ? "pass" : `fail (${r.failed.join(", ")})`}`);
      }
      const sum = summarizeRuns(results);
      rows.push({ date, caseId: c.id, model, arm: armLabel(arm), ...sum, verdict: o.scripted ? (sum.passes === sum.runs ? "pass" : "fail") : verdict(sum, c.pass[role]) });
    }
    const table = [RESULTS_HEADER, ...rows.map(formatRow)].join("\n");
    if (o.record) appendFileSync(o.record, `\n${table}\n`);
    return { code: rows.every((r) => r.verdict === "pass") ? 0 : 1, message: "", rows, table, piArgs: last.args, lastEnv: last.env, lastCwd: last.cwd };
  } catch (e) {
    return refuse(e.message);
  } finally {
    if (base && !(argv.includes("--keep"))) rmSync(base, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const r = await main(process.argv.slice(2));
  if (r.message) console.error(r.message);
  if (r.table) console.log(r.table);
  process.exitCode = r.code;
}
