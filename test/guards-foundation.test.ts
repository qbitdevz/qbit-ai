import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, utimesSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { F0_REASON } from "../extensions/guards/f0.ts";
import { extractPaths, normalisePath, normaliseToolName, samePath } from "../extensions/guards/tools.ts";
import { GUARDS } from "../extensions/guards/registry.ts";
import type { GuardDef, GuardResult } from "../extensions/guards/types.ts";

const NO_UI =
  "Needs the user's confirmation: Run it? No interface is available here, so it was not run. Ask the user; if they agree, it runs from a session that can ask them.";

type Fixture = ReturnType<typeof fixture>;

function fixture(
  guards: GuardDef[],
  opts: { hasUI?: boolean; confirm?: boolean; env?: Record<string, string>; git?: (cwd: string) => string | undefined } = {},
) {
  const base = mkdtempSync(join(tmpdir(), "qbit-guards-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  const notes: string[] = [];
  const ctx = {
    cwd: project,
    hasUI: opts.hasUI ?? true,
    ui: {
      notify: (m: string) => notes.push(m),
      confirm: async () => opts.confirm ?? true,
    },
    sessionManager: { getSessionId: () => "sess-1" },
  };
  const g = createGuards({
    guards,
    env: { QBIT_HOME: home, ...opts.env },
    userHome: base,
    now: () => new Date("2026-11-27T19:40:12.345Z"),
    git: opts.git ?? (() => undefined),
  });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f)
      ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD")
      : [];
  };
  return { base, home, project, notes, ctx, g, events };
}

const call = (f: Fixture, tool: string, input: Record<string, unknown>) =>
  f.g.toolCall({ toolName: tool, toolCallId: "c1", input }, f.ctx);

const stub = (id: GuardDef["id"], result: GuardResult | (() => GuardResult)): GuardDef => ({
  id,
  run: () => (typeof result === "function" ? result() : result),
});

test("1 a deny verdict blocks with its reason and writes one denied line", async () => {
  const f = fixture([stub("A12", { kind: "deny", id: "A12", reason: "no secrets" })]);
  await f.g.sessionStart({ reason: "startup" }, f.ctx);
  assert.deepEqual(await call(f, "read", { path: "x" }), { block: true, reason: "no secrets" });
  const ev = f.events();
  assert.equal(ev.length, 1);
  assert.equal(ev[0].outcome, "denied");
  assert.equal(ev[0].guard, "A12");
  assert.equal(ev[0].v, 1);
  assert.equal(ev[0].session, "sess-1");
  assert.equal(ev[0].tool, "read");
  assert.equal(ev[0].child, false);
});

test("2 a confirm verdict: yes allows and writes confirmed, no blocks and writes declined", async () => {
  const confirm: GuardResult = { kind: "confirm", id: "R44", title: "T", question: "Run it?", reason: "r" };
  const yes = fixture([stub("R44", confirm)], { confirm: true });
  await yes.g.sessionStart({}, yes.ctx);
  assert.equal(await call(yes, "bash", { command: "x" }), undefined);
  assert.equal(yes.events()[0].outcome, "confirmed");
  const no = fixture([stub("R44", confirm)], { confirm: false });
  await no.g.sessionStart({}, no.ctx);
  assert.deepEqual(await call(no, "bash", { command: "x" }), { block: true, reason: "R44 The user declined: Run it?" });
  assert.equal(no.events()[0].outcome, "declined");
});

test("2b onConfirmed on a confirm verdict runs only after a yes", async () => {
  for (const [opts, expected] of [
    [{ confirm: true }, 1],
    [{ confirm: false }, 0],
    [{ hasUI: false }, 0],
  ] as const) {
    let n = 0;
    const verdict: GuardResult = { kind: "confirm", id: "R44", title: "T", question: "Run it?", reason: "r", onConfirmed: () => void n++ };
    const f = fixture([stub("R44", verdict)], opts);
    await f.g.sessionStart({}, f.ctx);
    await call(f, "bash", { command: "x" });
    assert.equal(n, expected, JSON.stringify(opts));
  }
});

test("3 a confirm verdict without UI blocks with the exact no-UI reason", async () => {
  const f = fixture([stub("R44", { kind: "confirm", id: "R44", title: "T", question: "Run it?", reason: "r" })], {
    hasUI: false,
  });
  await f.g.sessionStart({}, f.ctx);
  assert.deepEqual(await call(f, "bash", { command: "x" }), { block: true, reason: NO_UI });
  assert.equal(f.events()[0].outcome, "blocked-no-ui");
});

