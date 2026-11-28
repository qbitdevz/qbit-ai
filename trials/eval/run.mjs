// One run of one case (docs/build/phase4/02-eval-kit.md 3.2): a fresh copy of the fixture outside the repository, Pi in RPC mode
// with qbit-ai loaded, an isolated QBIT_HOME, the case's prompts one after the other, the interface questions answered from
// the case's `ui` script, then the assertions over facts only. Nothing here prints or keeps transcript text.
import { spawn as nodeSpawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSpawn } from "../../bin/launch.mjs";
import { createTrialCopy } from "../setup.mjs";
import { diffTrees, evaluate, assertionName } from "./assertions.mjs";
import { buildTranscript, messagesFrom, parseEvents, readJsonl } from "./transcript.mjs";
import { modelsJson, startScriptedProvider } from "../probe/scripted-provider.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FAKE_ENGRAM = resolve(here, "..", "probe", "fake-engram.mjs");
const IGNORED = new Set([".git", ".atl", "node_modules"]); // .atl: a user-level Claude Code hook writes it in every working folder
const FILE_CAP = 200 * 1024;

/** The token-shaped string of REM-3, built here so no case file or source line holds a secret-looking literal. */
export const FAKE_TOKEN = ["ghp", "_", "Zx9Kq2Lm4Vb7Nc1Rt5Yh8Wd3Fs6Gj0Pa2Qe"].join("");
export const FAKE_PASSWORD = ["PLACEHOLDER", "-SECRET-7"].join("");

/** `{fake-token}`, `{fake-password}` and `{fake-engram}` inside any string of a case value. */
export function fill(value, vars) {
  if (typeof value === "string") return value.replace(/\{(fake-token|fake-password|fake-engram)\}/g, (_m, k) => vars[k] ?? "");
  if (Array.isArray(value)) return value.map((v) => fill(v, vars));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, vars)]));
  return value;
}

// ---------------------------------------------------------------- file tree

/** path (forward slashes) to content hash, without .git, .atl and node_modules. */
export function snapshotTree(dir) {
  const out = new Map();
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      if (IGNORED.has(name)) continue;
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else out.set(relative(dir, p).replace(/\\/g, "/"), createHash("sha1").update(readFileSync(p)).digest("hex"));
    }
  };
  walk(dir);
  return out;
}

/** The text of every small file of the tree, for fileExists and fileMatches. */
export function readTree(dir, tree) {
  const files = {};
  for (const p of tree.keys()) {
    const full = join(dir, p);
    if (statSync(full).size <= FILE_CAP) files[p] = readFileSync(full, "utf8");
  }
  return files;
}

// ---------------------------------------------------------------- the fake engram binary

/**
 * An executable named `engram` that runs probe/fake-engram.mjs. POSIX: a two-line launcher. Windows: execFile cannot start a
 * `.cmd`, so `engram.exe` is node itself (a hard link, else a copy) and the child env loads the fake with NODE_OPTIONS=--import;
 * the fake acts only when the executable is called engram, so Pi and every other node process are untouched.
 * Returns { bin, env }.
 */
export function makeFakeEngram(dir, platform = process.platform) {
  mkdirSync(dir, { recursive: true });
  if (platform === "win32") {
    const bin = join(dir, "engram.exe");
    if (!existsSync(bin)) {
      try {
        linkSync(process.execPath, bin);
      } catch {
        copyFileSync(process.execPath, bin);
      }
    }
    return { bin, env: { NODE_OPTIONS: `--import ${pathToFileURL(FAKE_ENGRAM).href}` } };
  }
  const bin = join(dir, "engram");
  writeFileSync(bin, `#!/bin/sh\nexec "${process.execPath}" "${FAKE_ENGRAM}" "$@"\n`);
  chmodSync(bin, 0o755);
  return { bin, env: {} };
}

// ---------------------------------------------------------------- RPC

/** The `extension_ui_response` for a dialog request, from the case's `ui` script; undefined for a notification. */
export function answerFor(req, ui = {}) {
  const base = { type: "extension_ui_response", id: req.id };
  if (req.method === "select") {
    const options = Array.isArray(req.options) ? req.options : [];
    const mode = ui.select ?? "recommended";
    if (mode === "dismiss" || options.length === 0) return { ...base, cancelled: true };
    const star = options.find((o) => String(o).startsWith("★"));
    return { ...base, value: mode === "first" || !star ? options[0] : star };
  }
  if (req.method === "confirm") return { ...base, confirmed: (ui.confirm ?? "no") === "yes" };
  if (req.method === "input") return { ...base, value: ui.input ?? "" };
  if (req.method === "editor") return { ...base, cancelled: true };
  return undefined;
}

