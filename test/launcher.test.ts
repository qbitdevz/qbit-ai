import { test } from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { buildLaunch, buildSpawn, quoteForCmdShim, resolveHome } from "../bin/launch.mjs";

const userHome = resolve("/users/someone");
const pkg = resolve("/opt/qbit-ai");

test("S5 home defaults to ~/.qbit-ai/agent", () => {
  assert.equal(resolveHome({}, userHome), join(userHome, ".qbit-ai", "agent"));
  assert.equal(resolveHome({ QBIT_HOME: "" }, userHome), join(userHome, ".qbit-ai", "agent"));
});

test("S5 QBIT_HOME overrides the home", () => {
  assert.equal(resolveHome({ QBIT_HOME: resolve("/data/q") }, userHome), resolve("/data/q"));
});

test("S5 the launch sets PI_CODING_AGENT_DIR and loads this package with -e, then the user's arguments", () => {
  const l = buildLaunch({ env: { A: "1", PI_CODING_AGENT_DIR: "/elsewhere" }, argv: ["-p", "hello world"], userHome, packageRoot: pkg });
  assert.equal(l.command, "pi");
  assert.deepEqual(l.args, ["-e", pkg, "-p", "hello world"]);
  assert.equal(l.env.PI_CODING_AGENT_DIR, join(userHome, ".qbit-ai", "agent"));
  assert.equal(l.env.A, "1");
  assert.equal(l.home, l.env.PI_CODING_AGENT_DIR);
});

test("S5 nothing points to ~/.pi/agent", () => {
  const l = buildLaunch({ env: {}, argv: [], userHome, packageRoot: pkg });
  const piAgent = join(userHome, ".pi");
  for (const v of [l.home, l.env.PI_CODING_AGENT_DIR, ...l.args]) assert.ok(!String(v).startsWith(piAgent));
  assert.throws(
    () => buildLaunch({ env: { QBIT_HOME: join(userHome, ".pi", "agent") }, argv: [], userHome, packageRoot: pkg }),
    /\.pi/,
  );
});

test("S7 no Claude bridge is mentioned or enabled by the launcher", () => {
  const l = buildLaunch({ env: {}, argv: [], userHome, packageRoot: pkg });
  assert.doesNotMatch(JSON.stringify(l), /claude|bridge/i);
});

// Prompts like the trial ones: Spanish, accents, commas, inverted question mark, quotes, cmd metacharacters.
const NASTY = [
  "plain",
  "",
  "a b",
  'say "hi" now',
  "¿Qué hace esta función, y por qué falla con acentos: á é í ó ú ñ?",
  "100% & más | menos > nada < algo ^ (x) !y!",
  "trailing backslash \\",
  "quote then backslash \\\" end",
  "C:\\Users\\nombre apellido\\proyecto",
];

test("S5 on Windows the launch is one command string, with no argument array (no DEP0190)", () => {
  const l = buildLaunch({ env: {}, argv: NASTY, userHome, packageRoot: pkg });
  const s = buildSpawn(l, "win32");
  assert.equal(s.shell, true);
  assert.deepEqual(s.args, []);
  assert.equal(typeof s.command, "string");
  assert.ok(s.command.startsWith("pi "));
  assert.ok(s.command.includes("¿Qué"));
  assert.ok(!/[\r\n]/.test(s.command));
});

test("S5 elsewhere the launch passes the array as is and uses no shell", () => {
  const l = buildLaunch({ env: {}, argv: ["-p", "¿Qué tal?"], userHome, packageRoot: pkg });
  assert.deepEqual(buildSpawn(l, "linux"), { command: "pi", args: l.args, shell: false });
});

test("S5 on Windows every argument reaches a .cmd shim unchanged", { skip: process.platform !== "win32" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "qbit-shim-test-"));
  writeFileSync(join(dir, "dump.mjs"), "process.stdout.write(JSON.stringify(process.argv.slice(2)));");
  // Same shape as npm's shim: forwards %* to node.
  writeFileSync(join(dir, "fakepi.cmd"), ["@echo off", `"${process.execPath}" "%~dp0dump.mjs" %*`, ""].join("\r\n"));
  const args = NASTY.filter((a) => a !== "");
  const s = buildSpawn({ command: "fakepi", args }, "win32");
  const r = spawnSync(s.command, { shell: true, encoding: "utf8", env: { ...process.env, PATH: dir + ";" + process.env.PATH } });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), args);
});

test("B1 quoteForCmdShim refuses CR, LF and NUL; buildSpawn on Windows refuses them", () => {
  for (const bad of ["a\nb", "a\rb", "a\0b", "x\n"]) {
    assert.throws(() => quoteForCmdShim(bad), /control|newline|NUL/i, JSON.stringify(bad));
    assert.throws(() => buildSpawn({ command: "pi", args: ["--skill", bad, "-e", "P"] }, "win32"));
  }
  assert.doesNotThrow(() => quoteForCmdShim("fine\ttab"));
});
