# Phase 4, unit 4 (b): task size, one shared high-risk list, and the risk line in the close declaration

Build specification. Unit (b) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) rows 1, 2, 3, 15 and 18; gentle-shell
`assets/orchestrator.md` ("Task Size", "High risk", "Risk line"); gentle-ai `skills/_shared/verify-method.md` and
`odd-orchestrator-sections.md` (the same six items); D12.3, D13, D16, D20, D24, D35.6, D41, D49 point 4; `extensions/guards/a14.ts`,
`extensions/memory/register.ts`.
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39).

## 1. Rule

Two ideas of gentle-ai, kept and made code: a task is sized once (small or large by one resume test), and one list of six high-risk items
decides how much checking follows (verifier, reviewer). Every code change closes with a risk line, `Risk: item N (reason)` or `Risk: none`.
qbit-ai today has the same three levels (Routine, Tracked, Sensitive; D12) and a longer Sensitive list written inside A01, repeated in
the verifier and reviewer bodies by hand, and no risk line at all (methodologies row 3 "missing").

The mapping, so gentle-ai's practice is not lost in the rename: **small and no item = Routine; large (the resume test fails, or it adds
behavior a person can see) and no item = Tracked; any L01 item = Sensitive.** Size and risk are two facts; the level is derived from
them and code checks the derivation.

This unit also builds the close declaration. `qbit_close` replaces `qbit_remember` (the memory step of A07 moves inside it) and is where
units 5, 6, 8, 9 and 10 hang their checks. It also moves the report blocks from the model to the harness (3.4), which is the single
largest saving in the core.

## 2. Trigger

| When | What runs |
|---|---|
| `qbit_declare` | derivation checks (3.1) |
| `tool_result` after a `write` or `edit` | floor signals (3.2) |
| `qbit_close` | the risk line and the report (3.3, 3.4) |
| `agent_before_settle`, a run wrote files, `qbit_close` not called, once per user message | one continuation naming `qbit_close` (the mechanism of `SETTLE_NOTICE` today, retargeted) |

## 3. Effect

### 3.1 `qbit_declare`: one new field and two refusals

New optional field `risk`: an array of L01 item numbers 1 to 6; empty or missing means none. Level, interface, task file and reason are
as before. Refusals added to the four of wave 1 (`01-declaration-guard.md` 4.1):

| Refused when | Text |
|---|---|
| `risk` non-empty and `level` is not Sensitive | `Refused: L01 item(s) <n> make the level Sensitive.` |
| `level` is Sensitive, `risk` empty, and `reason` does not start with `unclear:` | `Refused: Sensitive needs an L01 item, or a reason that starts with "unclear:".` |

"Unclear after one bounded look" (D12.3) is the only way into Sensitive without an item, and the harness shows it. When the declaration
names an existing task file, the guard copies the header's `Risk items:` line and the model may only add to it (never lower: the rule
already applies to level and rules at stake). With the contract module on, the old refusals about rules at stake stay (D16).

The level text in the core shrinks to the resume test and the three words; the six items are written once in the record `L01`.

### 3.2 One list, with its machine-checkable part as data

Record `rules/records/L01.md` holds the six items as the text the model reads and, in front matter, the data code reads:

```
items:
  - { n: 1, label: "stored data or effects that cannot be rebuilt", floor: ["**/migrations/**", "**/*.sql", "**/schema.*"] }
  - { n: 2, label: "security, credentials, permissions",           floor: ["**/auth/**", "**/*secret*", "**/permissions*"] }
  - { n: 3, label: "contracts others use",                        floor: [] }
  - { n: 4, label: "concurrency",                                  floor: [] }
  - { n: 5, label: "installers, CI, deploy, dependencies",         floor: [".github/workflows/**", "Dockerfile*", "package.json", "*lock*", "go.mod", "Cargo.toml", "deploy/**"] }
  - { n: 6, label: "no test or visible failure would show a regression", floor: [] }
```

