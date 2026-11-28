// Optional modules (docs/build/phase4/03-method-module.md section 2). Today one: `bcdd`, the business contract.
// Pure apart from reading the file system and, for `modulesFor`, one `git` call. No Pi imports.
// Resolution, in order: (1) the home setting `modules.bcdd` ("on" or "off") wins; (2) a `contract.path` setting: on;
// (3) a `bcdd/` folder in the project root holding at least one file: on. Resolved once per session by each caller.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { homeSettingsPath, loadSettings, projectSettingsPath, qbitHome } from "../guards/settings.ts";

export type BcddSource = "setting" | "contract.path" | "folder" | "none";
export type Bcdd = { on: boolean; source: BcddSource };

/** The folder of the package: the skill of a module lives under it. */
export const PACKAGE_ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));
/** Skill folders of each module, relative to the package root. They are listed only when the module is on. */
export const MODULE_SKILLS: Record<string, string> = { bcdd: "skills/bcdd" };

/** True when `dir` holds at least one file, directly or in a folder below it (two levels are enough). */
function holdsFile(dir: string, depth = 2): boolean {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return false;
  }
  for (const n of names) {
    try {
      const s = statSync(join(dir, n));
      if (s.isFile() || (s.isDirectory() && depth > 1 && holdsFile(join(dir, n), depth - 1))) return true;
    } catch {
      // unreadable entry: not a file we can count
    }
  }
  return false;
}

export function resolveBcdd(i: { homeSetting?: string; contractPath?: string; projectRoot: string }): Bcdd {
  if (i.homeSetting === "on") return { on: true, source: "setting" };
  if (i.homeSetting === "off") return { on: false, source: "setting" };
  if (i.contractPath) return { on: true, source: "contract.path" };
  if (holdsFile(join(i.projectRoot, "bcdd"))) return { on: true, source: "folder" };
  return { on: false, source: "none" };
}

/** The detail of the session-start notice (guard `MOD`). */
export function bcddDetail(b: Bcdd): string {
  if (!b.on) return "bcdd off";
  return b.source === "folder" ? "bcdd on (folder bcdd/)" : "bcdd on (setting)";
}

/** The git top level of `cwd`, or `cwd` itself when it is not in a repository. */
export function projectRootOf(cwd: string): string {
  try {
    const out = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, stdio: ["ignore", "pipe", "ignore"], timeout: 5000, encoding: "utf8" }).trim();
    return out === "" ? cwd : out;
  } catch {
    return cwd;
  }
}

/** The modules on for a session started in `cwd`: reads the two settings files and the project folder. Never throws. */
export function modulesFor(cwd: string, env: Record<string, string | undefined>, userHome: string, root: string = projectRootOf(cwd)): { bcdd: Bcdd; modules: Set<string> } {
  const { settings } = loadSettings(homeSettingsPath(qbitHome(env, userHome)), projectSettingsPath(root));
  const bcdd = resolveBcdd({ homeSetting: settings.modules?.bcdd, contractPath: settings.contract?.path, projectRoot: root });
  return { bcdd, modules: new Set(bcdd.on ? ["bcdd"] : []) };
}

/** Absolute skill folders of the modules that are on. */
export function moduleSkillPaths(modules: ReadonlySet<string>): string[] {
  return Object.entries(MODULE_SKILLS)
    .filter(([name]) => modules.has(name))
    .map(([, rel]) => join(PACKAGE_ROOT, rel))
    .filter((p) => existsSync(join(p, "SKILL.md")));
}
