// Phase 4 unit 5, build step 1 (docs/build/phase4/05-claims-against-events.md 3.1 and test 2): can an extension see the exit
// status of Pi's real `bash` tool? Two checks against a real Pi with a scripted provider (no model, no network):
//  - the probe extension trials/probe/bash-result.ts records what a `tool_result` carries for `true`, `false` and `exit 3`;
//  - qbit-ai itself, loaded as the package, writes the ledger entries (`qbit-evidence`) into the session with the same ok flags.
// Observed with Pi 1.6.0: `isError` is false for exit 0 and true for a non-zero exit (the text then ends with
// "Command exited with code N"), so the ledger reads `ok` from `isError` and needs no fallback.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { modelsJson, startScriptedProvider } from "../trials/probe/scripted-provider.mjs";
import { driveRpc, piCommandFor } from "../trials/eval/run.mjs";

const root = resolve(import.meta.dirname, "..");
const piOnPath = spawnSync(process.platform === "win32" ? "where" : "which", ["pi"], { encoding: "utf8" }).status === 0;
const skip = !piOnPath && "pi is not installed here";

/** Runs one scripted session; returns the session folder and the extra log file. */
async function session(extension, steps, env = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-evidence-bash-"));
  const agent = join(base, "agent");
  const cwd = join(base, "project");
  const sessions = join(base, "sessions");
  for (const d of [agent, cwd, sessions]) mkdirSync(d, { recursive: true });
  const server = await startScriptedProvider(steps);
  writeFileSync(join(agent, "models.json"), JSON.stringify(modelsJson(server.url)));
  const log = join(base, "probe.jsonl");
  const args = ["-e", extension, "--mode", "rpc", "--model", "scripted/scripted-1", "--session-dir", sessions, "--no-context-files", "--offline"];
  const cmd = piCommandFor({}, args);
  const childEnv = { ...process.env, PI_CODING_AGENT_DIR: agent, PI_OFFLINE: "1", PI_TELEMETRY: "0", QBIT_HOME: join(base, "qbit-home"), QBIT_MEMORY: "off", QBIT_PROBE_LOG: log, ...env };
  for (const k of Object.keys(childEnv)) if (/^(GENTLE_|QBIT_EVAL_)/.test(k)) delete childEnv[k];
  const child = cmd.shell
    ? spawn(cmd.command, { cwd, env: childEnv, stdio: ["pipe", "pipe", "ignore"], shell: true, windowsHide: true })
    : spawn(cmd.command, cmd.args, { cwd, env: childEnv, stdio: ["pipe", "pipe", "ignore"], windowsHide: true });
  const driven = await driveRpc({ child, prompts: ["run the commands"], ui: {}, timeoutMs: 90000 });
  try {
    child.stdin.end();
  } catch {
    // already closed
  }
  if (process.platform === "win32" && child.pid) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
  else child.kill("SIGKILL");
  await server.close();
  return { sessions, log, reason: driven.reason };
}

const lines = (file) => (existsSync(file) ? readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
const jsonlFiles = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? jsonlFiles(join(dir, n)) : n.endsWith(".jsonl") ? [join(dir, n)] : []));

const STEPS = [
  { tool: "bash", args: { command: "true" } },
  { tool: "bash", args: { command: "false" } },
  { tool: "bash", args: { command: "echo before; exit 3" } },
  { text: "done" },
];

test("EV-2 spike: a real bash tool_result carries isError false for exit 0 and true for a non-zero exit", { skip }, async () => {
  const r = await session(join(root, "trials", "probe", "bash-result.ts"), STEPS);
  const seen = lines(r.log);
  assert.equal(seen.length, 3, `the probe saw ${seen.length} bash results (${r.reason ?? "settled"})`);
  assert.deepEqual(seen.map((s) => [s.command, s.isError]), [["true", false], ["false", true], ["echo before; exit 3", true]]);
  assert.deepEqual(seen[0].exitLine, []);
  assert.deepEqual(seen[1].exitLine, ["Command exited with code N"]);
  assert.ok(seen[1].keys.includes("isError") && seen[1].keys.includes("input"), "the event has isError and the call's input");
});

test("EV-2 qbit-ai records the same facts: the session holds a qbit-evidence entry per bash call, ok from isError, with no output", { skip }, async () => {
  const r = await session(root, STEPS);
  const entries = jsonlFiles(r.sessions)
    .flatMap((f) => lines(f))
    .filter((e) => e.type === "custom" && e.customType === "qbit-evidence")
    .map((e) => e.data);
  const bash = entries.filter((e) => e.tool === "bash");
  assert.deepEqual(bash.map((e) => [e.command, e.ok, e.kind]), [["true", true, "command"], ["false", false, "command"], ["echo before; exit 3", false, "command"]], r.reason);
  assert.equal(JSON.stringify(entries).includes("Command exited"), false, "the exit line is not stored");
  assert.deepEqual(bash.map((e) => e.seq), [0, 1, 2]);
});
