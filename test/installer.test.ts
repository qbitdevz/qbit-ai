import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, chmodSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, delimiter } from "node:path";
import { spawnSync } from "node:child_process";
import {
  TESTED_PI, MARKER, findOnPath, parseVersion, checkPrerequisites, runSetup, isSetupCommand,
} from "../bin/setup.mjs";

const root = resolve(import.meta.dirname, "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const CRED = "auth" + ".json"; // Pi's credential file name, built so this test file never spells it out

function fixture(source?: string) {
  const dir = mkdtempSync(join(tmpdir(), "qbit-setup-"));
  const userHome = join(dir, "user");
  const home = join(dir, "qhome");
  mkdirSync(join(userHome, ".pi", "agent"), { recursive: true });
  if (source !== undefined) writeFileSync(join(userHome, ".pi", "agent", "AGENTS.md"), source);
  return { dir, userHome, home };
}
const tested = TESTED_PI[0];
const allFound = (name: string) => `/bin/${name}`;
const base = (over = {}) => ({
  env: {}, platform: "linux", nodeVersion: "26.13.1", find: allFound, piVersion: () => tested, ...over,
});
const byId = (r: any, id: string) => r.items.find((i: any) => i.id === id);

test("T1 findOnPath finds files in PATH directories, honours PATHEXT on win32, ignores the rest", () => {
  const dir = mkdtempSync(join(tmpdir(), "qbit-path-"));
  const a = join(dir, "a"), b = join(dir, "b");
  mkdirSync(a); mkdirSync(b); mkdirSync(join(b, "dirtool"));
  writeFileSync(join(b, "tool"), "x");
  assert.equal(findOnPath("tool", { env: { PATH: a + delimiter + b }, platform: "linux" }), join(b, "tool"));
  assert.equal(findOnPath("dirtool", { env: { PATH: b }, platform: "linux" }), undefined);
  assert.equal(findOnPath("nope", { env: { PATH: a + delimiter + b }, platform: "linux" }), undefined);
  assert.equal(findOnPath("tool", { env: {}, platform: "linux" }), undefined);
  const files = new Set([join("C:\\x", "pi.CMD")]);
  const isFile = (p: string) => files.has(p);
  assert.equal(findOnPath("pi", { env: { PATH: "C:\\y;C:\\x", PATHEXT: ".EXE;.CMD" }, platform: "win32", isFile }), join("C:\\x", "pi.CMD"));
  assert.equal(findOnPath("pi", { env: { PATH: "C:\\x" }, platform: "linux", isFile }), undefined);
});

test("T2 parseVersion takes the first x.y.z", () => {
  assert.equal(parseVersion("pi v1.6.0 (build 3)\n"), "1.6.0");
  assert.equal(parseVersion("1.2.3-beta.1"), "1.2.3");
  assert.equal(parseVersion("nothing"), undefined);
  assert.equal(parseVersion(undefined), undefined);
});

test("T3 everything present: all ok", () => {
  const r = checkPrerequisites(base());
  assert.equal(r.ok, true);
  for (const id of ["pi", "node", "git", "engram", "qbit-vault"]) assert.equal(byId(r, id).status, "ok", id);
});

test("T4 pi missing fails; an untested or unreadable pi version only warns", () => {
  const missing = checkPrerequisites(base({ find: (n: string) => (n === "pi" ? undefined : `/bin/${n}`), piVersion: () => undefined }));
  assert.equal(byId(missing, "pi").status, "missing");
  assert.equal(missing.ok, false);
  const other = checkPrerequisites(base({ piVersion: () => "9.9.9" }));
  assert.equal(byId(other, "pi").status, "warn");
  assert.match(byId(other, "pi").text, /9\.9\.9/);
  assert.ok(byId(other, "pi").text.includes(tested));
  assert.equal(other.ok, true);
  const unknown = checkPrerequisites(base({ piVersion: () => undefined }));
  assert.equal(byId(unknown, "pi").status, "warn");
  assert.match(byId(unknown, "pi").text, /unknown/);
  assert.equal(unknown.ok, true);
});

test("T5 node 22 and above ok, below warns", () => {
  assert.equal(byId(checkPrerequisites(base({ nodeVersion: "22.0.0" })), "node").status, "ok");
  const old = checkPrerequisites(base({ nodeVersion: "20.11.0" }));
  assert.equal(byId(old, "node").status, "warn");
  assert.equal(old.ok, true);
});

test("T6 git missing fails; optional tools missing are reported with what they enable and never fail", () => {
  const nogit = checkPrerequisites(base({ find: (n: string) => (n === "git" ? undefined : `/bin/${n}`) }));
  assert.equal(byId(nogit, "git").status, "missing");
  assert.equal(nogit.ok, false);
  const r = checkPrerequisites(base({ find: (n: string) => (n === "pi" || n === "git" ? `/bin/${n}` : undefined) }));
  assert.equal(r.ok, true);
  assert.equal(byId(r, "engram").status, "missing");
  assert.match(byId(r, "engram").text, /memory/i);
  assert.equal(byId(r, "qbit-vault").status, "missing");
  assert.match(byId(r, "qbit-vault").text, /credential/i);
  assert.match(byId(r, "engram").text, /install it yourself/i);
});

test("T6 QBIT_ENGRAM_BIN is the engram probe when set", () => {
  const seen: string[] = [];
  checkPrerequisites(base({ env: { QBIT_ENGRAM_BIN: "/opt/eng" }, find: (n: string) => (seen.push(n), `/bin/${n}`) }));
  assert.ok(seen.includes("/opt/eng"));
  assert.ok(!seen.includes("engram"));
});

const run = (f: ReturnType<typeof fixture>, over = {}) =>
  runSetup({ ...base(), userHome: f.userHome, home: f.home, version: "0.1.0", now: () => new Date("2026-11-28T10:00:00Z"), ...over });

test("T7 first run creates the home, imports, records the version and prints a short summary", () => {
  const f = fixture("# Mine\nrule\n");
  const r = run(f);
  assert.equal(r.ran, true);
  assert.equal(r.ok, true);
  assert.equal(readFileSync(join(f.home, "AGENTS.md"), "utf8"), "# Mine\nrule\n");
  const marker = JSON.parse(readFileSync(join(f.home, MARKER), "utf8"));
  assert.deepEqual(marker, { version: "0.1.0", node: "26.13.1", pi: tested, at: "2026-11-28T10:00:00.000Z" });
  assert.ok(r.lines.length <= 12 && r.lines.length >= 5);
  const text = r.lines.join("\n");
  assert.match(text, /0\.1\.0/);
  assert.match(text, /imported/);
  assert.ok(r.lines.every((l: string) => !l.includes("\n")));
});

test("T8 second run is silent: nothing ran, no lines", () => {
  const f = fixture("# Mine\n");
  run(f);
  const before = readFileSync(join(f.home, MARKER), "utf8");
  const r = run(f, { now: () => new Date("2027-01-01T00:00:00Z") });
  assert.equal(r.ran, false);
  assert.deepEqual(r.lines, []);
  assert.equal(readFileSync(join(f.home, MARKER), "utf8"), before);
});

test("T8 after setup the personal import keeps its own trigger (home file missing: imports, says so)", () => {
  const f = fixture("# Mine\n");
  run(f);
  writeFileSync(join(f.userHome, ".pi", "agent", "AGENTS.md"), "# Changed\n");
  unlinkSync(join(f.home, "AGENTS.md"));
  const r = run(f);
  assert.equal(r.ran, false);
  assert.equal(r.lines.length, 1);
  assert.match(r.lines[0], /imported/);
});

test("T9 force runs again and rewrites the record", () => {
  const f = fixture();
  run(f);
  const r = run(f, { force: true, version: "0.2.0" });
  assert.equal(r.ran, true);
  assert.equal(JSON.parse(readFileSync(join(f.home, MARKER), "utf8")).version, "0.2.0");
});

test("T10 pi missing: the record is not written, so the next run repeats", () => {
  const f = fixture();
  const noPi = { find: (n: string) => (n === "pi" ? undefined : `/bin/${n}`), piVersion: () => undefined };
  const r = run(f, noPi);
  assert.equal(r.ran, true);
  assert.equal(r.ok, false);
  assert.equal(existsSync(join(f.home, MARKER)), false);
  assert.equal(run(f, noPi).ran, true);
  assert.equal(run(f).ran, true);
  assert.equal(run(f).ran, false);
});

test("T11 an unparsable record is a first run; an unwritable record gives one line and no throw", () => {
  const f = fixture();
  mkdirSync(f.home, { recursive: true });
  writeFileSync(join(f.home, MARKER), "{not json");
  assert.equal(run(f).ran, true);
  assert.equal(JSON.parse(readFileSync(join(f.home, MARKER), "utf8")).version, "0.1.0");
  const g = fixture();
  mkdirSync(join(g.home, MARKER), { recursive: true }); // a directory where the file should go
  const r = run(g, { force: true });
  assert.equal(r.ran, true);
  assert.match(r.lines.join("\n"), /could not record/);
});

test("T12 setup writes only inside the home and never touches credentials", () => {
  const f = fixture("# Mine\n");
  const cred = join(f.userHome, ".pi", "agent", CRED);
  writeFileSync(cred, '{"secret":"keep"}');
  const piBefore = readdirSync(join(f.userHome, ".pi", "agent")).sort();
  run(f);
  assert.equal(readFileSync(cred, "utf8"), '{"secret":"keep"}');
  assert.deepEqual(readdirSync(join(f.userHome, ".pi", "agent")).sort(), piBefore);
  assert.deepEqual(readdirSync(f.home).sort(), ["AGENTS.md", MARKER]);
  assert.ok(!readFileSync(join(root, "bin", "setup.mjs"), "utf8").includes(CRED));
});

test("T13 isSetupCommand: only the sole argument setup or --setup", () => {
  assert.equal(isSetupCommand(["setup"]), true);
  assert.equal(isSetupCommand(["--setup"]), true);
  for (const a of [[], ["setup", "x"], ["-p", "setup"], ["--setup", "--x"], ["Setup"]]) assert.equal(isSetupCommand(a), false);
});

function launcherEnv(f: ReturnType<typeof fixture>, { withPi = true } = {}) {
  const bin = join(f.dir, "fakebin");
  mkdirSync(bin, { recursive: true });
  const log = join(f.dir, "pi-calls.txt");
  const add = (name: string, winBody: string, shBody: string) => {
    if (process.platform === "win32") writeFileSync(join(bin, `${name}.cmd`), winBody);
    else { writeFileSync(join(bin, name), shBody); chmodSync(join(bin, name), 0o755); }
  };
  writeFileSync(join(bin, "pi-dump.mjs"), `import { appendFileSync } from "node:fs";
const a = process.argv.slice(2);
appendFileSync(${JSON.stringify(log)}, a.join(" ") + "\\n");
if (a[0] === "--version") console.log(${JSON.stringify(tested)});`);
  if (withPi) add("pi", `@echo off
"${process.execPath}" "%~dp0pi-dump.mjs" %*
`,
    `#!/bin/sh
exec "${process.execPath}" "$(dirname "$0")/pi-dump.mjs" "$@"
`);
  add("git", "@echo off\r\nexit /b 0\r\n", "#!/bin/sh\nexit 0\n");
  // PATH holds only the fake bin and the directory of node, so the machine's real pi is not found.
  const nodeDir = join(process.execPath, "..");
  const env: Record<string, string | undefined> = {
    ...process.env, PATH: bin + delimiter + nodeDir, HOME: f.userHome, USERPROFILE: f.userHome, QBIT_HOME: f.home,
  };
  if (process.platform === "win32") {
    delete env.Path;
    env.PATH = bin + delimiter + nodeDir + delimiter + join(process.env.SystemRoot ?? "C:\\Windows", "System32");
  }
  delete env.QBIT_PERSONAL_SOURCE;
  return { env, log };
}
const qbit = (env: any, ...args: string[]) => spawnSync(process.execPath, [join(root, "bin", "qbit.mjs"), ...args], { env, encoding: "utf8" });

test("T14 launcher: first run prints the summary on stderr and starts pi; the second run is silent", () => {
  const f = fixture("# Mine\n");
  const { env, log } = launcherEnv(f);
  const first = qbit(env, "-p", "hi");
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stderr, /setup/i);
  assert.match(first.stderr, /imported/);
  assert.ok(first.stderr.trim().split("\n").length <= 12);
  assert.ok(existsSync(join(f.home, MARKER)));
  assert.match(readFileSync(log, "utf8"), /-p hi/);
  const second = qbit(env, "-p", "hi");
  assert.equal(second.status, 0, second.stderr);
  assert.equal(second.stderr.trim(), "");
});

