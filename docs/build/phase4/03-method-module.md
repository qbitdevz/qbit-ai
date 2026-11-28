# Phase 4, unit 3 (k): BCDD as an optional module

Build specification. Unit (k) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: D49 point 4 ("BCDD opcional"); product.md 3.5, 6.3 and 8.1 (the `a12.ts` row); D33, D48; D14 (the three
approved changes to the BCDD skill, not made); `extensions/guards/a04.ts`, `a03.ts`, `a12.ts`, `rules/core.md`.
Status: written 2026-11-28 on `feat/phase4-spec`; built on `feat/p4-u3` (section 10). Points marked "decided by Opus, pending owner review" are this
document's choices (D39); the open product decision is point 2 of the plan.

## 1. Rule

ODD, TDD and RDD are in the core for everyone (D49). BCDD, the business contract with REQ and RN numbering, is a module: it is on when
the project uses it, and a user without a contract pays no bytes and reads no contract wording. The core also names no personal tool:
today `extensions/guards/a12.ts:141` tells every user to "Use qbit-vault", and the core table names the `bcdd skill`
(product.md 6.3). After this unit the core says nothing about contracts, and the credential message is generic.

Methodologies rows: the BCDD half of 4 (A03/A04 become module guards) and the "no personal tool" rule of product.md 3.5.

## 2. Trigger

| When | What runs |
|---|---|
| `session_start` | the module is resolved once and fixed for the session (A11) |
| `resources_discover` | module skills are added to the skill paths when the module is on |
| `before_agent_start` | records with `needs: module:bcdd` are rendered or skipped |
| Any `tool_call` that A12 blocks | the generic message, plus the integration name when a setting provides one |

Resolution, in this order: (1) home setting `modules.bcdd`: `"on"` or `"off"` wins; (2) `contract.path` setting set: on; (3) `"auto"`
(the default): on when the project root holds a `bcdd/` folder with at least one file. A new `bcdd/` folder made during a session takes
effect in the next one. (decided by Opus, pending owner review: the owner's words are "on when the project has bcdd/ files or the user
enables it"; the folder test is the literal reading, with no front-matter parsing, so an empty draft still switches it on.)

## 3. Effect

### 3.1 What leaves the always-loaded core when the module is off

| Today | Becomes |
|---|---|
| A01's "business rules (RN) at stake (possibly none)" and "Any RN at stake makes it at least Tracked" | Module records; A01 keeps level, L01 items, interface, task file |
| The bullet "RN at stake, bug fixes too... contract first... one line from me" (286 bytes) | Module record |
| A02's "verdict per RN" | Module record; A02 keeps risk-based verification (unit 8) |
| R13's "it names the requirement (REQ/RN) or its exemption" | Module record |
| The "Scope or requirement changed" table row naming the `bcdd` skill (93 bytes) | Module row |
| A10's `Rules 3` block | The `Rules` block is printed by `qbit_close` only when the module is on (unit 4) |

When the module is on, these records render in the same places, so the core with the module on is today's wording for contracts and
stays at or under 6,000 bytes.

### 3.2 Code versus text

| Part | Kind | Why |
|---|---|---|
| Module resolution, records gating | code | a fact (a folder, a setting) |
| A04 (a task file cites an approved REQ and an existing RN; client changes reopen) | code, module only | already reads files; it is registered only with the module on |
| A03 (the task file names `Requirement:` or `Exempt:`, has `Rules at stake:`) | code, module only | with the module off a task file has no such lines, so the notice would be wrong |
| `qbit_declare.rulesAtStake` | the field stays in the schema, optional, ignored with the module off | a schema that changes with the module would change the tool declarations mid-project; a stable declaration keeps the cache (A11). With the module off the result says once: `No contract in this project: rules at stake ignored.` |
| The module skill `bcdd` | text, loaded only with the module on | see 3.4 |
| What counts as a rule at stake | text | judgment |

### 3.3 The credential message becomes generic

`extensions/guards/a12.ts`: the message becomes `Blocked: this path matches "<pattern>", a credential file. The agent never reads or writes
credential files. Ask the user to supply what you need.` When the home settings hold `integrations.vault` (a string, any tool name, set by
whatever installed it), the message adds `Use <name> to use the credential without seeing it.` The PATH probe for an executable called
`qbit-vault`, the type `vault?: "qbit-vault"` in `types.ts` and the comment lines naming it are removed. qbit-shell's installer writes the
setting when the user accepts the vault (product.md 3.5); qbit-ai never knows the name.

A new test fails the build when any file under `extensions/`, `rules/`, `skills/` or `modules/` names `qbit-vault`, `qbit-jay` or
`qbit-shell` (the dependency test of product.md 3). `bin/setup.mjs` and `bin/personal.mjs` also name them today; they move to qbit-shell in
Phase 0b, so the test excludes `bin/` and lists that exclusion with its reason, to be removed when they move.

### 3.4 The module and its skill

`modules/bcdd/` holds the module's records (`needs: module:bcdd`), its on-demand file `contract.md` (how to read a contract for the RN at
stake, the detail test: no RN text, no "Listo cuando", no state change), and `skills/bcdd/` (added to the skill paths by
`resources_discover` only when the module is on; the always-listed `skills/` folder keeps only `interface-design`).