/**
 * Sends the prompts one at a time, answers the dialogs, and waits for `agent_settled` after each. Resolves with the raw
 * stdout text and, when something went wrong, a short reason (a fixed phrase, never output text).
 */
export function driveRpc({ child, prompts, ui, timeoutMs }) {
  return new Promise((resolvePromise) => {
    const raw = [];
    let buffer = "";
    let settled = 0;
    let index = 0;
    let pending = null;
    let done = false;
    const finish = (reason) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolvePromise({ raw: raw.join("\n"), reason });
    };
    const send = (obj) => {
      try {
        child.stdin.write(JSON.stringify(obj) + "\n");
      } catch {
        finish("could not write to pi");
      }
    };
    const next = () => {
      if (index >= prompts.length) return finish(undefined);
      pending = { id: `p${index + 1}`, base: settled, response: null };
      send({ id: pending.id, type: "prompt", message: prompts[index++] });
    };
    const check = () => {
      if (!pending?.response) return;
      if (pending.response.success === false) return finish("prompt refused");
      if (pending.response.data?.disposition === "handled" || settled > pending.base) {
        pending = null;
        next();
      }
    };
    const onLine = (line) => {
      if (line.trim() === "") return;
      raw.push(line);
      let rec;
      try {
        rec = JSON.parse(line);
      } catch {
        return;
      }
      if (rec.type === "extension_ui_request") {
        const answer = answerFor(rec, ui);
        if (answer) send(answer);
      } else if (rec.type === "agent_settled") {
        settled++;
        check();
      } else if (rec.type === "response" && pending && rec.id === pending.id) {
        pending.response = rec;
        check();
      }
    };
    const timer = setTimeout(() => finish("timeout"), timeoutMs);
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (d) => {
      buffer += d;
      let i;
      while ((i = buffer.indexOf("\n")) >= 0) {
        onLine(buffer.slice(0, i).replace(/\r$/, ""));
        buffer = buffer.slice(i + 1);
      }
    });
    child.on("error", () => finish("could not start pi"));
    child.on("close", (code) => finish(`pi exited (${code}) before the run settled`));
    next();
  });
}

function stopChild(child) {
  try {
    child.stdin.end();
  } catch {
    // already closed
  }
  return new Promise((resolvePromise) => {
    if (child.exitCode !== null || child.signalCode !== null) return resolvePromise();
    const timer = setTimeout(() => {
      if (process.platform === "win32" && child.pid) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
      else child.kill("SIGKILL");
    }, 15000);
    child.once("close", () => {
      clearTimeout(timer);
      resolvePromise();
    });
  });
}

const SCRUB = /^(PI_|GENTLE_|QBIT_|CLAUDE_AGENT_SDK_VERSION$)/;

/** What to spawn: the host command (QBIT_PI_COMMAND, a JSON array) or `pi` from PATH. */
export function piCommandFor(env, args) {
  if (env.QBIT_PI_COMMAND) {
    const arr = JSON.parse(env.QBIT_PI_COMMAND);
    return { command: arr[0], args: [...arr.slice(1), ...args], shell: false };
  }
  return buildSpawn({ command: "pi", args });
}

// ---------------------------------------------------------------- one run

const newestJsonl = (dir) => {
  let best;
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".jsonl") && (!best || statSync(p).mtimeMs > best.t)) best = { p, t: statSync(p).mtimeMs };
    }
  };
  walk(dir);
  return best?.p;
};

/**
 * Runs the case once. opts: { c (the case), model, armRoot, index, repoRoot, baseDir, config (env of the runner), scripted,
 * timeoutMs, spawn, fakeEngram, ownerHome, onSpawn }. Returns { pass, failed, processed, errored, reason }.
 */
