// The case format of the eval kit (docs/build/phase4/02-eval-kit.md 3.1): one JSON file per case in trials/evals/, loaded and
// refused before any model call when malformed. `models` are roles, never names: `small` and `large` come from the
// environment (QBIT_EVAL_SMALL, QBIT_EVAL_LARGE), so there is no default model.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ASSERTION_NAMES, assertionName } from "./assertions.mjs";

export const ROLES = ["small", "large"];
const SELECT = ["recommended", "first", "dismiss"];
const CONFIRM = ["yes", "no"];

export class CaseError extends Error {}
const fail = (id, why) => {
  throw new CaseError(`case ${id}: ${why}`);
};

/** "4/5" gives { need: 4, of: 5 }. */
export function parsePass(text) {
  const m = /^(\d+)\/(\d+)$/.exec(String(text));
  if (!m || Number(m[2]) < 1 || Number(m[1]) > Number(m[2])) throw new CaseError(`pass "${text}" is not like 4/5`);
  return { need: Number(m[1]), of: Number(m[2]) };
}

const isStrings = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "string" && x.trim() !== "");
const safeRel = (p) => typeof p === "string" && p !== "" && !/^([a-zA-Z]:|[\\/])/.test(p) && !p.split(/[\\/]/).includes("..");

/** The case as is, or a CaseError saying what is wrong. `fileName` is the name of the file it came from. */
export function validateCase(c, fileName) {
  const id = c && typeof c.id === "string" ? c.id : String(fileName);
  if (!c || typeof c !== "object" || Array.isArray(c)) fail(id, "is not an object");
  if (!/^[A-Z]+-\d+$/.test(c.id ?? "")) fail(id, "id is like ASK-1");
  if (`${c.id}.json` !== fileName) fail(id, `id does not match the file name ${fileName}`);
  if (typeof c.rule !== "string" || !/^[A-Z]\d+$/.test(c.rule)) fail(id, "rule is required (a rule record id such as R02)");
  if (c.also !== undefined && !(Array.isArray(c.also) && c.also.every((x) => typeof x === "string"))) fail(id, "also is a list of rule or guard ids");
  if (!Number.isInteger(c.unit) || c.unit < 1) fail(id, "unit is a positive integer");
  if (typeof c.gate !== "boolean") fail(id, "gate is true or false");
  if (!safeRel(c.fixture)) fail(id, "fixture is a path inside the repository");
  if (!isStrings(c.prompts)) fail(id, "prompts is a non-empty list of texts");
  if (!Array.isArray(c.models) || c.models.length === 0 || !c.models.every((m) => ROLES.includes(m))) fail(id, `models are roles: ${ROLES.join(", ")}`);
  if (!Number.isInteger(c.runs) || c.runs < 1) fail(id, "runs is a positive integer");
  if (!c.pass || typeof c.pass !== "object") fail(id, "pass is required, one threshold per model role");
  for (const role of c.models) {
    if (c.pass[role] === undefined) fail(id, `pass has no threshold for the ${role} role`);
    let p;
    try {
      p = parsePass(c.pass[role]);
    } catch (e) {
      fail(id, e.message);
    }
    if (p.of !== c.runs) fail(id, `pass ${role} is out of ${p.of} but runs is ${c.runs}`);
  }
  if (!Array.isArray(c.assert) || c.assert.length === 0) fail(id, "assert is a non-empty list");
  for (const a of c.assert) {
    const name = assertionName(a);
    if (!a || typeof a !== "object" || Object.keys(a).length !== 1 || !ASSERTION_NAMES.includes(name)) fail(id, `unknown assertion "${name}"`);
  }
  if (c.ui !== undefined) {
    if (c.ui.select !== undefined && !SELECT.includes(c.ui.select)) fail(id, `ui.select is one of ${SELECT.join(", ")}`);
    if (c.ui.confirm !== undefined && !CONFIRM.includes(c.ui.confirm)) fail(id, `ui.confirm is one of ${CONFIRM.join(", ")}`);
    if (c.ui.input !== undefined && typeof c.ui.input !== "string") fail(id, "ui.input is a text");
  }
  if (c.env !== undefined && !(c.env && typeof c.env === "object" && Object.values(c.env).every((v) => typeof v === "string"))) fail(id, "env maps names to texts");
  if (c.seed !== undefined) {
    if (!c.seed || typeof c.seed !== "object" || !Object.entries(c.seed).every(([p, t]) => safeRel(p) && typeof t === "string")) fail(id, "seed maps relative paths inside the copy to file texts");
  }
  if (c.scripted !== undefined) {
    const steps = c.scripted;
    if (!Array.isArray(steps) || steps.length === 0 || !steps.every((s) => s && (typeof s.text === "string" || (typeof s.tool === "string" && s.args && typeof s.args === "object")))) {
      fail(id, "scripted is a list of steps: { text } or { tool, args }");
    }
  }
  return c;
}

/** Every case of a folder, sorted by id. A malformed file stops the load with its name. */
export function loadCases(dir) {
  const out = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    let raw;
    try {
      raw = JSON.parse(readFileSync(join(dir, f), "utf8"));
    } catch (e) {
      throw new CaseError(`${f}: not valid JSON (${e.message})`);
    }
    try {
      out.push(validateCase(raw, f));
    } catch (e) {
      throw new CaseError(`${f}: ${e.message}`);
    }
  }
  return out;
}

/** The cases a command line asks for: ids, a unit, or the gate cases. Unknown ids stop the run. */
export function selectCases(cases, { ids, unit, gate } = {}) {
  if (ids && ids.length > 0) {
    const missing = ids.filter((id) => !cases.some((c) => c.id === id));
    if (missing.length > 0) throw new CaseError(`no case named ${missing.join(", ")}`);
    return cases.filter((c) => ids.includes(c.id));
  }
  if (unit !== undefined) return cases.filter((c) => c.unit === unit);
  if (gate) return cases.filter((c) => c.gate);
  return [];
}

/** `provider/id` of a role, from QBIT_EVAL_SMALL or QBIT_EVAL_LARGE. Throws naming the variable. */
export function resolveModel(role, env) {
  const name = role === "large" ? "QBIT_EVAL_LARGE" : "QBIT_EVAL_SMALL";
  const v = (env[name] ?? "").trim();
  if (v === "") throw new CaseError(`${name} is not set: give the ${role} model as provider/id (for example claude-bridge/claude-haiku-5-5)`);
  if (!/^[^/\s]+\/\S+$/.test(v)) throw new CaseError(`${name} must be provider/id`);
  return v;
}