test("4 guards.A12 off in the home file skips A12; the same key in the project file is ignored and named once", async () => {
  let ran = 0;
  const a12 = stub("A12", () => (ran++, { kind: "deny", id: "A12", reason: "no" }));
  const off = fixture([a12]);
  writeFileSync(join(off.home, "settings.json"), JSON.stringify({ guards: { A12: "off" } }));
  await off.g.sessionStart({}, off.ctx);
  assert.equal(await call(off, "read", { path: "x" }), undefined);
  assert.equal(ran, 0);
  assert.deepEqual(off.events(), []);

  ran = 0;
  const proj = fixture([a12]);
  mkdirSync(join(proj.project, ".qbit"));
  writeFileSync(join(proj.project, ".qbit", "settings.json"), JSON.stringify({ guards: { A12: "off" } }));
  await proj.g.sessionStart({}, proj.ctx);
  assert.equal(proj.notes.length, 1);
  assert.ok(
    proj.notes[0].includes(
      `.qbit/settings.json: "guards" is ignored here; guards are switched off only in ${join(proj.home, "settings.json")}.`,
    ),
  );
  assert.equal(((await call(proj, "read", { path: "x" })) as any).block, true);
  assert.equal(ran, 1);
  await call(proj, "read", { path: "x" });
  assert.equal(proj.notes.length, 1);
});

test("5 a settings file that does not parse leaves every guard on and names the file", async () => {
  const f = fixture([stub("A12", { kind: "deny", id: "A12", reason: "no" })]);
  const file = join(f.home, "settings.json");
  writeFileSync(file, "{ nope");
  await f.g.sessionStart({}, f.ctx);
  assert.equal(f.notes.length, 1);
  assert.ok(f.notes[0].includes(file));
  assert.equal(((await call(f, "read", { path: "x" })) as any).block, true);
});

test("6 write and edit on either settings path are denied by F0 with the exact reason", async () => {
  const f = fixture([]);
  await f.g.sessionStart({}, f.ctx);
  const homeFile = join(f.home, "settings.json");
  const projectFile = join(f.project, ".qbit", "settings.json");
  assert.deepEqual(await call(f, "write", { path: homeFile, content: "{}" }), { block: true, reason: F0_REASON });
  assert.deepEqual(await call(f, "mcp__custom-tools__edit", { path: ".qbit/settings.json" }), {
    block: true,
    reason: F0_REASON,
  });
  assert.equal(await call(f, "read", { path: projectFile }), undefined);
  assert.equal(await call(f, "write", { path: join(f.project, "other.json") }), undefined);
  const ev = f.events();
  assert.equal(ev.length, 2);
  assert.ok(ev.every((e) => e.guard === "F0" && e.outcome === "denied"));
});

test("7 an unwritable events folder leaves the verdict unchanged and prints one line once", async () => {
  const f = fixture([stub("A12", { kind: "deny", id: "A12", reason: "no" })]);
  writeFileSync(join(f.home, "events"), "a file, not a folder");
  await f.g.sessionStart({}, f.ctx);
  assert.deepEqual(await call(f, "read", { path: "x" }), { block: true, reason: "no" });
  await call(f, "read", { path: "x" });
  const lines = f.notes.filter((n) => n.startsWith("qbit events: not written ("));
  assert.equal(lines.length, 1);
});

test("8 a guard that throws blocks with the failure reason and writes error", async () => {
  const f = fixture([
    stub("A12", () => {
      throw new Error("boom");
    }),
  ]);
  await f.g.sessionStart({}, f.ctx);
  assert.deepEqual(await call(f, "read", { path: "x" }), {
    block: true,
    reason: "A12 qbit guard failed: boom. The call was not run.",
  });
  const ev = f.events();
  assert.equal(ev.length, 1);
  assert.equal(ev[0].outcome, "error");
  assert.equal(ev[0].guard, "A12");
  assert.deepEqual(f.notes, ["guards: A12 failed (boom)"]);
  await call(f, "read", { path: "x" });
  assert.equal(f.notes.length, 1);
});

test("9 tool names and paths normalise", () => {
  assert.equal(normaliseToolName("mcp__custom-tools__Read"), "read");
  assert.equal(normaliseToolName("BASH"), "bash");
  const hidden = "." + "ENV";
  const a = normalisePath(`C:\\x\\${hidden}`, "C:\\cwd", "C:\\u", "win32");
  const b = normalisePath(`c:/x/${hidden.toLowerCase()}`, "C:\\cwd", "C:\\u", "win32");
  assert.equal(a, `C:/x/${hidden}`);
  assert.ok(samePath(a, b, "win32"));
  assert.ok(!samePath(`/x/${hidden}`, `/x/${hidden.toLowerCase()}`, "linux"));
  assert.equal(normalisePath("sub/f.txt", "C:\\cwd", "C:\\u", "win32"), "C:/cwd/sub/f.txt");
  assert.equal(normalisePath("sub/f.txt", "/cwd", "/u", "linux"), "/cwd/sub/f.txt");
  assert.deepEqual(extractPaths({ path: "a", file_path: "/b", paths: ["c", 3] }, "/cwd", "/u", "linux"), [
    "/cwd/a",
    "/b",
    "/cwd/c",
  ]);
});