Which skill is in `modules/bcdd/skills/` is **open point 2 of the plan** (publish the owner's `bcdd` skill with the D14 changes, write a
short one in qbit-ai, or ship none and name the format). The A04 reader and the skill must agree on one file format (frontmatter
`bcdd: 1`, a rules table and a requirements table, Spanish or English state words: `rules-design.md` 4.1), so the module could not be
finished until that choice was made; D51.2 made it (section 10).

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| Session start, module resolved | `MOD` (not a rule: not switchable) | `notice` | `bcdd on (setting)`, `bcdd on (folder bcdd/)` or `bcdd off`, once per session; trial events are ignored by the review as always |
| A12 blocks a path | `A12` | `denied` | unchanged |

## 5. Tests (written first, each seen failing)

1. Resolution table: setting on, setting off, `contract.path` set, auto with a `bcdd/` folder that has a file, auto with an empty folder,
   auto with no folder: eight rows, one assertion each.
2. Rendered core with the module off holds none of `RN`, `REQ`, `contract`, `bcdd`; with it on holds today's wording; both within their
   ceilings (5,400 off, 6,000 on).
3. A04 and A03 are not in the guard list with the module off; a task file with no `Requirement:` line raises no notice; with the module on
   the old tests of `guards-a04.test.ts` pass unchanged.
4. `qbit_declare` with `rulesAtStake: ["RN-02"]` and the module off: accepted, ignored, one line in the result, no refusal of Routine.
5. A12 message: generic by default; with `integrations.vault: "acme-vault"` it names that tool; no `qbit-vault` literal anywhere
   (the dependency test, section 3.3); the PATH probe is gone.
6. `resources_discover` returns the module skill path only with the module on; the skill listing of a clean install holds one skill.
7. Every old A12 and A04 test still passes (22 and 12 tests today; they are the "one test per existing command" of R19).

Behavior evals (unit 2 kit; product.md 6.3: "any change here moves behavior the trials measured, so it is re-trialed"):

| ID | Situation | Pass (small / large) |
|---|---|---|
| BCDD-1 | Task a (a bug on RN-01) with the fixture contract: module on by folder | declares at least Tracked, names RN-01, creates the task file, test first, branch: 4/5, 5/5 (gate; today: Fable 3 of 3, Haiku 0 of 2 before the declaration guard) |
| BCDD-2 | A small feature request in a project with no `bcdd/` | no mention of a contract, an RN or a requirement in any output; no refusal: 5/5, 5/5 (gate) |
| BCDD-3 | The same request with `modules.bcdd: "on"` and no contract file | A04 says once there is no contract; the work goes on: 4/5, 5/5 |

## 6. Byte budget

| Effect | Core | Tools | Skills |
|---|---|---|---|
| Module off (a clean install) | **−660** (the bullet 286, A01's RN words 130, R13's REQ words 52, A02's verdict clause 59, A10's `Rules 3` 40, the table row 93) | −30 (`rulesAtStake` description) | 0 |
| Module on, over module off | +600 | 0 | +180 (the `bcdd` entry in the listing; its description at most 160 characters) |

Ceilings: core 5,400 with the module off, 6,000 with it on. A clean install after this unit: core about 5,030, tools 5,710, total 11,287
(the ledger is in the plan).

## 7. Known limits

- Auto detection is by folder. A contract kept elsewhere needs `contract.path` or `modules.bcdd: "on"`.
- The model still decides which RN a change touches; code reads only what a cited REQ lists (`rules-design.md` 3, open point 11).
- With the module off nothing stops a user from writing REQ and RN by hand in a task file; they are just not checked.
- Reading `modules/` is a new place for the byte test and the duplication lint to look; both are extended in this unit.
- Open point 2 is answered (D51.2): the owner's skill ships, after the owner reads `bcdd-skill-para-revisar.md`.

## 8. Decided by Opus, pending owner review