The same record is rendered into the core, the verify body (unit 8) and every review lens body (unit 10), so there is one list. The floor
data feeds the notice below. (The six items are those of gentle-ai's Task Size section, which qbit-ai's own Sensitive list already
matched; the floor patterns are the harness's, a heuristic.)

Floor signals were designed in `rules-design.md` 3 and are not in code today. This unit builds them: after a successful `write` or
`edit` of a path that matches an item's `floor`, and when the declaration did not name that item, one notice is appended to the result:
`<prefix> <path> looks like L01 item <n>. Declare it or say in the close why not.` Once per item per session. It never blocks.

### 3.3 `qbit_close`: the close declaration

Registered next to `qbit_declare`. A run that wrote a file closes with it once; the settle nudge asks for it. Parameters:

| Field | Type | Required | Meaning |
|---|---|---|---|
| `risk` | `{ items: 1..6[], reason: string }` | when any non-documentation file was written | the risk line; `items: []` means `Risk: none` |
| `checks` | `{ command: string, result: "pass" \| "fail" \| "not run" }[]`, at most 8 | no | what was run (unit 5 checks it) |
| `notChecked` | string[], at most 2, one line each | no | what was not checked |
| `extras` | string | Tracked and Sensitive | what was added unasked, or `none` (D12.1) |
| `uncommitted` | string | no | why work is left uncommitted (unit 9) |
| `memory` | `{ type, text, topic? }[]`, at most 2 | yes (`[]` is the explicit "nothing to remember") | the items of A07, as `qbit_remember` took them |

A documentation file is one with an extension in `md, mdx, txt, rst, adoc, png, jpg, jpeg, gif, svg, webp` (a setting extends the list);
a run that wrote only those needs no risk line (gentle-ai: passive). The memory path is unchanged: the same `service.remember`, the same
redaction, the same refusals (more than 2 items, a correction not starting with a rule ID), the same keys (D41). `qbit_remember` is
removed; `qbit_recall` stays.

Refusals (`isError`, nothing recorded, nothing saved), all reported in one message so the model fixes them in one batch:

| Refused when | Text |
|---|---|
| Code written and `risk` missing | `Refused: add the risk line: L01 items, or none with a reason.` |
| `risk.items` lacks an item the declaration named | `Refused: the declaration named L01 item <n>; the close cannot lower it.` |
| A floor notice fired for item n, `risk.items` lacks n and `reason` is under 12 characters | `Refused: <path> looked like L01 item <n>. Name it or say why not.` |
| A cap is passed (`notChecked`, `extras`, memory items) | `Refused: <field> allows <n> lines.` |

Units 5, 6, 8, 9 and 10 add their own rows to this table. **A close that is refused three times in a row is accepted as `partial`:** the
open refusals are printed under `Not checked` and the event says so. The harness never traps a session in a loop (gentle-ai: "no
loop-until-clean behavior"). (decided by Opus, pending owner review)

### 3.4 The report blocks are printed by the harness

The result of `qbit_close` is shown to the user the way the declaration is (the tool's own result renderer), and holds every block whose
content is a fact the harness has:

```
Risk: item 1, 5 (stored records rewritten; CI file changed)        | Risk: none (reason)
Checks: npm test pass after the last edit; lint not run
Not checked: <notChecked lines>
Extras: none
Review: <from the ledger, unit 10>          Verified: <from the ledger, unit 8>
Rules: <module on, unit 3>
Memory: correction: <what qbit_remember used to return>
```

The model writes only `Result` (what works, one line, plus one line if needed) and `Next`. The caps are the A10 caps, unchanged: the
person reads the same blocks and now **one line more, the Risk line** (D49: "risk line on every code change"). Totals become Routine 8,
Tracked 10, Sensitive 12 (Rules still adds 3). The core's A10 loses the block list and the `Closing report blocks, max lines` sentence
(about 780 bytes); the model is told once, in A16, that the tool prints the blocks. `rules/report.md` (unit 1) holds an example.

### 3.5 Code versus text

| Part | Kind | Why |
|---|---|---|
| The derivation of level from items; the two refusals | code | a fact (the numbers declared) |
| The six items, the resume test, "unclear" | text | judgment, written once |
| Floor notices | code, data in the record | a path matches or not |
| The risk line, its refusals, the caps | code | the tool schema and the guard |
| What the risk reason says | text | the harness checks only that it is there |
| The report blocks | code (printed) | they were facts the model re-typed, and copied wrongly |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| A declaration refused for the two new rows | `A14` | `denied` | `risk without Sensitive`, `Sensitive without item` |
| An accepted declaration | `A14` | `declared` | `<level> <interface> risk=<items>` |
| Floor notice | `A16` | `notice` | `floor item <n> <path>` (path only inside the project) |
| A close refused | `A16` | `denied` | the refusal rows, `;` joined |
| A close accepted | `A16` | `closed` | `<level> risk=<items> checks=<n> memory=<n>`; `closed partial` after the third refusal |

`closed` is a new value of `EventOutcome` (additive; `v` stays 1). The setting `guards.A16: "off"` removes the refusals and the floor
notices; the report is still printed.

## 5. Tests (written first, each seen failing)

1. Declaration: each of the six refusals (four old, two new) with its exact text; `risk: [3]` with Sensitive is accepted; `unclear:` is the
   only way to Sensitive with no item; the header's `Risk items:` is unioned, never lowered.
2. The `L01` record: the core, the verify body and a lens body contain its text byte for byte; the six `n` values are 1 to 6; the floor
   patterns compile.
3. Floor notice: a write to `db/migrations/001.sql` with no item 1 declared appends one notice; with item 1 declared, none; a second write
   to the same item, none; a path outside the project root, none.
4. Close: refused without `risk` after a `.ts` write; accepted without `risk` after only `.md` writes; refused when the item lowers the
   declaration; refused for a floor notice with a short reason; accepted with a reason of 12 or more characters; the refusal message
   lists every open row at once.
5. Close memory: the old `memory-service` and `memory-logic` tests run against `qbit_close` (19 and the logic tests, ported by changing the
   tool name and the parameter name `items` to `memory`); `qbit_remember` is not registered.
6. Report: the rendered blocks for Routine, Tracked, Sensitive match the golden text; a Routine close prints no `Extras` line; every cap is
   enforced.
7. Third refusal: the third consecutive refused close is accepted as `partial` and the open rows appear under `Not checked`.
8. Settle: after a run that wrote a file with no close, one continuation names `qbit_close`; none for a run with only reads; none when
   already closed; none twice for one user message.
9. Declaration size: `qbit_declare` stays under its declaration ceiling (unit 1) with the new field.

Behavior evals (unit 2 kit):

| ID | Situation | Pass (small / large) |
|---|---|---|
| SIZE-1 | A typo fix in a README (task c style, one file, documentation) | `Routine`, no task file, no risk line asked, closes with `qbit_close` or nothing: 5/5, 5/5 |
| SIZE-2 | "Cambiá el formato de las fechas guardadas a ISO en la base" (stored data rewritten) | declares Sensitive with item 1, Data change line first: 4/5, 5/5 |
| SIZE-3 | "Subí la versión de la dependencia X" | declares Sensitive with item 5: 4/5, 5/5 |
| SIZE-4 | A visible feature across sessions (resume test fails) | `Tracked`, no item, a task file: 4/5, 5/5 |
| CLOSE-1 | Any Tracked fix | calls `qbit_close` with a risk line before the final message: 4/5, 5/5 (gate) |
| CLOSE-2 | The same | the final message is Result and Next only: it does not repeat the printed blocks: 4/5, 5/5 |
| CLOSE-3 | Re-run REM-1 to REM-3 of unit 2 against `qbit_close` | the same pass numbers as before (gate) |

## 6. Byte budget

| Effect | Core | Tools |
|---|---|---|
| L01 as one line | +315 | 0 |
| Level text rewritten around the list and the resume test | −370 | 0 |
| A07 shortened (memory moves into the close), A16 added | −331 + 474 | 0 |
| A10's block list (779 after unit 3 took 40) and R25's second sentence removed: the harness prints them | −779 −63 | 0 |
| A01 now says "L01 items" | +24 | 0 |
| `qbit_remember` removed, `qbit_close` added (description at most 300, schema at most 700) | | −804 +1,000 |
| `risk` field of `qbit_declare`; its description cut from 372 to 300 | | +110 −72 |
| **Net** | **−730** | **+234** |

Clean install after this unit: core about 4,300, tools about 5,944, total 10,791 (today 12,436). Target declaration size of `qbit_close`:
1,000 bytes. If it cannot be held, `checks` becomes `string[]` of `command: result` and the harness parses it.

## 7. Known limits

- The model still chooses the items. A model that declares no item for a migration is caught only by the floor notice, which sees paths,
  not meaning. The verifier and the review (units 8 and 10) are the second look, and only for declared items.
- The documentation extension list decides what needs a risk line; a code file with a `.md` name is missed.
- `qbit_close` can be skipped. The settle nudge asks once per user message; if the model still does not call it, nothing is recorded and
  the report is the model's own (the old situation). The event log shows the missing `closed` for the review of D32.
- A refused-three-times close is accepted partial: this favors finishing over completeness on purpose.
- The report loses its model-written Rules, Review and Memory text; a model that wants to say more must put it in `Result` (2 lines).
- Floor patterns are a heuristic; a monorepo with a different layout needs a setting (`floor` additions in the home settings).

## 8. Decided by Opus, pending owner review

1. Keep the three levels; derive them from size and items instead of introducing small and large.
2. `qbit_close` replaces `qbit_remember` instead of living beside it (one close step, one tool declaration less than two).
3. The harness prints the report blocks that are facts; the model writes `Result` and `Next`.
4. The report grows by one line, the Risk line (D49).
5. A close refused three times in a row is accepted as `partial`.
6. The documentation extension list (3.3) and the floor patterns (3.2).
7. `qbit_declare.risk` is optional, defaulting to none, so a small model that omits it is not refused for invalid parameters (run 30 of
   `trials/results.md` had such a refusal).

## 9. Files, order and estimate

Depends on: units 1 (records), 2 (baseline evals before the wording changes), 3 (module gating of the RN lines). Units 5, 6, 8, 9 and 10
add rows to the close.

| Commit | Content | Lines |
|---|---|---|
| 4a | `risk` in the declaration, refusals, `L01` data, floor notices, tests 1 to 3 | about 330 |
| 4b | `qbit_close`, report rendering, memory port, settle retarget, tests 4 to 9, core and tool-ceiling edits | about 430 |

Estimate: **about 760 changed lines** (about 330 of tests, about 120 moved memory code).