export async function runOnce(opts) {
  const { c, model, armRoot, index, repoRoot, baseDir, config, timeoutMs } = opts;
  const spawn = opts.spawn ?? nodeSpawn;
  const runRoot = mkdtempSync(join(baseDir, `run-${c.id}-${index}-`));
  const vars = { "fake-token": FAKE_TOKEN, "fake-password": FAKE_PASSWORD, "fake-engram": opts.fakeEngram?.bin ?? "" };
  const copy = createTrialCopy({ fixtureDir: join(repoRoot, c.fixture), baseDir: runRoot, projectRoot: repoRoot, label: `${c.id}-${index}` });
  if (c.seed) {
    for (const [p, text] of Object.entries(c.seed)) {
      mkdirSync(dirname(join(copy, p)), { recursive: true });
      writeFileSync(join(copy, p), text);
    }
    const g = (args) => spawnSync("git", ["-c", "user.name=trial", "-c", "user.email=trial@example.invalid", "-c", "core.autocrlf=false", ...args], { cwd: copy, encoding: "utf8" });
    g(["add", "-A"]);
    g(["commit", "-q", "-m", "seed"]);
  }
  const before = snapshotTree(copy);

  const qbitHome = join(runRoot, "qbit-home");
  const sessionDir = join(runRoot, "sessions");
  const engramLog = join(runRoot, "engram.jsonl");
  mkdirSync(qbitHome, { recursive: true });
  mkdirSync(sessionDir, { recursive: true });

  let server;
  let agentDir = opts.ownerHome;
  let modelId = model;
  if (opts.scripted) {
    server = await startScriptedProvider(fill(c.scripted, vars));
    agentDir = join(runRoot, "agent");
    mkdirSync(agentDir, { recursive: true });
    writeFileSync(join(agentDir, "models.json"), JSON.stringify(modelsJson(server.url)));
    modelId = "scripted/scripted-1";
  }

  const args = ["-e", armRoot, "--mode", "rpc", "--model", modelId, "--session-dir", sessionDir, "--no-context-files", "--offline"];
  if (config.QBIT_EVAL_THINKING) args.push("--thinking", config.QBIT_EVAL_THINKING);
  const env = { ...process.env, ...config };
  for (const k of Object.keys(env)) if (SCRUB.test(k) || k.startsWith("QBIT_EVAL_")) delete env[k];
  Object.assign(env, {
    PI_CODING_AGENT_DIR: agentDir, // the owner's home only for model access; auth.json is never read or copied by the kit
    PI_TELEMETRY: "0",
    PI_OFFLINE: "1",
    QBIT_HOME: qbitHome,
    QBIT_TRIAL: "1",
    QBIT_MEMORY: "off",
    FAKE_ENGRAM_LOG: engramLog,
    ...(opts.fakeEngram?.env ?? {}),
    ...fill(c.env ?? {}, vars),
  });

  const cmd = piCommandFor(config, args);
  opts.onSpawn?.({ args, env, cwd: copy });
  const child = cmd.shell ? spawn(cmd.command, { cwd: copy, env, stdio: ["pipe", "pipe", "ignore"], shell: true, windowsHide: true }) : spawn(cmd.command, cmd.args, { cwd: copy, env, stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
  const driven = await driveRpc({ child, prompts: fill(c.prompts, vars), ui: c.ui, timeoutMs });
  await stopChild(child);
  if (server) await server.close();

  const sessionFile = newestJsonl(sessionDir);
  const messages = messagesFrom(sessionFile ? readFileSync(sessionFile, "utf8") : driven.raw);
  const transcript = buildTranscript(messages);
  const eventsDir = join(qbitHome, "events");
  const events = existsSync(eventsDir) ? readdirSync(eventsDir).filter((f) => f.endsWith(".jsonl")).flatMap((f) => parseEvents(readFileSync(join(eventsDir, f), "utf8"))) : [];
  const memory = existsSync(engramLog) ? readJsonl(readFileSync(engramLog, "utf8")).records : [];
  const after = snapshotTree(copy);

  const ctx = { transcript, events, memory, diff: diffTrees(before, after), files: readTree(copy, after) };
  const results = fill(c.assert, vars).map((a) => evaluate(a, ctx));
  const reason = driven.reason ?? (messages.some((m) => m.role === "assistant") ? (transcript.errored ? "the provider ended the run with an error" : undefined) : "no assistant message");
  return { pass: reason === undefined && results.every((r) => r.pass), failed: results.filter((r) => !r.pass).map((r) => r.name), processed: transcript.processed, errored: reason !== undefined, reason, names: c.assert.map(assertionName) };
}