test("T14 launcher: `qbit setup` reports on stdout, starts no model, exits 0 (1 without pi)", () => {
  const f = fixture();
  const { env, log } = launcherEnv(f);
  const r = qbit(env, "setup");
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /pi/);
  assert.match(r.stdout, /qbit-vault/);
  const calls = readFileSync(log, "utf8").trim().split(/\r?\n/);
  assert.ok(calls.every((c) => c.trim().startsWith("--version")), calls.join("|"));
  const again = qbit(env, "--setup");
  assert.equal(again.status, 0);
  assert.ok(again.stdout.length > 0);
  const g = fixture();
  const noPi = launcherEnv(g, { withPi: false });
  const bad = qbit(noPi.env, "setup");
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /missing/);
});

test("T15 package.json is installable from GitHub", () => {
  assert.ok(pkg.bin?.qbit);
  assert.match(readFileSync(join(root, pkg.bin.qbit), "utf8"), /^#!\/usr\/bin\/env node/);
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.peerDependenciesMeta?.["@earendil-works/pi-coding-agent"]?.optional, true);
  assert.ok(pkg.engines?.node);
  const top = (p: string) => p.replace(/^\.\//, "").split("/")[0];
  const needed = new Set<string>(["bin", "rules", ...pkg.pi.extensions.map(top), ...pkg.pi.skills.map(top)]);
  const files = new Set<string>(pkg.files.map((p: string) => p.replace(/^\.\//, "").replace(/\/$/, "")));
  for (const n of needed) assert.ok(files.has(n), `files must include ${n}`);
});

test("T16 the pack contains what runs and nothing else", () => {
  const r = spawnSync("npm pack --dry-run --json", { cwd: root, encoding: "utf8", shell: true });
  assert.equal(r.status, 0, r.stderr);
  const list: string[] = JSON.parse(r.stdout)[0].files.map((f: any) => f.path.replace(/\\/g, "/"));
  for (const must of ["bin/qbit.mjs", "bin/setup.mjs", "rules/core.md", "extensions/qbit-core.ts", "package.json", "README.md"])
    assert.ok(list.includes(must), must);
  assert.ok(list.some((p) => p.startsWith("skills/interface-design/")));
  assert.ok(!list.some((p) => /^(test|trials|docs|odd|\.atl)\//.test(p)));
});
