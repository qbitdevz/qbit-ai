import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGuards } from "../extensions/guards/runner.ts";
import { A04 } from "../extensions/guards/a04.ts";

function contract(opts: { version?: number; estado?: string; reqs?: string; rules?: string; noReqTable?: boolean } = {}) {
  const rules = opts.rules ?? "| RN-01 | r | Acordada | x |\n| RN-02 | r | Descartada | x |";
  const reqs = opts.reqs ?? "| REQ-01 | a | Acordado | Nuevo | ok | RN-01 | x |\n| REQ-05 | b | Descartado | Eliminado | - | - | x |";
  return [
    "---",
    "bcdd: 1",
    `version: ${opts.version ?? 1}`,
    `estado: ${opts.estado ?? "vigente"}`,
    "---",
    "# Contrato",
    "## 3. Reglas del negocio",
    "",
    "| ID | Regla | Estado | Fuente |",
    "|---|---|---|---|",
    rules,
    "",
    "## 4. Requisitos",
    "",
    ...(opts.noReqTable
      ? ["Nada todavía."]
      : ["| ID | Requisito | Estado | Cambio | Listo cuando | Reglas | Fuente |", "|---|---|---|---|---|---|---|", reqs]),
    "",
    "## 5. Cambios",
    "",
  ].join("\n");
}

function fixture(env: Record<string, string> = {}) {
  const base = mkdtempSync(join(tmpdir(), "qbit-a04-"));
  const home = join(base, "home");
  const project = join(base, "project");
  mkdirSync(home, { recursive: true });
  mkdirSync(project, { recursive: true });
  const ctx = {
    cwd: project,
    hasUI: true,
    ui: { notify: () => {}, confirm: async () => true },
    sessionManager: { getSessionId: () => "s", getBranch: () => [] },
  };
  const g = createGuards({
    guards: [A04],
    env: { QBIT_HOME: home, ...env },
    userHome: base,
    now: () => new Date("2026-11-27T19:40:12.345Z"),
    git: () => undefined,
  });
  const events = () => {
    const f = join(home, "events", "2026-11.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e: any) => e.guard !== "MOD") : [];
  };
  const put = (rel: string, text: string) => {
    mkdirSync(join(project, rel, ".."), { recursive: true });
    writeFileSync(join(project, rel), text);
  };
  let n = 0;
  let started = false;
  const start = async () => {
    if (!started) {
      started = true;
      await g.sessionStart({}, ctx);
    }
  };
  /** Runs a call and returns the verdict and the notice text appended to its result. */
  const call = async (toolName: string, input: Record<string, unknown>) => {
    await start();
    const toolCallId = `c${n++}`;
    const verdict = await g.toolCall({ toolName, toolCallId, input }, ctx);
    const res = await g.toolResult({ toolCallId, toolName, input, content: [], isError: false }, ctx);
    const notice = res ? (res.content as { text: string }[]).map((c) => c.text).join("\n") : "";
    return { verdict, notice };
  };
  const create = (file: string, header: string) =>
    call("write", { path: join(project, file), content: `# f\n${header}\n## Tasks\nT1 S1 active x\n## Log\nL1 asked\n` });
  const declare = async (taskFile: string) => {
    await start();
    return g.declare(
      { understood: "u", assumed: "a", level: "Tracked", rulesAtStake: [], interface: "none", reason: "r", taskFile },
      ctx,
    );
  };
  return { project, home, g, ctx, events, put, call, create, declare };
}

const blockedText = (file: string, id: string, what: string) =>
  `A04 Blocked: ${file} cites ${id}, which ${what}. Update the contract first with the bcdd skill, or mark the task Exempt if it is a bug fix, refactor or internal technical work.`;

test("1. no contract: citing REQ-99 is allowed with no message", async () => {
  const f = fixture();
  const r = await f.create("odd/tasks/x.md", "Requirement: REQ-99");
  assert.equal(r.verdict, undefined);
  assert.equal(r.notice, "");
  assert.deepEqual(f.events(), []);
});

test("2. agreed passes; discarded, absent and discarded rule are blocked with the exact texts", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract());
  assert.equal((await f.create("odd/tasks/a.md", "Requirement: REQ-01, RN-01")).verdict, undefined);
  const r5 = await f.create("odd/tasks/b.md", "Requirement: REQ-05");
  assert.deepEqual(r5.verdict, { block: true, reason: blockedText("odd/tasks/b.md", "REQ-05", 'is "Descartado"') });
  const r7 = await f.create("odd/tasks/c.md", "Requirement: REQ-07");
  assert.deepEqual(r7.verdict, { block: true, reason: blockedText("odd/tasks/c.md", "REQ-07", "is not in the contract") });
  const rn = await f.create("odd/tasks/d.md", "Requirement: REQ-01, RN-02");
  assert.deepEqual(rn.verdict, { block: true, reason: blockedText("odd/tasks/d.md", "RN-02", 'is "Descartada"') });
});