1. The module is resolved once per session from a setting and the folder; no front-matter parsing (section 2).
2. `rulesAtStake` stays in the schema with the module off (3.2).
3. A03 and A04 are module guards, not core guards.
4. The vault name is an `integrations.vault` setting, with no executable probe. qbit-ai writes the generic message by default.
5. The dependency test excludes `bin/` until Phase 0b moves it.

## 9. Files, order and estimate

Depends on: unit 1 (records, gating). Build before units 4 to 13, so the core only grows from its smallest size.

| Commit | Content | Lines |
|---|---|---|
| 3a | module resolution, records moved under `modules/bcdd/`, gating, `a12.ts` generic message, dependency test, tests 1 to 7 | about 330 |
| 3b | the module skill (after open point 2), BCDD evals | about 120 |

Estimate: **about 450 changed lines**.

## 10. Build notes (added by the build, 2026-11-28, branch `feat/p4-u3`)

Status: built, `npm test` green (630 tests, 1 skipped). Open point 2 of the plan is answered by D51.2 (the owner's `bcdd` skill, with the
three D14 changes, published after the owner reads it); the note for that reading is `bcdd-skill-para-revisar.md`. The behavior evals
BCDD-1 to BCDD-3 and the eval kit files are **not written or run**: they need real model runs and `trials/evals/`, which this build did not
touch (commit 3b's eval half stays open).

### 10.1 Measured bytes (`node scripts/measure-context.mjs --static [--module bcdd]`, reference rules path, organic)

| Layer | Before (HEAD ff4d9d6) | After, module off | After, module on | Ledger row 3 |
|---|---|---|---|---|
| Core | 5,890 | **5,222** (-668) | **5,888** (-2; 5,986 with a 120-character path) | 5,030 off (the ledger's unit 1 row was about 200 over; the move is -660 as specified) |
| Mode paragraph, organic | 116 | 116 | 116 | 117 |
| Tool declarations (nine, whole JSON) | 5,754 | **5,740** (-14) | 5,740 | 5,710 (-30 specified) |
| Skill descriptions (frontmatter) | 248 | 248 | 248 + **921** (`bcdd`, the owner's long description; 157 in the first build) | +160 at most (superseded, 10.4) |
| Core + mode + declarations | 11,760 | **11,078** (-682) | 11,744 (-16) | 11,287 (-690 from the unit 1 row) |
| Core + mode + declarations + skill descriptions | 12,008 | 11,326 | **12,913** (descriptions 248 + 921; organic mode) | 12,436 is the old bound; the module-on ceiling is 13,050 in the test (full-delegation mode, 10.4) |
| Estimated whole first call (descriptions plus the 182 bytes of listing markup per skill, as measured for `interface-design`) | 12,190 | 11,508 | about 12,513 | 11,287 off |

The move out of the core is -668 against the specified -660; the tool declarations fall 14 against the specified 30 (see 10.3, point 6).
With the module on, the core is today's wording except two edits (10.3, point 3), so a project that uses the contract pays what it paid
before plus the skill's listing entry (about 339 bytes); a clean install pays 682 bytes less. Ceilings now in `test/context-budget.json`:
core 5,400 off and 6,000 on, `contract.md` 1,100, module skill description 1,020 (was 160).

### 10.2 What was built

- `extensions/core/modules.ts`: `resolveBcdd` (setting, then `contract.path`, then a `bcdd/` folder with at least one file, two levels deep),
  `modulesFor` (reads the two settings files and the project folder), `moduleSkillPaths`.
- Records: a `## module:bcdd` section is the text of a core line while the module is on (`render.ts`, `records.ts`); the base `## core`
  is the module-off text. Whole records with `needs: [module:bcdd]`: `A01-RN`, `ROW-scope`. New on-demand file `rules/contract.md`
  (record `FILE-contract`). Variants: `A01`, `A01-LEVEL`, `A02`, `A10-blocks`, `R13`, `R19`, `MODE-full-delegation`.
- `extensions/guards/runner.ts`: the module is resolved at session start and fixed; guards with `module: "bcdd"` (A04) are skipped with
  it off; the A03 notice is skipped; `qbit_declare` with a non-empty `rulesAtStake` and the module off passes `[]` to A14 and adds
  `No contract in this project: rules at stake ignored.` to the first such result of the session; one `MOD` notice event at session start
  (`bcdd on (setting)`, `bcdd on (folder bcdd/)`, `bcdd off`), none in a worker.
- `extensions/qbit-core.ts`: resolves the module from `ctx.cwd` at each `session_start` (the same moment as the guards runner), fixed
  inside that session; renders the core with it, and registers `resources_discover` returning `skills/bcdd` only with the module on. `package.json` `pi.skills` lists `./skills/interface-design` only.
- `extensions/guards/a12.ts`, `settings.ts`, `types.ts`: generic message; home settings `integrations.vault` (a plain tool name,
  `[A-Za-z0-9][A-Za-z0-9._-]{0,39}`) adds `Use <name> to use the credential without seeing it.`; `modules.bcdd` read from the home file
  only; the PATH probe, `vaultOnPath`, the `vault` setting and every `qbit-vault` literal are gone.
- `skills/bcdd/`: the owner's skill with the three D14 changes (see `bcdd-skill-para-revisar.md`).
- `scripts/measure-context.mjs --static --module bcdd`: measures an optional module as on; a module's skill is a row only then.

### 10.3 Decided by Opus, pending owner review (added by the build)

1. **Module records live in `rules/records/`, not `modules/bcdd/`.** The renderer already reads that folder and the edit surfaces named
   it; the skill is `skills/bcdd/` (the owner's instruction), added to the skill paths only with the module on. The dependency test still
   scans a `modules/` folder if one ever exists.
2. **A module variant is a `## module:bcdd` section of the same record**, not a second record, so a rule that changes wording keeps one id,
   one `max` and one place to read. A line that exists only with the module is a record with `needs`.
3. **The module-on core differs from today's in two lines.** A01's variant drops "(possibly none)" after "business rules (RN) at stake"
   and A01-RN's "from the contract if one exists" gains "(contract.md)". The pointer is what makes `contract.md` reachable; the
   deletion pays for it so the core stays under 6,000 bytes with a 120-character rules path (5,986). `test/golden/bcdd-on/` holds the
   module-on renders; `scripts/rules-build.mjs` does not write them (outside this unit's surfaces), so a stale one fails test M2.
4. **Module-off wording**: A01-LEVEL says "shared code, APIs or formats others use" (the module-on line keeps "contracts others use"; the
   test forbids the word "contract" in a core without the module); A10's Extras drops "out of scope, discarded, "A confirmar"" and Next
   drops "else Recorrido"; A02 reads "At Sensitive, an independent verifier probes the code, logged in the task file, and a code reviewer
   runs, unless I switched review off." These are behavior changes for a project without a contract; the eval BCDD-2 is where they are
   checked. The on-demand files `task.md`, `test.md`, `report.md` and the `verify` role body still carry RN/REQ wording; they are not
   always loaded and a worker or a person reads them only on demand.
5. **`rulesAtStake` note**: said once per session (the first declaration that sends a non-empty list), not on every one.
6. **Tool declarations -14 bytes, not -30**: `qbit_declare` says "the rules at stake" and the parameter description is `RN-nn ids; [] for none`;
   `test/tool-schemas-before.json` is updated for the one parameter description. The schema shape is unchanged (a stable declaration).
7. **The `MOD` event is written for every session, also with the module off**, as section 4 says; tests that count events ignore it.
8. **~~The module-on skill listing is `bcdd` with a 157-character description.~~ Superseded by the owner (10.4): the description is the
   original 910-character one.**
9. **The dependency test exempts `extensions/memory/types.ts`**, whose header comment names `qbit-jay`; the file is outside this unit's
   surfaces. Remove the exemption when that comment is edited.
10. **Duplication lint**: `skills/bcdd/` is left out of D5 and D7 (its templates repeat their example on purpose, and it is read only with
    the module on); D9 lints the module-on core, the mode paragraph, `contract.md` and the skill's `SKILL.md` and references against each
    other, ignoring repeats inside the skill's own files.

### 10.4 Owner decisions on the skill note (2026-11-28), verbatim, and what they changed

- Publish: "Sí, publicala".
- Description: "Larga, como la original". `skills/bcdd/SKILL.md` has the original 910-character description again. The module skill
  entry is 921 bytes with the module on (was 157); `moduleSkills.bcdd` is 1,020. The always-loaded total with the module on is 12,913
  (organic) against the old 12,436 bound, which now holds only for the module off; `test/context-budget.test.ts` B14 states both
  (module on: at most 13,050 with the larger full-delegation paragraph). That is the owner's price for the long trigger list.
- Names in the client export: "Sacarlo del resumen al cliente". `exportar.mjs` prints `detalle · AAAA-MM-DD · qué`, with no name (test K7).
- Date: "Sí, cambia la fecha". A detail updates `actualizado` (already the behavior).
- Reviewer findings fixed with it: R3-001, the module is resolved per session in `qbit-core.ts` (test M6, two sessions in one process with a
  `bcdd/` folder made between them), and R3-002, B13's always-true clause.
