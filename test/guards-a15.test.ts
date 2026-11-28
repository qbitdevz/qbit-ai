import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { a15 } from "../extensions/guards/a15.ts";

function fixture(env: Record<string, string> = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-a15-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s" },
  };
  const g = createGuards({
    guards: [a15],
    env: { QBIT_HOME: home, ...env },
    userHome: base,
    now: () => new Date("2026-11-27T19:40:12.345Z"),
    git: () => undefined,
  });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const run = async (tool: string, path: string) => {
    await g.sessionStart({}, ctx);
    return g.toolCall({ toolName: tool, toolCallId: "c", input: { path } }, ctx);
  };
  const writeProject = (rel: string, text: string) => {
    mkdirSync(join(project, rel, ".."), { recursive: true });
    writeFileSync(join(project, rel), text);
  };
  return { base, home, project, g, ctx, events, run, writeProject };
}

const reason = (p: string) =>
  `A15 Blocked: ${p} is interface code and this project has no design/system.md. Write the design system first with the interface-design skill, or ask the user whether the project has none; if so, they state it in design/system.md as "Design system: none. Decided by the owner on <date>."`;

test("1 no design/system.md denies write src/App.tsx with the exact text", async () => {
  const f = fixture();
  assert.deepEqual(await f.run("write", "src/App.tsx"), { block: true, reason: reason("src/App.tsx") });
});

test("2 with the file present the call is allowed", async () => {
  const f = fixture();
  f.writeProject("design/system.md", "# System\n");
  assert.equal(await f.run("write", "src/App.tsx"), undefined);
});

test("3 the none line allows; an empty file denies", async () => {
  const f = fixture();
  f.writeProject("design/system.md", "Design system: none. Decided by the owner on 2026-11-27.\n");
  assert.equal(await f.run("write", "src/App.tsx"), undefined);
  f.writeProject("design/system.md", "");
  assert.equal((await f.run("write", "src/App.tsx"))?.block, true);
});

test("4 design/, test files and tests/ are allowed", async () => {
  const f = fixture();
  assert.equal(await f.run("write", "design/home/01-a.html"), undefined);
  assert.equal(await f.run("edit", "src/App.test.tsx"), undefined);
  assert.equal(await f.run("write", "tests/x.css"), undefined);
});

test("5 non-interface extensions are allowed", async () => {
  const f = fixture();
  assert.equal(await f.run("write", "src/server.ts"), undefined);
  assert.equal(await f.run("write", "README.md"), undefined);
});

test("6 interface.extensions and interface.exclude from project settings", async () => {
  const f = fixture();
  f.writeProject(".qbit/settings.json", JSON.stringify({ interface: { extensions: [".tsx"], exclude: ["emails/**"] } }));
  assert.equal(await f.run("write", "a.css"), undefined);
  assert.equal(await f.run("write", "emails/welcome.html"), undefined);
  assert.equal((await f.run("write", "b.tsx"))?.block, true);
  const g = fixture();
  g.writeProject(".qbit/settings.json", JSON.stringify({ interface: { exclude: ["emails/**"] } }));
  assert.equal(await g.run("write", "emails/welcome.html"), undefined);
  assert.equal((await g.run("write", "other/welcome.html"))?.block, true);
});

test("7 a worker is denied the same way", async () => {
  const f = fixture({ QBIT_AI_CHILD: "1" });
  assert.deepEqual(await f.run("write", "src/App.tsx"), { block: true, reason: reason("src/App.tsx") });
});

test("8 the event has guard A15 and outcome denied", async () => {
  const f = fixture();
  await f.run("write", "src/App.tsx");
  const ev = f.events();
  assert.equal(ev.length, 1);
  assert.equal(ev[0].guard, "A15");
  assert.equal(ev[0].outcome, "denied");
  assert.equal(ev[0].detail, "no design/system.md; .tsx");
});

test("9 guards.A15 off in the home file allows and writes no event", async () => {
  const f = fixture();
  writeFileSync(join(f.home, "settings.json"), JSON.stringify({ guards: { A15: "off" } }));
  assert.equal(await f.run("write", "src/App.tsx"), undefined);
  assert.equal(f.events().length, 0);
});

test("registry runs the guards in foundation order", async () => {
  const { GUARDS } = await import("../extensions/guards/registry.ts");
  assert.deepEqual(GUARDS.map((g) => g.id), ["A12", "R44-hard", "R44", "A15", "A14", "R21", "A04", "R09", "R15", "A08"]);
});