test("2b. delivered and in force pass, to confirm requirement blocks, English words work", async () => {
  const f = fixture();
  f.put(
    "bcdd/contrato.md",
    contract({ reqs: "| REQ-01 | a | Entregado | x | x | - | x |\n| REQ-02 | a | To confirm | x | x | - | x |\n| REQ-03 | a | Agreed | x | x | - | x |", rules: "| RN-01 | r | A confirmar | x |" }),
  );
  assert.equal((await f.create("odd/tasks/a.md", "Requirement: REQ-01, REQ-03, RN-01")).verdict?.block, undefined);
  assert.equal((await f.create("odd/tasks/b.md", "Requirement: REQ-02")).verdict?.block, true);
});

test("3. Exempt is allowed whatever the contract holds", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ noReqTable: true }));
  const r = await f.create("odd/tasks/x.md", "Exempt: refactor - tidy");
  assert.equal(r.verdict, undefined);
  const f2 = fixture();
  f2.put("bcdd/contrato.md", contract());
  assert.equal((await f2.create("odd/tasks/x.md", "Exempt: refactor - tidy\nRequirement: REQ-05")).verdict, undefined);
});

test("4. estado borrador gives the notice and allows", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ estado: "borrador" }));
  const r = await f.create("odd/tasks/x.md", "Requirement: REQ-01");
  assert.equal(r.verdict, undefined);
  assert.match(r.notice, /Notice: the contract is a draft; ask the owner for one line approving this before building\./);
  assert.ok(f.events().some((e) => e.guard === "A04" && e.outcome === "notice" && e.detail === "contract borrador"));
});

test("5. a contract with no section 4 table gives the unreadable notice once and allows everything", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ noReqTable: true }));
  const r = await f.create("odd/tasks/x.md", "Requirement: REQ-99");
  assert.equal(r.verdict, undefined);
  assert.match(r.notice, /^Notice: .*contrato\.md could not be read \(.+\); the contract check is off for this session\.$/);
  const again = await f.create("odd/tasks/y.md", "Requirement: REQ-99");
  assert.equal(again.verdict, undefined);
  assert.equal(again.notice, "");
  assert.deepEqual(f.events().filter((e) => e.guard === "A04").map((e) => e.outcome), ["error"]);
});

const TASK = (header: string, log: string, tasks = "T1 S1 active x") =>
  `# f\nRequirement: REQ-01\nLevel: Tracked - x   Rules at stake: none\nInterface: none\n${header}\n## Tasks\n${tasks}\n## Log\n${log}\n`;
const abs = (f: { project: string }, rel: string) => join(f.project, rel);

test("6. a client change must cite a higher contract version", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ version: 3 }));
  const old = TASK("Contract: v2", "L1 asked\nL2 2026-11-20 client change, contract v2, touches S1: x");
  f.put("odd/tasks/x.md", old);
  const bad = await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: old + "L5 2026-11-27 client change, contract v2, touches S1: y\n" });
  assert.equal(bad.verdict?.block, true);
  assert.equal(
    bad.verdict?.reason,
    'A04 Blocked: a client change cites the contract version it comes from, higher than v2. Update the contract first with the bcdd skill (D12.4).',
  );
  const ok = await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: old + "L5 2026-11-27 client change, contract v3, touches S1: y\n" });
  assert.equal(ok.verdict, undefined);
  // edit form: the new text is the file with the edit applied in memory
  const badEdit = await f.call("edit", {
    path: abs(f, "odd/tasks/x.md"),
    edits: [{ oldText: "L1 asked", newText: "L1 asked\nL3 2026-11-27 " + "client" + " change, no version" }],
  });
  assert.equal(badEdit.verdict?.block, true);
  // a plain log line is not a reopen
  const plain = await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: old + "L5 2026-11-27 start T1\n" });
  assert.equal(plain.verdict, undefined);
});

