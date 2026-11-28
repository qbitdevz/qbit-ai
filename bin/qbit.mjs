#!/usr/bin/env node
// Starts the globally installed `pi` in qbit-ai's own home, loading this package for this run only.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildLaunch, buildSpawn } from "./launch.mjs";
import { findOnPath, isSetupCommand, probePiVersion, runSetup } from "./setup.mjs";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const launch = buildLaunch({ env: process.env, argv: process.argv.slice(2), userHome: homedir(), packageRoot });
mkdirSync(launch.home, { recursive: true });
const version = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")).version;
const explicit = isSetupCommand(process.argv.slice(2));
// First run (or `qbit setup`): checks, personal import, record, summary. Later runs: only the import, which speaks only when it imports.
const setup = runSetup({
  env: process.env,
  userHome: homedir(),
  home: launch.home,
  version,
  nodeVersion: process.versions.node,
  platform: process.platform,
  find: (name) => findOnPath(name, { env: process.env }),
  piVersion: () => probePiVersion({ env: process.env, home: launch.home }),
  force: explicit,
});
if (explicit) {
  // The explicit command only reports; it starts no model.
  console.log(setup.lines.join(String.fromCharCode(10)));
  process.exit(setup.ok ? 0 : 1);
}
for (const line of setup.lines) console.error(line);

const run = buildSpawn(launch);
// Windows: one command string with shell: true and no argument array (see buildSpawn; avoids DEP0190).
const child = run.shell
  ? spawn(run.command, { env: launch.env, stdio: "inherit", shell: true })
  : spawn(run.command, run.args, { env: launch.env, stdio: "inherit" });
child.on("error", (error) => {
  console.error(`qbit-ai: could not start pi: ${error.message}`);
  process.exit(1);
});
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