test("10 order: a call that A12 and A15 would both stop is stopped by A12 only", async () => {
  let a15 = 0;
  const f = fixture([
    stub("A12", { kind: "deny", id: "A12", reason: "credential" }),
    stub("A15", () => (a15++, { kind: "deny", id: "A15", reason: "interface" })),
  ]);
  await f.g.sessionStart({}, f.ctx);
  assert.deepEqual(await call(f, "read", { path: "x" }), { block: true, reason: "credential" });
  assert.equal(a15, 0);
  assert.deepEqual(f.events().map((e) => e.guard), ["A12"]);
});

test("11 a settings file changed during the session is reread on the next call", async () => {
  const f = fixture([stub("A12", { kind: "deny", id: "A12", reason: "no" })]);
  const file = join(f.home, "settings.json");
  await f.g.sessionStart({}, f.ctx);
  assert.equal(((await call(f, "read", { path: "x" })) as any).block, true);
  writeFileSync(file, JSON.stringify({ guards: { A12: "off" } }));
  const later = new Date(Date.now() + 60_000);
  utimesSync(file, later, later);
  assert.equal(await call(f, "read", { path: "x" }), undefined);
});

test("12 ~ expands to home; session_start gives vcs git with the top level, or none with cwd", async () => {
  assert.equal(normalisePath("~/x", "/cwd", "/home/u", "linux"), "/home/u/x");
  assert.equal(normalisePath("~/x", "C:\\cwd", "C:\\Users\\u", "win32"), "C:/Users/u/x");

  const seen: any[] = [];
  const probe = (): GuardDef => ({ id: "A12", run: (g) => (seen.push(g), { kind: "allow" }) });
  // An absolute path of the running system: "D:/..." is a relative path on POSIX.
  const top = process.platform === "win32" ? "D:/some/top" : "/some/top";
  const inGit = fixture([probe()], { git: () => top });
  await inGit.g.sessionStart({}, inGit.ctx);
  await call(inGit, "read", { path: "x" });
  assert.equal(seen[0].vcs, "git");
  assert.equal(seen[0].projectRoot, top);

  const noGit = fixture([probe()]);
  await noGit.g.sessionStart({}, noGit.ctx);
  await call(noGit, "read", { path: "x" });
  assert.equal(seen[1].vcs, "none");
  assert.equal(seen[1].projectRoot, normalisePath(noGit.project, noGit.project, noGit.base));
  assert.equal(seen[1].cwd, seen[1].projectRoot);
});

test("13 session_start prints nothing when all is normal and one line naming R44 when it is off", async () => {
  const ok = fixture([]);
  writeFileSync(join(ok.home, "settings.json"), JSON.stringify({ guards: { R44: "on" } }));
  await ok.g.sessionStart({}, ok.ctx);
  assert.deepEqual(ok.notes, []);
  const off = fixture([]);
  writeFileSync(join(off.home, "settings.json"), JSON.stringify({ guards: { R44: "off" } }));
  await off.g.sessionStart({}, off.ctx);
  assert.equal(off.notes.length, 1);
  assert.match(off.notes[0], /R44/);
});

test("extra: a child skips A14; a notice is appended to the result once", async () => {
  assert.ok(GUARDS.every((g) => typeof g.id === "string"));
  const seen: string[] = [];
  const f = fixture([
    stub("A14", () => (seen.push("A14"), { kind: "deny", id: "A14", reason: "decl" })),
    stub("A12", { kind: "notice", id: "A12", text: "heads up" }),
  ], { env: { QBIT_AI_CHILD: "1" } });
  await f.g.sessionStart({}, f.ctx);
  assert.equal(await call(f, "read", { path: "x" }), undefined);
  assert.deepEqual(seen, []);
  assert.equal(f.events()[0].outcome, "notice");
  const patched: any = await f.g.toolResult({ toolCallId: "c1", content: [{ type: "text", text: "out" }] }, f.ctx);
  assert.deepEqual(patched.content.at(-1), { type: "text", text: "heads up" });
  assert.equal(await f.g.toolResult({ toolCallId: "c1", content: [] }, f.ctx), undefined);
});