test("6b. turning a closed task open is a reopen", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ version: 3 }));
  const closed = TASK("Contract: v2", "L1 asked", "T1 S1 done x");
  f.put("odd/tasks/x.md", closed);
  const reopened = closed.replace("T1 S1 done x", "T1 S1 active x");
  assert.equal((await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: reopened })).verdict?.block, true);
  const withLine = reopened.replace("L1 asked", "L1 asked\nL2 2026-11-27 client change, contract v3, x");
  assert.equal((await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: withLine })).verdict, undefined);
  // reopen re-reads the cited REQ
  const bad = withLine.replace("REQ-01", "REQ-05");
  assert.equal((await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: bad })).verdict?.block, true);
});

test("7. a moved contract blocks writes outside odd/ and bcdd/ and writer launches", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ version: 3 }));
  f.put("odd/tasks/x.md", TASK("Contract: v2", "L1 asked"));
  await f.declare("odd/tasks/x.md");
  const src = await f.call("write", { path: abs(f, "src/a.ts"), content: "x" });
  assert.equal(
    src.verdict?.reason,
    'A04 Blocked: the contract is now v3 and odd/tasks/x.md was checked against v2. Re-read the requirements it cites, then set "Contract: v3" in its header.',
  );
  assert.equal((await f.call("edit", { path: abs(f, "src/a.ts") })).verdict?.block, true);
  assert.equal((await f.call("subagent_run", { agent: "worker" })).verdict?.block, true);
  assert.equal((await f.call("subagent_run", { agent: "scout" })).verdict, undefined);
  assert.equal((await f.call("write", { path: abs(f, "odd/tasks/x.md"), content: TASK("Contract: v2", "L1 asked") })).verdict, undefined);
  assert.equal((await f.call("write", { path: abs(f, "bcdd/contrato.md"), content: contract({ version: 3 }) })).verdict, undefined);
  assert.equal((await f.call("read", { path: abs(f, "src/a.ts") })).verdict, undefined);
  f.put("odd/tasks/x.md", TASK("Contract: v3", "L1 asked"));
  assert.equal((await f.call("write", { path: abs(f, "src/a.ts"), content: "x" })).verdict, undefined);
});

test("8. every block writes a denied event; guards.A04 off skips all of it", async () => {
  const f = fixture();
  f.put("bcdd/contrato.md", contract({ version: 3 }));
  await f.create("odd/tasks/b.md", "Requirement: REQ-05");
  f.put("odd/tasks/x.md", TASK("Contract: v2", "L1 asked"));
  await f.declare("odd/tasks/x.md");
  await f.call("write", { path: abs(f, "src/a.ts"), content: "x" });
  const denied = f.events().filter((e) => e.guard === "A04" && e.outcome === "denied");
  assert.deepEqual(denied.map((e) => e.detail), ["REQ-05 is Descartado", "contract v3, task v2"]);

  const off = fixture();
  writeFileSync(join(off.home, "settings.json"), JSON.stringify({ guards: { A04: "off" } }));
  off.put("bcdd/contrato.md", contract());
  assert.equal((await off.create("odd/tasks/b.md", "Requirement: REQ-05")).verdict, undefined);
  assert.deepEqual(off.events().filter((e) => e.guard === "A04"), []);
});

test("child process is exempt", async () => {
  const f = fixture({ QBIT_AI_CHILD: "1" });
  f.put("bcdd/contrato.md", contract());
  assert.equal((await f.create("odd/tasks/b.md", "Requirement: REQ-05")).verdict, undefined);
});

test("index contract as the bcdd skill writes it (module table, no section 4) gives the index notice", async () => {
  const f = fixture();
  f.put(
    "bcdd/contrato.md",
    "---\nbcdd: 1\nproyecto: X\nversion: 2\nestado: acordado\n---\n# Contrato de negocio — X\n## 1. En dos minutos\nTexto.\n## Módulos\n| Módulo | Estado | Contrato |\n|---|---|---|\n| Ventas | Acordado | bcdd/ventas.md |\n",
  );
  const r = await f.create("odd/tasks/x.md", "Requirement: VEN-REQ-01");
  assert.equal(r.verdict, undefined);
  assert.match(r.notice, /is an index of module files, which is not checked in wave 1/);
  assert.deepEqual(f.events().filter((e) => e.guard === "A04").map((e) => e.outcome), ["notice"]);
});
