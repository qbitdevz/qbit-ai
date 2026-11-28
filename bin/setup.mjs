// First-run setup of the qbit-ai home (D25, D43). Checks prerequisites, runs the personal import, records that it ran.
// Every probe is injected so tests never depend on the machine. Installs nothing; writes only inside the home.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { spawnSync } from "node:child_process";
import { importPersonal } from "./personal.mjs";

/** Pi versions qbit-ai was tested with (D43.4). Another version only warns (D4). */
export const TESTED_PI = ["1.6.0"];
export const MIN_NODE_MAJOR = 22;
/** The record in the home that says setup ran (D43.1). */
export const MARKER = "qbit-setup.json";

const isFileSync = (p) => {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
};

/** First match of `name` on PATH (a path with a separator is checked as given); on win32 with PATHEXT. */
export function findOnPath(name, { env = process.env, platform = process.platform, isFile = isFileSync } = {}) {
  const win = platform === "win32";
  const exts = win ? ["", ...(env.PATHEXT ?? ".EXE;.CMD;.BAT").split(";").filter(Boolean)] : [""];
  if (/[\\/]/.test(name)) return exts.map((e) => name + e).find((p) => isFile(p));
  const path = env.PATH ?? env.Path ?? "";
  for (const dir of path.split(win ? ";" : delimiter)) {
    if (!dir) continue;
    for (const ext of exts) {
      const file = join(dir, name + ext);
      if (isFile(file)) return file;
    }
  }
  return undefined;
}

export function parseVersion(text) {
  return typeof text === "string" ? /\d+\.\d+\.\d+/.exec(text)?.[0] : undefined;
}

/** `pi --version`, run with Pi pointed at the qbit-ai home (never ~/.pi). Undefined when it cannot be read. */
export function probePiVersion({ env, home, platform = process.platform }) {
  try {
    // On Windows `pi` is a .cmd shim: one fixed command string with a shell, no argument array (DEP0190).
    const win = platform === "win32";
    const opts = { env: { ...env, PI_CODING_AGENT_DIR: home }, encoding: "utf8", timeout: 10_000 };
    const r = win ? spawnSync("pi --version", { ...opts, shell: true }) : spawnSync("pi", ["--version"], opts);
    return parseVersion(`${r.stdout ?? ""} ${r.stderr ?? ""}`);
  } catch {
    return undefined;
  }
}

/** True when the only argument is `setup` or `--setup` (D43.2). */
export function isSetupCommand(argv) {
  return argv.length === 1 && (argv[0] === "setup" || argv[0] === "--setup");
}

/**
 * Check the prerequisites. `find(name)` returns a path or undefined; `piVersion()` returns a version or undefined.
 * Items: { id, required, status: "ok" | "warn" | "missing", text }. `ok` is false only when a required item is missing.
 */
export function checkPrerequisites({ env, nodeVersion, find, piVersion }) {
  const items = [];
  const piPath = find("pi");
  if (!piPath) {
    items.push({ id: "pi", required: true, status: "missing", text: "pi not found on PATH; install Pi globally first, qbit-ai runs on it" });
  } else {
    const v = piVersion();
    if (!v) items.push({ id: "pi", required: true, status: "warn", version: undefined, text: `pi found, version unknown (tested: ${TESTED_PI.join(", ")}); going on` });
    else if (!TESTED_PI.includes(v)) items.push({ id: "pi", required: true, status: "warn", version: v, text: `pi ${v} is not one of the tested versions (${TESTED_PI.join(", ")}); going on` });
    else items.push({ id: "pi", required: true, status: "ok", version: v, text: `pi ${v} (tested)` });
  }
  const major = Number.parseInt(String(nodeVersion).split(".")[0], 10);
  items.push(
    major >= MIN_NODE_MAJOR
      ? { id: "node", required: true, status: "ok", text: `node ${nodeVersion}` }
      : { id: "node", required: true, status: "warn", text: `node ${nodeVersion}; qbit-ai expects ${MIN_NODE_MAJOR} or newer` },
  );
  items.push(
    find("git")
      ? { id: "git", required: true, status: "ok", text: "git" }
      : { id: "git", required: true, status: "missing", text: "git not found on PATH; the project workflow needs it" },
  );
  const engramBin = env.QBIT_ENGRAM_BIN || "engram";
  items.push(
    find(engramBin)
      ? { id: "engram", required: false, status: "ok", text: "engram: memory is on (D24)" }
      : { id: "engram", required: false, status: "missing", text: "engram: without it memory is off; install it yourself, qbit-ai never installs tools" },
  );
  items.push(
    find("qbit-vault")
      ? { id: "qbit-vault", required: false, status: "ok", text: "qbit-vault: the credential guard points to it" }
      : { id: "qbit-vault", required: false, status: "missing", text: "qbit-vault: without it the credential guard only blocks; install it yourself, qbit-ai never installs tools" },
  );
  return { items, ok: items.every((i) => !(i.required && i.status === "missing")) };
}

function readMarker(home) {
  try {
    const m = JSON.parse(readFileSync(join(home, MARKER), "utf8"));
    return m && typeof m === "object" && typeof m.version === "string" ? m : undefined;
  } catch {
    return undefined;
  }
}

const TAG = { ok: "ok     ", warn: "warn   ", missing: "missing" };

/**
 * First-run setup, or the explicit one with `force`. Creates the home, runs the personal import, reports the checks and
 * records the run. Without a record and without `force` it only runs the import (its own trigger, D40) and returns
 * `{ ran: false, lines }` with at most the import's line. Never throws.
 */
export function runSetup({ env, userHome, home, version, nodeVersion, platform, find, piVersion, now = () => new Date(), force = false }) {
  mkdirSync(home, { recursive: true });
  const imported = importPersonal({ env, userHome, home });
  if (!force && readMarker(home)) return { ran: false, ok: true, lines: imported.line ? [imported.line] : [], items: [] };

  const { items, ok } = checkPrerequisites({ env, nodeVersion, find, piVersion });
  const lines = [`qbit-ai ${version} setup, home ${home}`];
  for (const i of items) lines.push(`  ${TAG[i.status]} ${i.text}`);
  if (imported.line) lines.push(`  ${imported.line}`);
  else if (imported.status === "exists") lines.push(`  personal rules: already in ${join(home, "AGENTS.md")}`);
  else lines.push(`  personal rules: none found; write your own in ${join(home, "AGENTS.md")} if you want them`);
  const pi = items.find((i) => i.id === "pi");
  if (pi.status !== "missing") {
    try {
      writeFileSync(
        join(home, MARKER),
        JSON.stringify({ version, node: nodeVersion, pi: pi.version ?? null, at: now().toISOString() }, null, 2) + "\n",
      );
    } catch (error) {
      lines.push(`  qbit-ai: could not record setup (${error?.message ?? error}); it will run again next time`);
    }
  }
  lines.push(ok ? "Setup done. Sign in to your provider inside Pi, then use `qbit`. Re-run the checks with `qbit setup`." : "Setup found missing requirements (above); fix them and run `qbit setup`.");
  return { ran: true, ok, lines, items };
}
