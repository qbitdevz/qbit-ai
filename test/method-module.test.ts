// Phase 4 unit 3: BCDD as an optional module (docs/build/phase4/03-method-module.md, tests 1 to 7).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { loadRecordSet } from "../extensions/core/records.ts";
import { REFERENCE_RULES_DIR, contextFor, renderCore, renderCoreParts } from "../extensions/core/render.ts";
import { resolveBcdd, bcddDetail } from "../extensions/core/modules.ts";
import { createGuards } from "../extensions/guards/runner.ts";
import { A04 } from "../extensions/guards/a04.ts";
import * as a12 from "../extensions/guards/a12.ts";
import { loadSettings } from "../extensions/guards/settings.ts";
import qbitCore from "../extensions/qbit-core.ts";

const root = resolve(import.meta.dirname, "..");
const set = loadRecordSet(join(root, "rules"));
const bytes = (s: string) => Buffer.byteLength(s, "utf8");
const lf = (s: string) => s.replace(/\r\n/g, "\n");
const tmp = (p: string) => mkdtempSync(join(tmpdir(), p));
const ON = new Set(["bcdd"]);
const CONTRACT_WORDS = /\bRN\b|\bREQ\b|contract|bcdd/i;

// ---- 1. resolution

function project(files: Record<string, string> = {}, folders: string[] = []) {
  const dir = tmp("qbit-mod-");
  for (const f of folders) mkdirSync(join(dir, f), { recursive: true });
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(join(dir, rel, ".."), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  return dir;
}

test("M1 the module resolves in order: home setting, contract.path, then the bcdd/ folder (eight rows)", () => {
  const withFile = project({ "bcdd/contrato.md": "x" });
  const empty = project({}, ["bcdd"]);
  const none = project();
  const fileNotFolder = project({ bcdd: "not a folder" });
  assert.deepEqual(resolveBcdd({ homeSetting: "on", projectRoot: none }), { on: true, source: "setting" });
  assert.deepEqual(resolveBcdd({ homeSetting: "off", projectRoot: withFile }), { on: false, source: "setting" });
  assert.deepEqual(resolveBcdd({ homeSetting: "off", contractPath: "docs/c.md", projectRoot: none }), { on: false, source: "setting" });
  assert.deepEqual(resolveBcdd({ contractPath: "docs/c.md", projectRoot: none }), { on: true, source: "contract.path" });
  assert.deepEqual(resolveBcdd({ projectRoot: withFile }), { on: true, source: "folder" });
  assert.deepEqual(resolveBcdd({ projectRoot: empty }), { on: false, source: "none" });
  assert.deepEqual(resolveBcdd({ projectRoot: none }), { on: false, source: "none" });
  assert.deepEqual(resolveBcdd({ projectRoot: fileNotFolder }), { on: false, source: "none" });
});

test("M1 the notice detail names the cause", () => {
  assert.equal(bcddDetail({ on: true, source: "setting" }), "bcdd on (setting)");
  assert.equal(bcddDetail({ on: true, source: "contract.path" }), "bcdd on (setting)");
  assert.equal(bcddDetail({ on: true, source: "folder" }), "bcdd on (folder bcdd/)");
  assert.equal(bcddDetail({ on: false, source: "none" }), "bcdd off");
});

test("M1 the home settings read modules.bcdd (on or off only) and integrations.vault; a project file cannot set them", () => {
  const d = tmp("qbit-set-");
  const home = join(d, "home.json");
  const proj = join(d, "proj.json");
  writeFileSync(home, JSON.stringify({ modules: { bcdd: "on" }, integrations: { vault: "acme-vault" } }));
  const s = loadSettings(home, join(d, "none.json")).settings as any;
  assert.equal(s.modules.bcdd, "on");
  assert.equal(s.integrations.vault, "acme-vault");
  writeFileSync(home, JSON.stringify({ modules: { bcdd: "auto" }, integrations: { vault: "has space; rm" } }));
  const t = loadSettings(home, "").settings as any;
  assert.equal(t.modules.bcdd, undefined);
  assert.equal(t.integrations.vault, undefined);
  writeFileSync(proj, JSON.stringify({ modules: { bcdd: "on" }, integrations: { vault: "x" } }));
  const u = loadSettings(join(d, "none.json"), proj).settings as any;
  assert.equal(u.modules.bcdd, undefined);
  assert.equal(u.integrations.vault, undefined);
});

// ---- 2. the rendered core

const combosOf = (modules: Set<string>) =>
  (["organic", "full-delegation"] as const).flatMap((mode) =>
    [true, false].map((delegation) => contextFor({ modules, mode, ...(delegation ? {} : { tools: new Set(["qbit_declare", "qbit_ask", "qbit_remember", "qbit_recall"]) }) })),
  );

test("M2 with the module off the core holds none of RN, REQ, contract, bcdd, and stays within 5,400 bytes", () => {
  for (const ctx of combosOf(new Set())) {
    assert.doesNotMatch(renderCore(set, ctx), CONTRACT_WORDS, ctx.mode);
    assert.ok(bytes(renderCoreParts(set, ctx).core) <= 5400, `${ctx.mode}: ${bytes(renderCoreParts(set, ctx).core)}`);
  }
});

test("M2 with the module on the contract wording is back, within 6,000 bytes even with a 120-character rules path", () => {
  for (const ctx of combosOf(ON)) {
    const text = renderCore(set, ctx);
    assert.match(text, /\bRN\b/);
    assert.match(text, /contract/);
    assert.ok(bytes(renderCoreParts(set, ctx).core) <= 6000);
  }
  const long = renderCoreParts(set, contextFor({ modules: ON, rulesDir: "/" + "d".repeat(119) })).core;
  assert.ok(bytes(long) <= 6000, `${bytes(long)}`);
  const full = renderCore(set, contextFor({ modules: ON, mode: "full-delegation" }));
  assert.match(full, /odd\/ and bcdd\//);
});

test("M2 the module-on render equals the committed golden files, which differ from the render before this unit only in the A01 lines", () => {
  for (const [file, mode] of [["default.md", "organic"], ["full-delegation.md", "full-delegation"]] as const) {
    const golden = lf(readFileSync(join(root, "test", "golden", "bcdd-on", file), "utf8"));
    assert.equal(renderCore(set, contextFor({ modules: ON, mode, rulesDir: REFERENCE_RULES_DIR })), golden, file);
  }
});

test("M2 the module's records render only with the module on, in the core and in the table", () => {
  const off = renderCore(set, contextFor({}));
  const on = renderCore(set, contextFor({ modules: ON }));
  assert.doesNotMatch(off, /bcdd skill|contract first|verdict per RN/);
  assert.match(on, /\| Scope or requirement changed \|/);
  assert.match(on, /verdict per RN at stake/);
  assert.match(on, /contract first/);
  assert.equal(existsSync(join(root, "rules", "contract.md")), true);
  assert.match(readFileSync(join(root, "rules", "contract.md"), "utf8"), /Listo cuando/);
  assert.ok(bytes(readFileSync(join(root, "rules", "contract.md"), "utf8")) <= 2000);
});

test("M2 every module variant of a record is within the record's own max", () => {
  for (const r of set.records) {
    if (r.max === undefined) continue;
    for (const [name, text] of r.sections) if (name.startsWith("module:")) assert.ok(bytes(text) <= r.max, `${r.id} ${name} is ${bytes(text)}, max ${r.max}`);
  }
});

// ---- 3 and 4. guards and the declaration

function fixture(opts: { home?: object; env?: Record<string, string>; guards?: any[] } = {}) {
  const base = tmp("qbit-m3-");
  const home = join(base, "home");
  const proj = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(proj, { recursive: true });
  if (opts.home) writeFileSync(join(home, "settings.json"), JSON.stringify(opts.home));
  const ctx = {
    cwd: proj,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
  };
  const g = createGuards({ ...(opts.guards ? { guards: opts.guards } : {}), env: { QBIT_HOME: home, ...opts.env }, userHome: base, now: () => new Date("2026-11-27T19:40:12.345Z"), git: () => undefined });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  };
  const put = (rel: string, text: string) => {
    mkdirSync(join(proj, rel, ".."), { recursive: true });
    writeFileSync(join(proj, rel), text);
  };
  let n = 0;
  const call = async (toolName: string, input: Record<string, unknown>) => {
    const toolCallId = `c${n++}`;
    const verdict = await g.toolCall({ toolName, toolCallId, input }, ctx);
    const res = await g.toolResult({ toolCallId, toolName, input, content: [], isError: false }, ctx);
    return { verdict, notice: res ? (res.content as { text: string }[]).map((c) => c.text).join("\n") : "" };
  };
  return { proj, g, ctx, events, put, call };
}

const CONTRACT = [
  "---", "bcdd: 1", "version: 1", "estado: vigente", "---", "# Contrato", "## 3. Reglas del negocio", "",
  "| ID | Regla | Estado | Fuente |", "|---|---|---|---|", "| RN-01 | r | Acordada | x |", "",
  "## 4. Requisitos", "",
  "| ID | Requisito | Estado | Cambio | Listo cuando | Reglas | Fuente |", "|---|---|---|---|---|---|---|",
  "| REQ-05 | b | Descartado | Eliminado | - | - | x |", "", "## 5. Cambios", "",
].join("\n");
const TASK = (f: { proj: string }, header: string) => ({ path: join(f.proj, "odd", "tasks", "x.md"), content: `# f\n${header}\n## Tasks\nT1 S1 active x\n## Log\nL1 asked\n` });

test("M3 A04 blocks a discarded REQ with the module on (folder), and does nothing with the module off", async () => {
  const on = fixture({ guards: [A04] });
  on.put("bcdd/contrato.md", CONTRACT);
  assert.equal((await on.call("write", TASK(on, "Requirement: REQ-05"))).verdict?.block, true);
  const off = fixture({ guards: [A04], home: { modules: { bcdd: "off" } } });
  off.put("bcdd/contrato.md", CONTRACT);
  assert.equal((await off.call("write", TASK(off, "Requirement: REQ-05"))).verdict, undefined);
  const none = fixture({ guards: [A04] });
  none.put("docs/other.md", "x");
  assert.equal((await none.call("write", TASK(none, "Requirement: REQ-05"))).verdict, undefined);
});

test("M3 A03: a task file with no Requirement line raises a notice with the module on and none with it off", async () => {
  const on = fixture({ home: { modules: { bcdd: "on" } } });
  const t = TASK(on, "Level: Tracked");
  mkdirSync(join(on.proj, "odd", "tasks"), { recursive: true });
  writeFileSync(t.path, t.content);
  assert.match((await on.call("write", { path: t.path, content: t.content })).notice, /names no Requirement or Exempt line/);
  const off = fixture();
  const u = TASK(off, "Level: Tracked");
  mkdirSync(join(off.proj, "odd", "tasks"), { recursive: true });
  writeFileSync(u.path, u.content);
  const r = await off.call("write", { path: u.path, content: u.content });
  assert.equal(r.notice, "");
  assert.deepEqual(off.events().filter((e: any) => e.guard === "A03"), []);
});

test("M3 session start records one MOD notice with the cause, and a worker records none", async () => {
  const a = fixture();
  a.put("bcdd/contrato.md", CONTRACT);
  await a.g.sessionStart({}, a.ctx);
  assert.deepEqual(a.events().filter((e: any) => e.guard === "MOD").map((e: any) => [e.outcome, e.detail]), [["notice", "bcdd on (folder bcdd/)"]]);
  const b = fixture({ home: { modules: { bcdd: "on" } } });
  await b.g.sessionStart({}, b.ctx);
  assert.equal(b.events().find((e: any) => e.guard === "MOD").detail, "bcdd on (setting)");
  const c = fixture();
  await c.g.sessionStart({}, c.ctx);
  assert.equal(c.events().find((e: any) => e.guard === "MOD").detail, "bcdd off");
  const d = fixture({ env: { QBIT_AI_CHILD: "1" } });
  await d.g.sessionStart({}, d.ctx);
  assert.deepEqual(d.events().filter((e: any) => e.guard === "MOD"), []);
});

test("M3 the module is fixed for the session: a bcdd/ folder made later changes nothing until the next one", async () => {
  const f = fixture({ guards: [A04] });
  await f.g.sessionStart({}, f.ctx);
  f.put("bcdd/contrato.md", CONTRACT);
  assert.equal((await f.call("write", TASK(f, "Requirement: REQ-05"))).verdict, undefined);
});

const DECLARE = { understood: "u", assumed: "nothing", level: "Routine", rulesAtStake: ["RN-02"], interface: "none", reason: "" };
const textOf = (r: any) => r.content.map((c: any) => c.text).join("\n");

test("M4 qbit_declare with rulesAtStake and the module off: accepted, ignored, one line, no refusal of Routine", async () => {
  const f = fixture();
  await f.g.sessionStart({}, f.ctx);
  const r: any = await f.g.declare({ ...DECLARE }, f.ctx);
  assert.equal(r.isError, undefined);
  assert.equal(r.details.refused, undefined);
  assert.deepEqual(r.details.declaration.rulesAtStake, []);
  assert.equal(textOf(r).split("No contract in this project: rules at stake ignored.").length - 1, 1);
  const again: any = await f.g.declare({ ...DECLARE }, f.ctx);
  assert.equal(again.isError, undefined);
  assert.doesNotMatch(textOf(again), /No contract in this project/);
  const nothing: any = await fixture().g.declare({ ...DECLARE, rulesAtStake: [] }, f.ctx);
  assert.doesNotMatch(textOf(nothing), /No contract in this project/);
});

test("M4 with the module on the same declaration keeps its refusal; a malformed list is still refused with the module off", async () => {
  const f = fixture({ home: { modules: { bcdd: "on" } } });
  const r: any = await f.g.declare({ ...DECLARE }, f.ctx);
  assert.equal(r.isError, true);
  assert.match(textOf(r), /business rules are at stake \(RN-02\)/);
  const g = fixture();
  const bad: any = await g.g.declare({ ...DECLARE, rulesAtStake: "RN-02" }, g.ctx);
  assert.equal(bad.isError, true);
});

// ---- 5. the credential message

async function a12Message(home: object | undefined, path = ".env") {
  const f = fixture({ guards: [a12.A12], home });
  return (await f.call("read", { path })).verdict as { reason: string };
}

test("M5 the A12 message is generic by default and names an integration only when the home settings give one", async () => {
  const base = 'A12 Blocked: this path matches ".env*", a credential file. The agent never reads or writes credential files. Ask the user to supply what you need.';
  assert.equal((await a12Message(undefined)).reason, base);
  assert.equal((await a12Message({ integrations: { vault: "acme-vault" } })).reason, `${base} Use acme-vault to use the credential without seeing it.`);
  assert.equal((await a12Message({ integrations: { vault: "bad name; x" } })).reason, base);
  assert.equal((await a12Message({ vault: "qbit-vault" })).reason, base, "the old key means nothing now");
});

test("M5 the PATH probe and the named vault are gone from a12", () => {
  assert.equal("vaultOnPath" in a12, false);
  assert.equal("VAULT_MESSAGE" in a12, false);
  assert.equal("NO_VAULT_MESSAGE" in a12, false);
  assert.doesNotMatch(readFileSync(join(root, "extensions", "guards", "a12.ts"), "utf8"), /qbit-vault|vaultOnPath|delimiter|process\.env\.PATH/);
});

/** Text files under the folders the model or the extensions read. `bin/` is outside (it moves to qbit-shell in Phase 0b). */
function textFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? textFiles(p) : /\.(ts|mjs|md|json)$/.test(n) ? [p] : [];
  });
}

