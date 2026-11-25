#!/usr/bin/env node
// Creates a fresh copy of trials/fixture under the OS temp directory, makes it a git
// repository with one commit, and prints its path. Never writes into the fixture or the
// project, and refuses a target inside the project root.
//   node trials/setup.mjs [label]
import { cpSync, mkdirSync, realpathSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, isAbsolute, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROJECT_ROOT = resolve(here, "..");
const DEFAULT_FIXTURE = join(here, "fixture");

/** True when `child` is `parent` or lies under it. Pure path logic. */
export function isInside(parent, child) {
  const rel = relative(resolve(parent), resolve(child));
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

/** Lowercase letters, digits and single dashes; "run" when nothing is left. */
export function sanitizeLabel(label) {
  const s = String(label ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s || "run";
}

/** The directory a copy would be created in. Throws if it would be inside the project. */
export function planTarget({ baseDir, projectRoot, label, suffix }) {
  if (isInside(projectRoot, baseDir)) {
    throw new Error(`refusing: ${baseDir} is inside the project root ${projectRoot}`);
  }
  const target = join(baseDir, `qbit-trial-${sanitizeLabel(label)}-${suffix}`);
  if (isInside(projectRoot, target)) throw new Error(`refusing: ${target} is inside the project root`);
  return target;
}

function git(cwd, args) {
  const r = spawnSync("git", ["-c", "user.name=trial", "-c", "user.email=trial@example.invalid", "-c", "core.autocrlf=false", ...args], { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args[0]} failed: ${(r.stderr || r.error?.message || "").trim()}`);
}

/** Copies the fixture into a new directory under baseDir, initializes git with one commit. */
export function createTrialCopy({ fixtureDir = DEFAULT_FIXTURE, baseDir = tmpdir(), projectRoot = DEFAULT_PROJECT_ROOT, label } = {}) {
  // Check the plain path first, then the real path (a temp dir can be a link into the project).
  planTarget({ baseDir, projectRoot, label, suffix: "check" });
  if (existsSync(baseDir)) {
    planTarget({ baseDir: realpathSync(baseDir), projectRoot: realpathSync(projectRoot), label, suffix: "check" });
  }
  mkdirSync(baseDir, { recursive: true });
  const target = planTarget({ baseDir, projectRoot, label, suffix: randomBytes(4).toString("hex") });
  if (isInside(fixtureDir, target)) throw new Error("refusing: target is inside the fixture");
  mkdirSync(target);
  cpSync(fixtureDir, target, { recursive: true });
  git(target, ["init", "-q", "-b", "main"]);
  git(target, ["add", "-A"]);
  git(target, ["commit", "-q", "-m", "fixture"]);
  return target;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    console.log(createTrialCopy({ label: process.argv[2] }));
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
