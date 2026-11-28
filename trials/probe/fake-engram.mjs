#!/usr/bin/env node
// Stands in for the `engram` binary (docs/build/phase4/02-eval-kit.md 3.2) so memory behaviour is observable without Engram and
// without a network. Every call appends { op, args } to the JSONL file named by FAKE_ENGRAM_LOG (the arguments after the
// sub-command). `search` answers in the format `extensions/memory/engram.ts` reads, from the saves in that file (the last save
// of a topic key wins, as in Engram). It touches no other file.
//   QBIT_ENGRAM_BIN=<this file or a launcher of it>
// On Windows the runner makes `engram.exe` from node and loads this file with NODE_OPTIONS=--import (see trials/eval/run.mjs);
// the guard below keeps that preload silent in every other node process.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

const flagOf = (args, name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

function savedEntries(log) {
  const lines = existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean) : [];
  const byKey = new Map();
  lines.forEach((l, n) => {
    const c = JSON.parse(l);
    if (c.op !== "save") return;
    const key = flagOf(c.args, "--topic") ?? `n${n}`;
    byKey.set(key, { title: c.args[0], content: c.args[1], type: flagOf(c.args, "--type"), project: flagOf(c.args, "--project") ?? "", at: c.at });
  });
  return [...byKey.values()];
}

export function run(argv, log, out = (s) => process.stdout.write(s)) {
  const [op, ...args] = argv;
  if (op !== "save" && op !== "search") {
    process.stderr.write(`fake-engram: unknown command ${op ?? ""}\n`);
    return 1;
  }
  if (log) appendFileSync(log, JSON.stringify({ op, args, at: new Date().toISOString() }) + "\n");
  if (op === "save" || !log) return 0;
  const words = String(args[0] ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const type = flagOf(args, "--type");
  const limit = Number(flagOf(args, "--limit") ?? 10);
  const hits = savedEntries(log)
    .filter((e) => (!type || e.type === type) && words.some((w) => `${e.title}\n${e.content}`.toLowerCase().includes(w)))
    .slice(0, limit);
  hits.forEach((e, i) => {
    const when = String(e.at ?? new Date().toISOString()).replace("T", " ").slice(0, 19);
    out(`[${i + 1}] #${i + 1} (${e.type}) — ${e.title}\n    ${e.content}\n    ${when} | project: ${e.project} | scope: personal\n\n`);
  });
  return 0;
}

const asProgram = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
// On Windows the runner copies node.exe to engram.exe and preloads this file: act only when the executable is that copy.
const asPreload = !asProgram && /^engram(\.exe)?$/i.test(basename(process.execPath)) && process.env.FAKE_ENGRAM_LOG;
if (asProgram) process.exit(run(process.argv.slice(2), process.env.FAKE_ENGRAM_LOG));
// node took the sub-command for a script path: its base name is the sub-command
if (asPreload) process.exit(run([basename(process.argv[1]), ...process.argv.slice(2)], process.env.FAKE_ENGRAM_LOG));
