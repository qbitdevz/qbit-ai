#!/usr/bin/env node
// Starts the globally installed `pi` in qbit-ai's own home, loading this package for this run only.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildLaunch, buildSpawn } from "./launch.mjs";
import { importPersonal } from "./personal.mjs";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const launch = buildLaunch({ env: process.env, argv: process.argv.slice(2), userHome: homedir(), packageRoot });
mkdirSync(launch.home, { recursive: true });
const imported = importPersonal({ env: process.env, userHome: homedir(), home: launch.home });
if (imported.line) console.error(imported.line);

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
