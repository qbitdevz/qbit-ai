// The module's skill (docs/build/phase4/03-method-module.md 3.4; D14, D51.2): the owner's `bcdd` skill with the three D14 changes,
// and nothing personal. Tests of the linter, the detail path in the modes, and the denylist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { lintContract } from "../skills/bcdd/scripts/lint.mjs";

const root = resolve(import.meta.dirname, "..");
const dir = join(root, "skills", "bcdd");
const read = (rel: string) => readFileSync(join(dir, rel), "utf8");

function files(d: string): string[] {
  return readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

const contract = (cambios: string, extra: { estado?: string } = {}) =>
  [
    "---", "bcdd: 1", "proyecto: P", "version: 2", `estado: ${extra.estado ?? "aprobado"}`, "actualizado: 2026-03-18",
    "aprobado_equipo: Ana · 2026-03-18", "aprobado_cliente:", "---", "# Contrato de negocio — P",
    "## 1. En dos minutos", "**Problema que resolvemos:** x", "**Fuera de alcance:**", "- y — z",
    "## 2. Cómo funciona", "```mermaid", "flowchart TD", "    A[a] --> B[b]", "```",
    "## 3. Reglas del negocio", "", "| ID | Regla | Estado | Fuente |", "|---|---|---|---|", "| RN-01 | Cuando a, b. | Acordada | reunión · min 1 |", "",
    "## 4. Requisitos", "", "| ID | Requisito | Estado | Cambio | Listo cuando | Reglas | Fuente |", "|---|---|---|---|---|---|---|",
    "| REQ-01 | Algo | Acordado | Nuevo | Se puede ver | RN-01 | reunión · min 1 |", "",
    "## 5. Cambios", "", cambios, "", "### v1 — 2026-03-01 — inicial", "- Versión inicial.",
    "## 6. Fuentes", "- docs/ — x", "## 7. Para quien construye", "- x",
  ].join("\n");

const V2 = "### v2 — 2026-03-18 — reunión\n- **Nuevo:** REQ-01.";

test("K1 the skill exists with its owner's files, in Spanish, with the lint script", () => {
  for (const f of ["SKILL.md", "references/modos.md", "references/redaccion.md", "assets/plantilla-contrato.md", "assets/ejemplo-contrato.md", "assets/mensaje-cliente.md", "assets/recorrido.md", "scripts/lint.mjs", "scripts/exportar.mjs"])
    assert.ok(existsSync(join(dir, f)), f);
  assert.match(read("SKILL.md"), /^---\nname: bcdd\n/);
});

test("K2 the listing description is the owner's long one (the owner chose it long, like the original): one quoted line, within Pi's 1,024 characters, with its triggers", () => {
  const d = /^description:\s*"(.*)"\s*$/m.exec(read("SKILL.md"))?.[1];
  assert.ok(d, "a quoted one-line description");
  assert.ok(d.length <= 1024, `${d.length} characters`);
  assert.ok(d.length > 800, "the long description, not the short one");
  assert.match(d, /^Trigger: transcripción, acta/);
  assert.match(d, /No usar para bugfix, refactor/);
});

test("K3 the linter accepts a detalle line under the current version and counts it", () => {
  const ok = lintContract(contract(`${V2}\n- detalle · Ana · 2026-03-20 · aclarada la redacción del REQ-01`));
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.summary.detalles, 1);
  assert.deepEqual(lintContract(contract(`${V2}\n- detail · Ana · 2026-03-20 · reworded`)).errors, []);
  assert.deepEqual(lintContract(contract(V2)).errors, []);
  assert.equal(lintContract(contract(V2)).summary.detalles, 0);
});

test("K3 a malformed detalle line is an error; one under an older version is fine; an approved contract with a detalle keeps no warning", () => {
  for (const bad of ["- detalle · Ana · aclarada", "- detalle · Ana · 20/03/2026 · x", "- detalle · · 2026-03-20 · x", "- detalle · Ana · 2026-03-20 ·"]) {
    const r = lintContract(contract(`${V2}\n${bad}`));
    assert.ok(r.errors.some((e: string) => /detalle/.test(e)), bad);
  }
  const old = lintContract(contract(V2).replace("- Versión inicial.", "- Versión inicial.\n- detalle · Ana · 2026-03-02 · algo"));
  assert.deepEqual(old.errors, []);
  assert.deepEqual(lintContract(contract(`${V2}\n- detalle · Ana · 2026-03-20 · x`)).warnings.filter((w: string) => /aprobaciones/.test(w)), []);
});

test("K3 the linter still requires the entry of the current version and still warns about a draft that keeps approvals", () => {
  assert.ok(lintContract(contract("### v1 — x\n- y")).errors.some((e: string) => /versión 2/.test(e)));
  assert.ok(lintContract(contract(V2, { estado: "borrador" })).warnings.some((w: string) => /aprobaciones/.test(w)));
});

test("K4 the modes describe the detail path in Actualizar, Aprobar and Construir, and keep the state", () => {
  const m = read("references/modos.md");
  const sec = (name: string) => new RegExp(`^## ${name}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m").exec(m)?.[1] ?? "";
  assert.match(sec("Actualizar"), /Detalle/);
  assert.match(sec("Actualizar"), /- detalle · \[nombre\] · \[AAAA-MM-DD\] · \[qué\]/);
  assert.match(sec("Actualizar"), /no cambies `version`, `estado`, `aprobado_equipo` ni `aprobado_cliente`/i);
  assert.match(sec("Aprobar"), /que no sea un detalle/);
  assert.match(sec("Construir"), /detalle/);
  assert.match(sec("Construir"), /Cambios/);
  assert.match(read("SKILL.md"), /Detalle/);
});

test("K5 nothing personal: no company, owner, tool or path names, and no install or update tooling", () => {
  const deny = /Tec5|qbitdev|qbit-vault|qbit-jay|qbit-shell|QuBit|Working Agreement|gentle|engram|\.atl\b|\.pi\/|doctor\.mjs|bcdd-manifest|raw\.githubusercontent|C:\\|C:\//i;
  const all = files(dir);
  assert.ok(all.length >= 9);
  for (const f of all) assert.doesNotMatch(readFileSync(f, "utf8"), deny, f.slice(root.length + 1));
  assert.equal(existsSync(join(dir, "scripts", "doctor.mjs")), false);
  assert.equal(existsSync(join(dir, ".bcdd-manifest.json")), false);
});

test("K6 the example contract and the template still lint without errors", () => {
  assert.deepEqual(lintContract(read("assets/ejemplo-contrato.md")).errors, []);
});

test("K7 the client export keeps the detail lines but not the name of the person who confirmed them", () => {
  const dir = mkdtempSync(join(tmpdir(), "qbit-exp-"));
  const file = join(dir, "contrato.md");
  const out = join(dir, "cliente.html");
  writeFileSync(file, contract(`${V2}
- detalle · Zulema Quiroga · 2026-03-20 · aclarada la redacción del REQ-01
- detail · Bo · 2026-03-21 · reworded`));
  const r = spawnSync(process.execPath, [join(root, "skills", "bcdd", "scripts", "exportar.mjs"), file, "--out", out], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const html = readFileSync(out, "utf8");
  assert.match(html, /detalle · 2026-03-20 · aclarada la redacción del REQ-01/);
  assert.match(html, /detail · 2026-03-21 · reworded/);
  assert.doesNotMatch(html, /Zulema|Quiroga|>Bo\b|Bo ·/);
});
