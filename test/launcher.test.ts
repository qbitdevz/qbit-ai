import { test } from "node:test";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { buildLaunch, quoteForCmd, resolveHome } from "../bin/launch.mjs";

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

test("S5 quoteForCmd quotes only what cmd.exe would split", () => {
  assert.equal(quoteForCmd("plain"), "plain");
  assert.equal(quoteForCmd("a b"), '"a b"');
  assert.equal(quoteForCmd('say "hi"'), '"say \\"hi\\""');
  assert.equal(quoteForCmd(""), '""');
});
