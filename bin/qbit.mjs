#!/usr/bin/env node
// Starts the globally installed `pi` in qbit-ai's own home, loading this package for this run only.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildLaunch, quoteForCmd } from "./launch.mjs";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const launch = buildLaunch({ env: process.env, argv: process.argv.slice(2), userHome: homedir(), packageRoot });
mkdirSync(launch.home, { recursive: true });

const windows = process.platform === "win32";
const child = spawn(launch.command, windows ? launch.args.map(quoteForCmd) : launch.args, {
  env: launch.env,
  stdio: "inherit",
  shell: windows,
});
child.on("error", (error) => {
  console.error(`qbit-ai: could not start pi: ${error.message}`);
  process.exit(1);
});
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
