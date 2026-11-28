// Models and worker limits from the home settings file, key `delegation` (docs/build/delegation/01-runner.md section 4).
// Never throws: a missing file, a broken file or a value of the wrong type leaves the default. No Pi imports.
import { readFileSync } from "node:fs";
import { ROLES, ROLE_DEFS, type Role } from "./roles.ts";

export type Caps = { turns: number; silentMinutes: number };
export type DelegationConfig = {
  models: Record<Role, string>;
  caps: Record<Role, Caps>;
  maxParallel: number;
};

export const REPORT_CAP_BYTES = 2000;
export const TASK_CAP_BYTES = 8000;

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const posInt = (v: unknown): number | undefined => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : undefined);

export function defaultConfig(): DelegationConfig {
  const models = {} as Record<Role, string>;
  const caps = {} as Record<Role, Caps>;
  for (const r of ROLES) {
    models[r] = ROLE_DEFS[r].defaultModel;
    caps[r] = { turns: ROLE_DEFS[r].defaultTurns, silentMinutes: ROLE_DEFS[r].defaultSilentMinutes };
  }
  return { models, caps, maxParallel: 2 };
}

export function loadDelegationConfig(homeSettingsFile: string): DelegationConfig {
  const cfg = defaultConfig();
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(homeSettingsFile, "utf8"));
  } catch {
    return cfg;
  }
  const d = isObj(json) ? json.delegation : undefined;
  if (!isObj(d)) return cfg;
  if (isObj(d.models)) {
    for (const r of ROLES) {
      const v = d.models[r];
      if (typeof v === "string" && v.trim() !== "") cfg.models[r] = v.trim();
    }
  }
  if (isObj(d.caps)) {
    for (const r of ROLES) {
      const c = d.caps[r];
      if (!isObj(c)) continue;
      cfg.caps[r] = { turns: posInt(c.turns) ?? cfg.caps[r].turns, silentMinutes: posInt(c.silentMinutes) ?? cfg.caps[r].silentMinutes };
    }
  }
  cfg.maxParallel = posInt(d.maxParallel) ?? cfg.maxParallel;
  return cfg;
}