test("M5 no file under extensions/, rules/, skills/ or modules/ names qbit-vault, qbit-jay or qbit-shell", () => {
  // extensions/memory/types.ts names qbit-jay in a comment; the file is outside unit 3's edit surfaces. Remove this exemption when it is edited.
  const exempt = new Set(["extensions/memory/types.ts"]);
  const hits: string[] = [];
  for (const d of ["extensions", "rules", "skills", "modules"])
    for (const f of textFiles(join(root, d))) {
      const rel = f.slice(root.length + 1).replace(/\\/g, "/");
      if (!exempt.has(rel) && /qbit-vault|qbit-jay|qbit-shell/i.test(readFileSync(f, "utf8"))) hits.push(rel);
    }
  assert.deepEqual(hits, []);
});

// ---- 6. the skill path

function loadCore(env: Record<string, string>) {
  const handlers = new Map<string, (e: any, c: any) => any>();
  const previous = { ...process.env };
  Object.assign(process.env, env);
  try {
    qbitCore({ on: (n: string, h: any) => handlers.set(n, h) } as any);
  } finally {
    process.env = previous;
  }
  return handlers;
}

test("M6 resources_discover returns the bcdd skill path only with the module on", async () => {
  const withFolder = project({ "bcdd/contrato.md": "x" });
  const without = project();
  const home = tmp("qbit-h-");
  const on = loadCore({ QBIT_HOME: home }).get("resources_discover")!;
  assert.ok(on, "qbit-core registers resources_discover");
  const r = await on({ cwd: withFolder, reason: "startup" }, { cwd: withFolder });
  assert.equal(r.skillPaths.length, 1);
  assert.equal(r.skillPaths[0].replace(/\\/g, "/").endsWith("/skills/bcdd"), true);
  assert.ok(existsSync(join(r.skillPaths[0], "SKILL.md")));
  const off = loadCore({ QBIT_HOME: home }).get("resources_discover")!;
  const none = await off({ cwd: without, reason: "startup" }, { cwd: without });
  assert.deepEqual(none?.skillPaths ?? [], []);
  const forced = tmp("qbit-h-");
  writeFileSync(join(forced, "settings.json"), JSON.stringify({ modules: { bcdd: "on" } }));
  const viaSetting = await loadCore({ QBIT_HOME: forced }).get("resources_discover")!({ cwd: without, reason: "startup" }, { cwd: without });
  assert.equal(viaSetting.skillPaths.length, 1);
});

