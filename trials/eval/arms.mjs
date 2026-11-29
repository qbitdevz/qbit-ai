// Arms of the eval kit (docs/build/phase4/02-eval-kit.md 3.3): `current` is the checkout the runner lives in; `before:<ref>`
// is the text of a git ref, extracted beside it, so "the old text" is a real older text and not a reconstruction.
import { cpSync, mkdirSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { spawnSync } from "node:child_process";

export function parseArm(text) {
  if (text === "current") return { name: "current" };
  const m = /^before(?::(.*))?$/.exec(text ?? "");
  if (!m) throw new Error(`arm "${text}" is not current or before:<ref>`);
  if (!m[1]) throw new Error("arm before needs a git ref, for example before:21b1780");
  return { name: "before", ref: m[1] };
}

export const armLabel = (arm) => (arm.name === "current" ? "current" : `before:${arm.ref}`);

const git = (repoRoot, args) => spawnSync("git", ["-C", repoRoot, ...args], { encoding: "utf8" });

/** Stops, naming the ref, when it is not a commit of the repository. Starts no model; changes nothing. */
export function checkArm(arm, { repoRoot }) {
  if (arm.name === "current") return;
  const r = git(repoRoot, ["rev-parse", "--verify", "--quiet", `${arm.ref}^{commit}`]);
  if (r.status !== 0) throw new Error(`git ref ${arm.ref} does not exist in this repository`);
}

/** The package parts a Pi session loads with `-e`; nothing else of the checkout is copied. */
const PACKAGE_PARTS = ["package.json", "bin", "extensions", "rules", "skills"];

/**
 * The package root to load with `-e`, always outside the repository so a model run cannot write into the checkout:
 * `current` is a copy of the package parts of the working tree, `before` the ref extracted under baseDir (git archive).
 */
export function prepareArm(arm, { repoRoot, baseDir }) {
  if (arm.name === "current") {
    const dest = join(baseDir, "arm-current");
    if (existsSync(join(dest, "package.json"))) return dest;
    mkdirSync(dest, { recursive: true });
    for (const part of PACKAGE_PARTS) if (existsSync(join(repoRoot, part))) cpSync(join(repoRoot, part), join(dest, part), { recursive: true });
    return dest;
  }
  checkArm(arm, { repoRoot });
  const dest = join(baseDir, `arm-before-${arm.ref.replace(/[^A-Za-z0-9._-]/g, "_")}`);
  if (existsSync(join(dest, "package.json"))) return dest;
  mkdirSync(dest, { recursive: true });
  const tarFile = join(baseDir, `arm-${process.pid}-${Date.now()}.tar`);
  const a = git(repoRoot, ["archive", "--format=tar", `--output=${tarFile}`, arm.ref]);
  if (a.status !== 0) throw new Error(`git archive ${arm.ref} failed: ${(a.stderr || "").trim()}`);
  // Relative names and a working folder: GNU tar (Git for Windows) reads "C:\..." as host:file.
  const x = spawnSync("tar", ["-xf", basename(tarFile), "-C", basename(dest)], { cwd: baseDir, encoding: "utf8" });
  if (x.status !== 0) throw new Error(`tar could not extract ${arm.ref}: ${(x.stderr || x.error?.message || "").trim()}`);
  return dest;
}
