# Wave 1, piece 5: the contract guard (A04)

Build specification. Built on [00-foundation.md](00-foundation.md); reads the task state of
[01-declaration-guard.md](01-declaration-guard.md) section 6. Sources: D19 ("Wave 1. The
task-file guard before the first write (R13, A03, A04)"); "A04, exactly" in `rules-design.md`
section 3 (the table after hard rule 6); the contract template of the `bcdd` skill
(`assets/plantilla-contrato.md`); D12.4.

Status: written 2026-11-27. Nothing here is built. Marked **proposed** where the design says so
or where this document adds detail; **Open** where the owner decides.

## 1. Rule

A task file cites the contract requirement (REQ) or business rule (RN) it implements (Working
Agreement rule 2). A04 checks that what it cites exists and is agreed, and that a client change
goes through the contract first (D12.4). It never blocks on its own failure.

Primary session only, like A14 (proposed: a worker never creates a task file, and its launch is
blocked in section 4 when the contract moved). Switched off only by `guards.A04: "off"` (D15).

## 2. Reading the contract

- **Path:** `<project root>/bcdd/contrato.md` (Working Agreement default); project setting
  `contract.path` overrides it (proposed).
- **Frontmatter:** `version` (integer) and `estado` (`borrador` or another value).
- **Section `## 3. Reglas del negocio`:** the table `| ID | Regla | Estado | Fuente |`; IDs `RN-nn`.
- **Section `## 4. Requisitos`:** the table `| ID | Requisito | Estado | Cambio | Listo cuando |
  Reglas | Fuente |`; IDs `REQ-nn`.
- Sections are found by their number prefix (`## 3.`, `## 4.`); the columns by header name.
- **State words, both languages** (`rules-design.md` section 3: "A04's parser accepts both word
  sets"; the lists of the skill's `scripts/lint.mjs`), compared case-insensitive:
  rules `a confirmar | to confirm`, `vigente | in force`, `acordada | agreed`, `descartada |
  discarded`; requirements `a confirmar | to confirm`, `vigente | in force`, `acordado | agreed`,
  `entregado | delivered`, `descartado | discarded`.
- A contract split into an index and module files (`rules-design.md` section 4.1) is not read in
  this piece. Decided (D35): not in wave 1; when the contract is an index, one notice per session
  says it is not checked, and A04 stops. **An index** is recognised as the bcdd skill writes it
  (`references/redaccion.md`, "Proyectos grandes"): no requirements table in section 4 and a
  table with a `Módulo`/`Module` column; a frontmatter key `indice`/`index`/`modulos`/`modules`
  or `tipo: indice` also counts. An index notice is logged as `notice`, not `error`.
- No file: no check, no message. A file that does not parse (no frontmatter `version`, or either
  table missing): one notice per session, `Notice: <path> could not be read (<what>); the
  contract check is off for this session.`, event `A04 error`, and A04 stops checking.

## 3. Creating a task file

Trigger: `write` of `odd/tasks/<f>.md` where the file does not exist yet. The header is read from
`input.content` (template in `rules/task.md`).

| Header | Check | Allowed when |
|---|---|---|
| `Exempt: <...>` | none | always |
| `Requirement: REQ-nn[, RN-nn ...]` | each REQ exists in section 4 | its state is agreed or in force; **delivered** also passes, since it was agreed (D35) |
| | each RN exists in section 3 | its state is not discarded |
| neither line | left to A03 (piece 1 section 7), which notices | always |

A failed check blocks: `Blocked: <file> cites <ID>, which <is not in the contract | is "<Estado>">.
Update the contract first with the bcdd skill, or mark the task Exempt if it is a bug fix,
refactor or internal technical work.`

Contract `estado: borrador`: no block; one notice `Notice: the contract is a draft; ask the owner
for one line approving this before building.` (A04: "notice only").

## 4. Reopening and a moved contract

A task file is **reopened** when a `write` or `edit` of an existing task file adds a Log line (a
line starting `L<n>` in `## Log` that the new text has and the old text did not; for `edit`, the
new text is the file on disk with the edit applied in memory) containing
`client change`, or turns a closed task open (closed as defined in piece 1 section 5). Then the new Log line must cite `contract v<n>` with `n` greater than the highest
version already cited in that file; otherwise the write is blocked:
`Blocked: a client change cites the contract version it comes from, higher than v<last>. Update
the contract first with the bcdd skill (D12.4).`

**Moved contract.** While the open task file (piece 1 section 6) has a header `Contract: v<n>` and
`n` differs from the contract's `version`, every `write`/`edit` outside `odd/` and `bcdd/`, and a
`subagent_run` of a writer agent (foundation section 3, `writerAgents`), is blocked:
`Blocked: the contract is now v<current> and <file> was checked against v<n>. Re-read the
requirements it cites, then set "Contract: v<current>" in its header.` The check re-reads the
contract's `version` on each call (the file is small; no cache).

On reopen, A04 also says "every cited REQ is re-read": the same checks as section 3 run on the
`Requirement:` line of the file after the write. Decided (D35): the guard does not compare the `Reglas` column
of a cited REQ with `Rules at stake:`; that stays with the agent and the verifier.

Notices of this piece (draft, unreadable contract) reach the agent through the foundation's notice
row: appended to the result of the call that triggered them.

## 5. Events (D32)

| Moment | outcome | detail |
|---|---|---|
| Creation blocked | `denied` | `REQ-03 is Descartado` |
| Reopen blocked | `denied` | `client change without higher version` |
| Moved contract block | `denied` | `contract v4, task v3` |
| Draft notice | `notice` | `contract borrador` |
| Unreadable contract | `error` | the parse failure |

## 6. Known limits

- A task file written through `bash` is not seen.
- It checks that the cited IDs exist and are agreed, not that the task matches them.
- Until the bcdd skill changes of D14 exist, the contract format is the current template; a
  changed template needs this reader changed.

## 7. Tests (written first, each seen failing)

1. No contract: creating a task file citing `REQ-99` is allowed with no message.
2. A contract with `REQ-01 Acordado`, `REQ-05 Descartado`, `RN-02 Descartada`: citing `REQ-01` is
   allowed; `REQ-05`, `REQ-07` (absent) and `RN-02` are blocked with the exact texts.
3. `Exempt: refactor - <reason>` is allowed whatever the contract holds.
4. `estado: borrador` gives the notice and allows.
5. A contract with no section 4 table gives the unreadable notice once and allows everything after.
6. Adding `L5 2026-11-27 client change, contract v2, ...` to a file whose highest cited version is
   v2 is blocked; with v3 it is allowed.
7. With the open task file at `Contract: v2` and the contract at `version: 3`, `write src/a.ts` and
   a writer launch are blocked; `write odd/tasks/x.md` and `write bcdd/contrato.md` are allowed;
   after the header says `v3`, `write src/a.ts` is allowed.
8. Each block writes a `denied` event; `guards.A04: "off"` skips all of it.