test("M6 the core injection follows the module: contract wording only when it is on", async () => {
  const withFolder = project({ "bcdd/contrato.md": "x" });
  const without = project();
  const home = tmp("qbit-h-");
  const inject = async (cwd: string) => {
    const e: { systemPromptOptions: { appendSystemPrompt?: string } } = { systemPromptOptions: {} };
    await loadCore({ QBIT_HOME: home }).get("before_agent_start")!(e, { cwd, hasUI: false });
    return e.systemPromptOptions.appendSystemPrompt ?? "";
  };
  assert.match(await inject(withFolder), /\bRN\b/);
  assert.doesNotMatch(await inject(without), CONTRACT_WORDS);
});

test("M6 two sessions in one process: a bcdd/ folder made between them is seen by the next session, in the core and in the skill path", async () => {
  const dir = project();
  const home = tmp("qbit-h-");
  const h = loadCore({ QBIT_HOME: home });
  const inject = async () => {
    const e: { systemPromptOptions: { appendSystemPrompt?: string } } = { systemPromptOptions: {} };
    await h.get("before_agent_start")!(e, { cwd: dir, hasUI: false });
    return e.systemPromptOptions.appendSystemPrompt ?? "";
  };
  const start = async () => {
    await h.get("session_start")?.({ reason: "new" }, { cwd: dir });
    return (await h.get("resources_discover")!({ cwd: dir, reason: "startup" }, { cwd: dir }))?.skillPaths ?? [];
  };
  assert.deepEqual(await start(), []);
  assert.doesNotMatch(await inject(), CONTRACT_WORDS);
  mkdirSync(join(dir, "bcdd"), { recursive: true });
  writeFileSync(join(dir, "bcdd", "contrato.md"), "x");
  assert.equal((await inject()).match(/\bRN\b/), null, "inside a session nothing changes (A11)");
  assert.equal((await start()).length, 1);
  assert.match(await inject(), /\bRN\b/);
});

test("M6 a clean install lists one skill: package.json names interface-design, not the whole skills folder", () => {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.deepEqual(pkg.pi.skills, ["./skills/interface-design"]);
  for (const p of pkg.pi.skills) assert.ok(existsSync(join(root, p, "SKILL.md")));
  assert.ok(pkg.files.includes("skills"));
});
