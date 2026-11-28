# qbit-ai rules design: all methodologies as one system

Task T2 of `odd/tasks/rules-design.md`, revised for T4, T5 and T7. Written 2026-11-25, revision 4 on 2026-11-26, corrected after `rules-design-checks.md` section 9 on the same day. English.

**Revision 4** (T5, corrected in T7) applies D19-D30 and `design-step.md` to revision 3, in place; sections and numbering stay. Choices that name no D# are `proposed`.
- D28: on a contradiction the qbit-ai rule wins and the user is told; replaces D6's precedence and D15's first point (1, 6, 7 A13, 9, 10, 11.1, 12). The two `protect.*` settings are removed (D29).
- D20: a declaration before the first write, new code rule A14; the harness renders the start line (3, 4.2, 6, 7, 9).
- D26, D27, `design-step.md`: the conditional interface step, new code rule A15 (4.2, 4.5, 6, 7, 8).
- D19: waves of the code rules (6). D21: organic by default, model per role, caps, own runner; the automatic chain is gone (5, 11.3, 12, 13).
- D24: memory is automatic (7 A07, 9, 10). D22, D23, D25: global skills, hooks, `{P}`, first launch (6, 11, 12, 13).
- Loose end 9: the probe appends through `event.systemPromptOptions.appendSystemPrompt`, not `systemPromptOptions.sections` (6, 11, 11.3).
- D29: corrections are read at the start of a task with the decisions; `protect.*` removed; a personal rule wins over a host instruction; the superseded marker confirmed (4.1, 6, 10, 13).
- T7 corrections of the checks of section 9: A14 for the primary session only and on writer launches; `qbit_remember` and the order at close; the declaration frequency defined; no blanket host override in A13; no-quota stop in code; the declaration result carries the recall; the core measured filled; Routine overflow, "unclear" and the conflict search restored; the writer brief names the design system.
- D30, after the second re-check (checks section 10): a request in the owner's own message against a rule gets one plain line naming the rule and the risk, a confirmation, and is then done that once; the host's security policy is the one exception to a personal rule winning over a host instruction (7 A13, 10). The detail test moved to `{R}/contract.md`; how the recall search selects is stated (10).
- 36 rules: core 13, code 17, on-demand 4, personal 2. Section 9 recounted.

**Revision 3** answers section 8 of `rules-design-checks.md` and D14-D16 (revision 2 answered section 7 and D13). Directions marked "proposed" are this document's, not the owner's.
- D14: the three BCDD skill changes are approved, not yet made; stated once (4.1), out of the open points.
- D15 (revision 3; superseded by D28 except its code-guard part): personal rules were to beat text rules; code guards, R42 and R01 yielded only to a named setting (6, 10, A13).
- D16: work touching a business rule is at least Tracked; the Routine-with-rule case is gone (3, 4.5, 9).
- Corrections a-h of checks 8.7: verifier by level; extras guard, detail test and Next in the core; report blocks; mode paragraph; voiding by S#/RN; conflict recall; worker report and unit start; chain.
- Every step of checks 8.2 still GAP or OVERLAP has one deciding rule or an open point; duplicates D1-D5 removed.
- D12.4 quoted correctly; fallback chain in stage 1 (removed in revision 4, D21); review switch named; Pi events listed with their source (11.3).

## 1. Status and how to read

**Design proposal by the assistant, built on owner decisions D1-D30** (`decisions.md`) and `design-step.md`. Nothing here is built. T3 checked revision 2 on paper and T4 revised it; T6 re-checks revision 4.

| Tag | Meaning |
|---|---|
| `D#` | Decided by the owner. Not reopened here. |
| `proposed` | A choice of this document. The owner has not decided it. |
| `to build` | Does not exist in Pi or in the documented harness; qbit-ai must write it. |
| `unverified` | Not confirmed in `docs/reference/`. |
| `[pi §x]`, `[gs §x]`, `[cb §x]`, `[mt §x]`, `[as §x]` | `pi.md`, `gentle-shell.md`, `claude-bridge.md`, `methodologies.md`, `assembly.md`, section x. |
| `[skill]` | The installed `bcdd` skill v0.4.0 (`SKILL.md`, `references/modos.md`, `assets/plantilla-contrato.md`, `scripts/lint.mjs`), read once, read-only, outside this repository. |

**Decided** (the base): the rules, IDs and kinds (D12, `rules-classification.md`: 34; this document adds A14 and A15 as proposed IDs for mechanisms that D20, D26 and D27 decide, so 36); two layers (D5), a small core always loaded (D6; its precedence was reversed by D28); three layers (D8); both modes (D9); one independent reviewer, no lifecycle (D10); complete design, every methodology in stage 1, light form (D11); the seven answers of D12 (extras named afterwards as candidate assumptions; one-line approval for a detail; unclear is Sensitive; client change order contract, log, task; deployment personal; one review switch, no Judgment Day; test-first in the core); **D13: a business rule at stake triggers a verdict per rule by an independent verifier, not the code reviewer, which runs only with technical risk; D14: the three BCDD skill changes are approved, to be made later; D15, second point: "A protection enforced in code (credential paths, destructive commands and the like) is switched off only by an explicit named setting, never by a sentence in the personal file" (its first point was replaced by D28); D16: work touching a business rule is at least Tracked.**

**Decided on 2026-11-26 (revision 4)**, as `decisions.md` records them:

| D# | What it fixes here |
|---|---|
| D19 | Rules become code in three waves; A11 is already met by the probe (6) |
| D20 | Before the first write the model declares in one line what it understood and what it assumed; the harness blocks that write until the declaration exists and shows it; it does not judge it. R02 stays in the core (4.2) |
| D21 | Organic is the default; full delegation by a launcher option; a model per role, configurable; caps on turns and silent minutes, at most 2 workers at once, a worker at a cap stops and reports, nothing continues automatically, "the owner decides"; own runner of five operations (5) |
| D22 | Global skills are listed as they are, with an optional allow-list; how Pi filters the listing is not verified; Claude Code hooks are outside qbit-ai (11) |
| D23, D25 | The personal layer is imported once, by the launcher on its first run, which also creates the qbit-ai home and says when the Pi version is not a tested one; no installer, no bundled tools (11, 12) |
| D24 | Memory is automatic: three types, saved at task close without approval, read by the harness (10) |
| D26, D27 | The interface step is conditional inside stage 2, with a per-project `design/system.md`; the interface guard blocks and is built in wave 1; two directions for a new screen, three when the system is chosen; a project may state it has no design system (4.2) |
| D29 | Corrections are "searched together with the decisions, at the start of a task, for what the task is about to touch"; no setting switches off "people approve" or "read-only unless a change was asked" (the settings for guards in code stay); "A personal rule wins over an instruction of the host agent"; the earlier request is "marked `[superseded by S<n>]` and the new one is added as its own line" (6, 10, 4.1) |
| D28 | "When a personal rule contradicts a qbit-ai rule, the qbit-ai rule applies and the personal rule does not. A personal rule that contradicts nothing applies as written." The user is told which personal rule was set aside and which qbit-ai rule it met; "Nothing is dropped silently." "No personal override of a text rule"; "Unchanged from D15": a protection enforced in code is switched off only by an explicit named setting (6, 7, 10) |

**Proposed** (everything else, including everything in revision 4 that names no D#): the fields, mechanical refusals, display and frequency of the declaration, and its exemption of workers (4.2); `qbit_remember`, its order at close and the trigger of the recall (10); the stop message of the main session without quota (5); the interface step beyond D26 and D27 (`design-step.md` sections 2-9 are not approved); the reviewer's default model; the memory declaration's mechanism and the harness messages; how a contradiction is found; level criteria wording, all line and size limits, how the level and the rules at stake are found, how the mode is selected, the reviewer's method, what each guard checks, the learning thresholds, the host omissions, the stage 1 cut.

Design constraints (S1, S4, S5): complete from the start; the agent always knows what, how, when and with which tool; **a person's attention is the bottleneck, so every output is short, fixed in shape and counted (section 9).**

## 2. The system on one page

One flow replaces ODD, TDD, verification, RDD and BCDD as separate methodologies.

| Stage | Triggered by | Who acts | Code enforces | The person reads or decides |
|---|---|---|---|---|
| 1 Contract | The client or the owner asks for, changes or drops scope; an extra is declared | Owner decides; agent drafts with the `bcdd` skill | A04 reads the file | Impact list; approval (full, or one line for a detail, D12) |
| 2 Task | The owner asks for a change (R01) | Agent | A14 declaration and task-file guard; A04 requirement check; A03 field; A15 interface guard; floor notices; A12 | The declaration, with the start line at Tracked and Sensitive (D20); the interface step when the task has an interface (D26); a question only for a real decision |
| 3 Test | The task has S# or RN to prove | Agent or writer | R21 test lint | Nothing |
| 4 Build | A failing test exists | Agent inline (organic) or writers (full) | R09/R15 admission, R12 backstop, R44 guard, R45, A08 | Nothing |
| 5 Verification | Build done | Writer checks; independent verifier at Sensitive or with a rule at stake; the interface self-check when the task has an interface | Verifier admission (R09) | Nothing; inside the closing report |
| 6 Review | Sensitive, or the owner asks; `review: on` | One independent reviewer | R35 notice if Sensitive closes unreviewed | Inside the closing report |
| 7 Close and delivery | All tasks done | Agent; owner delivers | R44 push guard | Closing report; walkthrough and client message only when asked |
| 8 Learning | Task close; a correction, a conflict | Agent declares what to remember; the harness saves and reads (D24); owner promotes | Close declaration (A07, `to build`); A09 notices marked | `Memory 1` line, only if any; one line in Next at a second repeat |

Code in every stage: A06 ask tool, A09 notice marking, A11 stable prefix, A12 credential paths, R45 workers get no core. Stage 2 gains the conditional interface step (4.2), stage 5 its self-check (4.5), and the task file header `Interface:`.

| Old methodology | Now |
|---|---|
| BCDD and Working Agreement rules 1-3 | Stage 1; A04 and A02 carry rules 1 and 2; rule 3 is stage 1's order; rule 5 is R42 |
| ODD: authorize, explore, classify, track, hand off | Stages 2 and 4 |
| ODD: close; TDD; Verification; RDD | Stage 7; stage 3 (R19); stage 5 (R32, R25); stage 6 (R35), one reviewer (D10) |
| Delegation, organic and full | Stage 4 and section 5 (D9) |
| Memory and learning | Stage 8 and section 10 |

## 3. Level and rules at stake (A01, A02)

**Two facts, decided in one step before the first write (D13, proposed form).** They cannot disagree: both are fields of one declaration (A14, 4.2), from which the harness renders one start line with both values at Tracked and Sensitive (Routine has none), and a non-empty list sets the floor of the level.

1. **Level**: Routine, Tracked or Sensitive. It measures technical risk and the need for a record.
2. **Rules at stake**: the list of business rules (RN) this change touches. It may be empty. It measures business risk. **A non-empty list makes the work at least Tracked, however small (D16)**: it has a task file that names the rule.

**Level criteria (proposed wording; the three values and "unclear is Sensitive" are D12).**

| Value | Criteria |
|---|---|
| Routine | Understood in one bounded read batch; reversible; resumable from the request and the diff; none of the Sensitive items; **no rule at stake**. **Documentation-only work (files no program reads) is Routine, with or without a test. Ordinary untested code is Routine when a failure would be visible** |
| Tracked | Not Routine only because it **touches a business rule (D16)**, **adds behavior a person can see (a feature)** or cannot be resumed from request and diff: several sessions, an external wait, separate deliverables, requirements too long to survive compaction. No Sensitive item |
| Sensitive | Any of: stored data rewritten or deleted, format changes, unvalidated writes; security, credentials, permissions; shared code or contracts others use (including unrequested behavior that shares the changed code); concurrency; installers, release, CI, deploy, dependencies; **a regression that neither a test nor a visible failure would reveal** (silent failure in code others or stored data depend on). **Unclear after one bounded look: Sensitive (D12.3)**: "unclear" means the agent cannot say which items apply, never that the work is merely large |

A business rule at stake is **not** a Sensitive item (D13); it is a Tracked item (D16). Tracked is reachable by any feature and by any multi-session work; this design's own document tasks (no program reads them) are Routine unless they span sessions, then Tracked.

**How the agent finds the rules at stake (proposed).** If a contract exists (a Markdown with `bcdd: 1` in the frontmatter, found as the skill finds it [skill]), the agent does **one bounded read of section 3 (rules) and section 4 (requirements)**, 12 rules or fewer by the skill's own lint warning, and names the RN that the REQ cited in the request lists in its `Reglas` column or whose text the change touches. This happens for every request that writes, bug fixes and uncited features included, so no task skips it. The result is a list of IDs or `none`. An index contract (modules) costs one more read: the module file the request concerns. No contract: `none` and no check (A04). A new feature that matches no approved REQ: stop and offer the contract first (Working Agreement rule 1).

**What the agent cannot be forced to do (honest limit).** Code reads only what a request cites: it can notice that a cited REQ lists RNs, never that the change touches an RN nobody cited. The independent verifier is the second look (it reads the contract rule list again). This is open point 11.

**Who computes it.** The agent, in the declaration (A14), before the first write. It raises the level on new facts, never lowers it. The owner may state a level. Code supplies floors and only notifies (proposed):

| Floor signal | Where read | Effect |
|---|---|---|
| Path in the A12 credential list | `tool_call` [gs §3.2 item 4] | Blocked, any level |
| Path under migrations, CI, deploy, dependency manifests, auth | `tool_call` on write/edit | Notice: "paths look Sensitive: set the level or say why not" |
| Task cites an REQ whose `Reglas` column is non-empty | Contract reader, `to build` | Notice: "rules at stake: name them" |

**Recorded** in the task file header (`Level:`, `Rules at stake:`, `Interface:`). Routine has no file and, by D16, never has a rule at stake: its declaration is one line and no start line is rendered.

**What each combination triggers.**

| | Tracking | Tests | Independent verifier | Code reviewer |
|---|---|---|---|---|
| Routine (no rule at stake) | None | Test-first if a runnable test exists | No; writer check + spot check | Only if asked |
| Tracked | Task file, unit commits; verdicts logged there | Test-first; one test named after each RN at stake | **Only with rules at stake: a verdict per RN** | Only if asked |
| Sensitive | Task file, unit commits; verdicts logged there | Test-first; one test per RN at stake | Yes: technical probes, plus a verdict per RN when rules are at stake | Yes, unless switched off |

## 4. The stages in detail

### 4.1 Contract (BCDD)

1. The owner brings client material or states a change. The agent runs `bcdd` Actualizar and shows the impact list before writing [skill: Actualizar 3].
2. Approval: **new or changed requirement: the full approval; a detail inside an approved requirement: one line from the owner, noted in Cambios (D12.2).** The agent proposes a change as a detail only when it touches no RN text, no "Listo cuando" and no state (the test is in `{R}/contract.md`, which A01 points to; proposed, moved out of the core for its budget); the owner's one line makes it one.
3. Only requirements whose row `Estado` is Acordado, or Vigente when cited for context, are built [skill: contract section 7].

**What the skill does today, which decides how A04 must read it [skill]:**

| Skill behavior | Consequence for the design |
|---|---|
| Actualizar always writes `estado: borrador`, empties `aprobado_equipo` and `aprobado_cliente`, and adds `version` +1 (step 4); Aprobar repeats "any later change returns everything to draft" | If A04 required a file in `aprobado`, every detail change would block the build, against D12.2 |
| Row `Estado` (Acordado, Vigente, A confirmar, Descartado) survives an update; only Aprobar changes it, on a person's word | **A04 reads the rows, not the file's `estado`** |
| Construir: "if it is in `borrador`, say so and ask confirmation" | The confirmation **is** the one-line approval of D12.2; it is not a block |
| The linter (`lint.mjs`) accepts English or Spanish state words, warns when a `borrador` keeps approvals, requires a Cambios entry for the current version, caps rules at 12 | A04's parser accepts both word sets and uses no other check |
| Hard rule 5: the skill writes only in the contract folder, never in `odd/`; hard rule 6: people approve | The task file and the Log are written by the agent, never by the skill |

**A04, exactly (proposed; contract reader `to build`).** It reads: frontmatter `version` and `estado`; the section 3 table (ID, Estado); the section 4 table (ID, Estado, Reglas). It fires on two events:

| Event | Check | Effect |
|---|---|---|
| A `tool_call` creates `odd/tasks/<f>.md` | Every REQ in `Requirement:` exists and is Acordado (or Vigente); every RN exists and is not Descartada; `Exempt:` passes; no contract: no check; file `estado: borrador`: notice only ("ask the owner for one line") | Block, pointing to `bcdd`; or a notice |
| **Reopen:** a write to an existing task file that adds a Log line "client change" or turns a closed task open, **or** any write/launch while the header `Contract: v<n>` differs from the contract's current `version` | The Log line must cite a contract version higher than the last recorded one (this forces the contract first, D12.4); every cited REQ is re-read | Until the header says `Contract: v<current>` after the agent re-checked, writes outside `odd/` and `bcdd/` and writer launches for that task are blocked |

No contract exists or it cannot be parsed: A04 says so in one notice and stops checking; it never blocks on its own failure.

**Client change mid-feature (D12.4, proposed steps).**

1. **Stop or steer** the running writers whose `Spec:` S# or RN the change touches: `subagent_cancel` keeps the session path so work resumes later (A08); writers on unaffected units continue.
2. The contract (Actualizar, impact list, approval).
3. A Log line in the task file, verbatim, dated, citing the new contract version.
4. **S# are never edited.** The affected S# gets only the marker `[superseded by S<n>]`; the client's words become a new `S<n>` line, verbatim. D12.4 gives the order (contract, log entry, task reopens); the marker is confirmed by D29. The affected Tasks reopen.
5. **Earlier checks of the changed spec are void.** One rule for verifier and reviewer alike: a result counts only when its Log line is dated after the last client-change line that touches its S# or RN (the client-change line lists them; R35 reads the same rule). A touched Task reopens, so its verifier runs again. The requirement check (A04 reopen) re-runs, and the rules at stake are read again (section 3).

**Three changes to the BCDD skill: approved, not yet made (D14, to be made later, not part of this design).**

1. `modos.md` Actualizar and Aprobar: a **detail path** that keeps `estado`, both approvals and `version`, and adds one line `- detalle · [name] · [date] · [what]` under the current version in Cambios; "any later change returns everything to draft" becomes "any change that is not a detail".
2. `lint.mjs`: accept `detalle` lines in Cambios.
3. `modos.md` Construir: record in Cambios the confirmation asked for a `borrador` contract when it concerns a detail.

Until they exist (degraded behavior, kept): every update sends the file to `borrador`, A04 still passes on the rows, and the agent asks the one line each time.

Rules: R48 (on-demand), A04 (code), R42 (core). Artifacts: the contract file, the impact list. Exit: the REQ is Acordado, or the one-line approval is recorded.

### 4.2 Task (ODD: authorize, classify, track)

1. **Authorize** (R01): a question, review, audit or plan writes nothing. Ambiguous intent: one question (R02), then stay read-only.
2. **Explore only to decide** (R08): past 3 lookups or 40,000 bytes a notice offers one read-only explorer.
3. **Declare** (A14, below; classification of section 3): understood, assumed, level, rules at stake, interface, task file, in one call.
4. **Check the requirement** (A04): no approved REQ for a new feature, and no exemption: stop, offer the contract first.
5. **Track** (R13), Tracked and Sensitive: create the task file before the first write; the start line, rendered by the harness from the declaration, is the only announcement.

**Task-document format (R14, A03).** On-demand file `{R}/task.md`:

```
# <feature>
Objective: <one line>
Requirement: REQ-nn[, RN-nn]        or   Exempt: bug fix | refactor | internal technical - <reason>
Level: Tracked | Sensitive - <reason>        Rules at stake: RN-nn, ... | none
Interface: none | existing screen | new screen
Contract: v<n>         Branch: <name> | none (not a git repository)         Test runner: <command or none>
Data change: backup <path> | dry run <result> | rollback <how>        (only when stored data is rewritten)
## Specs
S1 "<the owner's exact words>" [RN-nn]
S4 "<client words>" supersedes S1          S1 [superseded by S4]
## Tasks
T1 S1 [RN-nn] <route> <pending|active|blocked|done|dropped> <evidence: RED/GREEN, commit or file list>
## Assumptions
A1 not defined: <X>; the system does <Y>
## Log
L1 <original request, verbatim>
L2 <date> client change, contract v<n>, touches S<n>/RN-nn: <verbatim>
L3 <date> verified: RN-nn met|unmet|out of scope|not checked ...; reviewed: <result line>
L4 <date> start T<k>        L5 <date> cut off at T<k>: touched <files>; state unknown
```

S# are the owner's or the client's words and are never edited; the only change allowed is the `superseded` marker. An extra is never an S#: it goes under Assumptions (D12.1). Hand-off is by reference: `Spec: odd/tasks/<feature>.md, T2, S1` (R15). The file is the only record: no mirror, no todo copy (R16, R18 dropped). Resume: read the task file, then the memory the harness sends (A07, R17). The agent writes the `start T<k>` line before it launches a writer.

**Declaration (A14, wave 1; D20 decides the mechanism, the rest is proposed).** Tool `qbit_declare` (`to build`) with these fields: understood, assumed (or nothing), level, rules at stake, interface (none, existing screen, new screen), task file (required when the level is not Routine); and a reason for the level, which the start line needs and no other field supplies (proposed). A `tool_call` guard refuses the first `write` or `edit` of a task until a declaration exists (D20: "the harness blocks that first write until the declaration exists, and shows it to the user"). **"First write of a task", made mechanical (proposed; the harness cannot see task boundaries):** a declaration is required for the first write after a user message, except when an earlier declaration in this session named a task file that still exists and is not closed; then it stays valid and nothing is asked. **Workers (proposed):** the guard belongs to the primary session. A worker is a separate `pi` process with no user message and no core, so it is exempt by the same child marker as R45 (A14 does not load there); its writes are bounded by its edit surfaces, not by a declaration. In full delegation the main agent therefore declares before the first writer launch: the guard also sits on `subagent_run` for a writer. **Recall:** the tool result of `qbit_declare` carries the memory recall, capped (10). **Shown:** one line `Understood: ... Assumed: ...`; `Interface: ...` when not none; at Tracked and Sensitive a last line, the start line `Level <v> | RN <ids or none> | <reason>`, which the harness now renders so the agent no longer prints it. **The harness does not judge the text (D20).** It refuses four mechanical cases:

| Refused when | Why |
|---|---|
| Rules at stake are listed and the level is Routine | D16 |
| Interface is `new screen` and the level is Routine | A new screen adds behavior a person can see (Tracked, 3) |
| The level is Tracked or Sensitive, the named task file is missing and a write outside `odd/` is tried | The task-file guard of D19 wave 1 (R13) |
| The level is Tracked or Sensitive and the reason is empty | The start line would end with nothing |

When the declaration names an existing task file, the guard copies the level and the rules at stake from its header and the model may only raise them ("never lower", proposed). An existing-screen change is Routine or Tracked by the ordinary criteria of section 3; only `new screen` is refused at Routine.

**Limits, stated plainly:** the model still chooses the level; a write by `bash` is unseen; even with the rule above, a follow-up that starts a new task costs a declaration (open point 20, with the trial of task d on Haiku 5.5 that D20 requires).

**Interface step (D26, D27; detail in `design-step.md`, not copied here).** Conditional, inside stage 2, after the task file exists and before stage 3. An interface task is one that changes what a person sees or operates in a graphical interface; the declaration's `Interface:` field says so and the harness does not judge it. A05 has one row for it (section 7). A new screen is "a view a person reaches as its own place, which does not exist yet"; that definition goes in the description line of the skill, which is always listed, because the core only names the values (proposed). When the system is chosen in the same task, its direction files are the directions for the screen: no second round (proposed). Decided: `design/system.md` is the project's design system, written once; directions are HTML files only for a new screen, two by default, three when the system itself is chosen, loading only the fonts and libraries named in the system; libraries are checked against a live source; prototypes are looked at with Playwright, no canvas; the guard **blocks** the first write of interface code while `design/system.md` does not exist, one line by the owner in the file stating there is none lets it pass; it is built in wave 1 (D26, D27). Proposed (`design-step.md`, not yet read by the owner): the guard's trigger by file extension, the fixed sections of `design/system.md`, the text of the on-demand skill `interface-design`, the self-check after building (4.5), the trial round (open point 21). The guard is rule A15 (code); the skill and the `design-system.md` template carry the text. **Writers (proposed):** in an interface task the writer's brief names `design/system.md` and the path of the `interface-design` skill; the admission check (R09, R15) refuses a writer launch for a task declared with an interface value other than none when the brief does not name the file; the A15 path guard applies to worker processes too (it needs no declaration). Nothing is built.

Rules: R01, R02, R08, R13, R14, R15, R17, A01-A04, A14, A15. Exit: file exists with `Level:`, `Rules at stake:` and `Requirement:` or `Exempt:` filled; or the work is Routine.

### 4.3 Test (TDD)

1. For each S# and each RN at stake, one failing test, named after the RN. Watch it fail (RED).
2. One test per existing command that shares the changed code, proving its old behavior. The differential method (a copy of the base in scratch, never `git stash`) is in `{R}/test.md`, loaded by the pointer in R19 (R20).
3. Scratch lives outside the worktree and is never deleted by a worker (R21).
4. Known environmental failures are reported, not hidden (R33 merged).

Rules: R19 (core), R21 (code). No runnable test or no clear outcome: say why, run the nearest check, never invent a runner. Exit: RED observed and written on the Tasks line, or the exception stated.

### 4.4 Build (ODD: implement)

1. Make the test pass (GREEN), then refactor. A task is checked off only after its outcome and checks were observed.
2. Who writes depends on the mode (section 5). Writers get edit surfaces and a `Spec:` line (R09, R15).
3. Commit per unit on the feature branch at Tracked and Sensitive (R13, a git repository only; section 11.2); never at Routine unless asked; push, PR, merge are the owner's (R44, R42). A line count after a commit is a notice.
4. Anything built beyond the approved requirement goes to Assumptions as "not defined: X; the system does Y". **An extra never includes anything the contract lists as out of scope, discarded or "A confirmar", and never changes an agreed rule: those are scope changes, so stop and ask (D12.1).**
5. The source contradicts a rule or a "Listo cuando": stop and ask (A06, A13).
6. **A data rewrite** (stored data rewritten or deleted) does not run until the task file holds a `Data change:` line with a backup or export (a path), a dry run (what it would change, nothing written) and a named rollback (a command or the restore of that backup). R26 yields: this is a real decision point.

| What code can do (R44, proposed) | What it cannot do |
|---|---|
| Recognize known data commands (database clients with update or delete, migration tools, recursive deletes) and ask `ctx.ui.confirm`, showing the three `Data change:` fields; refuse if the line is missing or the backup path does not exist | See what a script it does not recognize writes (`node fix.js`); judge that a backup restores or that a dry run is faithful |
| When `Data change:` exists, confirm the first `bash` command that is not a recognized read or test command | See writes done through `bash` in other tasks |

For what code cannot see, the verifier does the check: it restores the backup into scratch and compares counts, or says it did not (proposed). Rules: R09, R12, R15, R44, R45, A08, A12. Exit: all tests GREEN; the focused test and the suite each run once.

### 4.5 Verification

| When | Check |
|---|---|
| Every level | The writer runs the focused test and suite; the parent re-runs one reported command (R25) |
| Sensitive: technical probes. Any rule at stake (D13; at least Tracked, D16): a verdict per RN | Also one independent read-only verifier (R32), launched after build |
| An interface task (proposed, `design-step.md` section 7; text in the skill `interface-design`) | The agent that built the screen (the writer in full delegation, the main agent in organic; one owner, not both) lists the colors, font families and components the changed files use and compares them with `design/system.md` (a value outside it is fixed or raised to the owner, never added silently); screenshots at 1440 and 390 px wide read against the chosen direction; the floor: visible focus, WCAG AA contrast, reduced motion, empty and error states, no input lost on an error. What could not run goes in Not checked |

Verifier method (R32, in the child's agent body): reads the whole task file including Log (there is always one: Routine has no rule at stake); **reads the contract's rule list again** and quotes each RN; own probes (positive, negative, boundary); returns **a verdict per S# and per RN: met, unmet, out of scope, not checked**, which the agent logs as an L3 line (D16); "not checked" counts as unmet; does not re-run the writer's suite; returns durable probes as tests. Correction bound: one batch fixing every blocker, one recheck of those; still open: the unit is `partial`. The verifier is the only part that runs for a rule at stake without technical risk; the reviewer does not. Rules: R25, R32, A02, A08.

### 4.6 Review (RDD, reduced)

1. Runs at Sensitive, or on the owner's request at any level. **One setting switches it off, `review: off` in the qbit-ai config, `on` by default (D12.6).** A rule at stake alone never starts it (D13). Judgment Day is not in version 1.
2. One independent read-only reviewer receives the change since the base (R41) and applies four questions in one pass (proposed): could it lose or expose data; can it fail where nobody sees; can a person read and change it; does it alter behavior used elsewhere that nobody mentioned.
3. Output: findings marked blocker or advisory, at most 5. The agent folds them into the Review block. No consent envelope, forecast, stop codes or tokens (D10).
4. A review never authorizes delivery (R42). Sensitive work that closes unreviewed with review on: one notice (R35). R35 counts only a result logged after the last client-change line that touches its S# or RN (4.1).

### 4.7 Close and delivery

1. **Closing report** in the fixed shape (A10, section 9), written after `qbit_remember` (section 10): the `Memory` line repeats what the tool returned.
2. **Extras** are candidate assumptions (D12.1). The owner may declare one (then `bcdd` Actualizar records it) or ignore it.
3. **Walkthrough** (Recorrido) and **client message** (Compartir) are `bcdd` modes run when the owner asks; Next offers one of them only when nothing else remains (A10).
4. **Deployment is not a step (D12.5).** On request the agent reads the owner's delivery rule from the personal layer. Nothing in qbit-ai names a host (D5).
5. Task file: status done, final Log line.

Exit: report delivered; nothing is marked delivered by the agent (R42).

### 4.8 Learning

A07 and A13, section 10. Exit: an entry saved, or nothing to save.

## 5. The two working modes (D9, D21)

**Organic is the default; full delegation is chosen with a launcher option (D21).** One rule set. **The core text differs in one paragraph; the code differs in two settings: the write-path guard and the Routine admission.** Everything else is shared.

| | Organic | Full delegation |
|---|---|---|
| Who writes code | The main agent, for understood work | Writers only |
| Main agent's `write` and `edit` | Active, no path limit | **Active, with a path guard** (below) |
| Writer admission (R09) | Edit surfaces plus a `Spec:` line to an existing task file, or the context backstop, or 2+ writers with disjoint surfaces | Edit surfaces plus a `Spec:` line, or `Level: Routine` with a self-contained task of at most 2,000 bytes (proposed) |
| Work under about 100 lines | Inline | Delegated |
| Mode switch mid-session | n/a | Not allowed (A11) |

**How the harness tells a document from code (finding 1, proposed).** Pi's `setActiveTools` removes a tool for everyone and would also stop the main agent from writing the task file, which R15 needs before a writer can launch [gs §3.3]. So both tools stay active and a `tool_call` guard decides by **path**:

- Allowed for the main agent in full delegation: a real path (symlinks and `..` resolved) inside `<project>/odd/` or `<project>/bcdd/` with the extension `.md`, plus the exact contract file wherever `bcdd: 1` found it (for example `docs/bcdd/contrato.md`, never its whole folder).
- Everything else is blocked with "full delegation: give this to a writer (edit surfaces plus a Spec line)".
- The test is the location and the extension, not the content, so a document outside those folders (a README) goes to a writer. A code file under `odd/` is blocked by the extension.
- **Limit, stated plainly:** the guards are no sandbox [gs §3.3]. A write by `bash` (`>`, `tee`, `sed -i`) is not seen; in full delegation the guard adds a notice for those words. The mode paragraph asks the agent not to.

Mode paragraphs, one injected (A11):

```
Mode: organic. Do understood work yourself; delegate in the rows marked (D) and when a harness notice tells you to.
```
```
Mode: full delegation. Write documents under odd/ and bcdd/ only, never code. Read to answer me and to write instructions, within the R08 count. Give code to writers: edit surfaces plus a Spec line, or Level: Routine and a self-contained task.
```

**The main agent in full delegation reads to answer a question and to write instructions** (finding 11); it does not write code. **R08 counts in both modes**: past the threshold the notice says "decide now, or use one explorer", and the A05 row names no number. **How the mode is selected:** organic when none is given, full delegation with a launcher option (D21); proposed: the option may also be a `mode` key in qbit-ai's config in its home (D3), read at `session_start` and fixed for the session.

**Models, caps and runner (D21; numbers and the reviewer's model proposed).**

| Item | Decision |
|---|---|
| Model per role | Configurable, with a default per role: strong for the main agent and the verifier, medium for the writer, small for the explorer. The reviewer: strong (proposed; D21 names no model for it) |
| Caps | Each worker has a cap on turns and on silent minutes; at most 2 workers run at once. The values are settings; the initial numbers are estimates to adjust with trials, and none is chosen here |
| A worker at a cap | It stops and reports. Nothing retries or continues it automatically; the owner decides, then the same session is continued (A08) |
| Runner | qbit-ai's own, five operations: run, continue, status, result, cancel. Each worker is a separate `pi` process. gentle-shell's runner is not reused |

**What a delegated agent receives** (D21): the task, the `Spec:` line pointing to the task file, its allowed edit surfaces and its role body; proposed beyond that [gs §5.3]: skill paths, exactly the tools it needs, the project context files. **Never the core, the level rules or the mode paragraph (R45).** **The writer's report** has a fixed shape and a cap of 2,000 bytes (proposed; gentle caps 16,384 [gs §5.4]): Result, Not checked, **Extras (what it added that was not asked, or none)**, files touched. The main agent copies the Extras into its own Extras block and Assumptions (D12.1); it reads no source for that.

**Cut-offs and quota (finding 8; D21).** The automatic fallback chain of revision 3 is removed for workers (D21: "nothing retries or continues it automatically") and, as proposed, for the main session. Every cut-off is one question.

| Case | Action |
|---|---|
| A worker is at a cap or cut off for any cause, including the provider's quota | It stops and reports (D21). **One question** in the A06 shape with a recommendation: continue the same session, switch to a model the owner names, or stop here. After the owner's answer the same session is continued (A08) with "continue where it stopped; do not repeat completed steps". The question is asked by the main agent and is not counted in the message caps of A10 (proposed) |
| The main session hits the provider's quota or an error (proposed) | **Limit, stated plainly:** a model with no quota cannot ask. The extension shows a fixed message in code, with no model call: what stopped, the last Log line of the task file, how to resume (restart; the task file resumes it). Nothing is asked and nothing continues by itself |
| Worker with no session path (proposed, from revision 3) | Restart from the Log, after the owner's answer and the file check below |

**Half-written files.** Before any continue, restart or stop, the agent lists what the unit touched: `git diff --stat` since the unit began, or, with no git, the unit's edit surfaces with a modification time after the unit's `start T<k>` Log line (at Routine, after the start time the agent wrote in the writer's brief). The list is a Log line `cut off at T<k>: touched <files>; state unknown`; Routine has no file, so the list goes in Not checked. The continue prompt names those files and tells the worker to re-read them first; a file never finished leaves the unit `partial`. Code rejects a fresh launch of a unit with a continuable task (A08).

**Keeping the main agent's prompt and turn count small** (the problem measured in D9):

| Lever | Detail |
|---|---|
| Small prefix | Core about 6 KB plus a 0.3 KB paragraph, against gentle's 22,210-24,503 B prompt [gs §4.5] |
| Cache | Prefix byte-identical every turn and session (A11) |
| Few turns (a target) | Read task file; launch every writer in one message; read reports; verify; close: about 5 turns per feature |
| Small reports | At most 2,000 bytes; the main agent reads no source files except to answer or to instruct |

**Cost risk, stated plainly.** The only published measurement: full delegation took 3.4-3.9 times bare Pi's wall time against 1.2 for organic, and cost $0.58-0.66 a run against about $0.10, the main agent about 90% of it [D9]. One small fixture; **nothing is measured for qbit-ai.** Organic is the default (D21); proposed use of full delegation: Tracked and Sensitive features; measure the first sessions.

## 6. The rule set

36 rules: core 13, code 17, on-demand 4, personal 2. The 34 of D12 (IDs as in `rules-classification.md`) plus A14 and A15, proposed IDs for the mechanisms of D20 and D26-D27. Pi events are in `pi.md` §3.1 unless cited otherwise. Nothing below is built. **D15 (second point, stands): every code rule has a setting `guards.<ID>: on | off` in the qbit-ai config (default on); a protection enforced in code is switched off by its setting only, never by prose in a personal file. No setting lifts a text rule (D28).** Revision 3's two `protect.*` settings are removed (D29).

**Core (13): always loaded by `before_agent_start` (A11), primary session only (R45).**

| ID | Rule |
|---|---|
| R01 | Read-only unless a change is asked |
| R02 | Ask only a real decision; batch independent ones |
| R13 | Task file and unit commits at Tracked and Sensitive |
| R19 | Test first |
| R25 | Close honestly; spot-check a worker's report |
| R26 | Authorized work continues |
| R42 | People approve; harness notices approve nothing |
| A01 | Declaration before the first write: level, rules at stake, interface |
| A02 | A rule at stake: verdict per rule |
| A05 | Situation, action, tool table |
| A07 | Automatic memory: what is saved, at close |
| A10 | Fixed output shapes and limits |
| A13 | Same-layer contradictions asked; a personal rule against a qbit-ai rule set aside |

**Code (17).**

| ID | Rule | Event | Condition checked |
|---|---|---|---|
| R08 | Explore only to decide | `tool_call` counts, `tool_result` notice | More than 3 discovery lookups or 40,000 bytes in one request; advisory [gs §3.3] |
| R09 | Writer admission, edit surfaces, parallel writers, **full-delegation path guard** | `tool_call` on `subagent_run` (`to build`), on `write`/`edit` | Narrow `## Allowed edit surfaces`; mode rule of section 5; overlap rejected; verifier launches at Sensitive or with rules at stake, reviewer at Sensitive or on request; in full delegation the main agent's writes only under `odd/`, `bcdd/` (section 5); a writer launch needs a declaration by the main agent first (A14) |
| R12 | Context backstop delegates next unit | `tool_result`, `ctx.getContextUsage()` | At or above min(150,000 tokens, 15% of window): one notice [gs §3.3] |
| R15 | Hand off by reference | `tool_call` on `subagent_run` | `Spec:` names an existing regular file; for a task declared with an interface value other than none, the brief also names `design/system.md` and the `interface-design` skill path, else the launch is refused (proposed) |
| R21 | Scratch outside worktree, test lint | `tool_call` on `write`/`edit` | A test reading git history at a literal commit id or setting `TMPDIR` in the worktree is blocked; content written by `bash` is not seen [gs §3.2 item 6] |
| R35 | Review only when due or asked; switch | `agent_before_settle` (one continuation) | A run wrote files, `Level: Sensitive`, `review: on`, no reviewer result logged after the last client-change line that touches its S# or RN: one notice. The memory continuation (A07) comes first; the R35 notice goes in the same continuation (proposed) |
| R44 | Commit authority; destructive and data guard | `tool_call` on `bash`; `tool_result` | Hard denies and data-loss confirmations [gs §3.3]; data rewrite check (4.4); `git commit` allowed with a Tracked or Sensitive task file on a non-default branch, else `ctx.ui.confirm`; push, rebase, publish confirm; not a git repository: section 11.2 |
| R45 | Orchestrator rules not for workers | `before_agent_start` | Child marker set: no core; the same marker exempts the process from A14 [gs §3.1, §5.3] |
| A03 | Task file names the REQ or RN | `tool_result` after `write`/`edit` of `odd/tasks/*.md` | Neither `Requirement:` nor `Exempt:` filled; `Rules at stake:` missing: notice |
| A04 | An approved requirement before a feature | `tool_call` creating or reopening `odd/tasks/<f>.md` | What it reads and when it fires: section 4.1. Contract reader `to build` |
| A06 | Question format | Tool `qbit_ask` (`to build`) | Parameters require `recommendation` and a `consequence` per option |
| A08 | Resume a cut-off worker | `tool_call` on `subagent_run` | A finished task with a session path exists for the same unit: reject, say "continue" |
| A09 | Notices marked as the harness | `pi.sendMessage`, `tool_result` | Every notice starts `[qbit-ai harness notice - not from the user]`; a test fails otherwise |
| A11 | Stable prefix | `before_agent_start`, appending through `event.systemPromptOptions.appendSystemPrompt` (the probe, `extensions/qbit-core-lib.ts:65-69`; not `systemPromptOptions.sections`, which revision 3 named in error) | Byte-identical across turns and sessions; no dates, levels, task names or memory lists (preferences travel as a message, D24); a test asserts it |
| A12 | Credential paths | `tool_call`, first, all modes | Listed paths blocked for read, write, edit, grep, find, ls and shell words [gs §3.2 item 4] |
| A14 | Declaration before the first write (D20); task-file guard (R13, D19) | Tool `qbit_declare` (`to build`); `tool_call` on `write`/`edit` | Primary session only (workers are exempt by the child marker of R45); on `subagent_run` for a writer too. Refuses the first write of a task until a declaration exists (frequency rule in 4.2); refuses rules at stake with Routine, `new screen` with Routine, a missing task file at Tracked or Sensitive for a write outside `odd/`, and an empty reason at Tracked or Sensitive (4.2); copies level and rules at stake from the task file header; renders the start line; the result carries the memory recall (10); does not judge the text |
| A15 | Interface guard (D26, D27) | `tool_call` on `write`/`edit` | A path with an interface extension (`.tsx`, `.jsx`, `.vue`, `.svelte`, `.astro`, `.html`, `.css`, `.scss`; the list is a project setting, proposed) while `design/system.md` does not exist and does not state "none": refused; `design/` and test files excluded; does not read the declaration; applies to worker processes too; a write by `bash` is unseen (`design-step.md` section 5) |

**Waves (D19).** The code rules are built in this order; nothing is built yet.

| Wave | Rules | Why |
|---|---|---|
| 1 | A03, A04, R44, A12, the R13 task-file guard (inside A14), A14, A15 | The task-file guard failed in 0 of 2 runs on Haiku 5.5 as text alone; R44 and A12 prevent damage that cannot be undone; A15 shares the first-write hook (D27). The recall in the result of A14 arrives with the memory hooks of wave 2 |
| 2 | R08, R09, R12, R15, R45, A08; the memory hooks of A07 (`qbit_remember`, the close continuation, the reads; proposed) | Delegation guards, specified together with full delegation (D9) |
| 3 | R21, R35, A06, A09 | Form and comfort; no trial failed because of them. Until A09 and A06 exist, the prefix of notices rests on R42's sentence and `qbit_ask` on text (D19 fixes the wave; this is the cost) |
| Met | A11 | The probe's deterministic injection already does it |

**On-demand (4).** R14 task format (pointer in R13); R17 resume order (A05 row "Resuming"); R32 verifier method (the verifier child's body only); R48 BCDD hard rules (the `bcdd` skill body; Pi lists name and description and the model reads the body when the trigger fits [pi §3.2]). R19's annex is `{R}/test.md`, pointed to by R19. **On-demand files that are not rules (proposed):** `{R}/contract.md` (how to read the contract for the RN at stake, and the detail test: no RN text, no "Listo cuando", no state change; method moved out of A01 to keep the core inside its budget) and `{R}/report.md` (the formats of the report blocks and of a question; moved out of A10); the skill `interface-design` and the `design-system.md` template, which carry the text of A15. They are files, not rules: the rule count stays 36.

**Personal (2).** R47 (Working Agreement rule 4, cost rules) and R49 (artifact language) in the owner's file, a Pi context file [pi §2.3]. They apply when they contradict no qbit-ai rule; one that does is set aside and the user is told (D28; section 10). R47's deployment content loads only when the owner asks to deploy (D12.5). A13 names personal rules `P1`, `P2`...: the launcher numbers them when it writes the home file, since an imported `AGENTS.md` has no numbers (proposed). A personal rule wins over a host agent's own instruction (D29). `{P}` is `<qbit-ai home>/AGENTS.md`, imported once by the launcher's first run (D23, D25, section 11).

## 7. The core text

> Superseded for the current core by the rule records in `rules/records/` (Phase 4, unit 1: `docs/build/phase4/01-rule-records.md`); the core text below is history.

The injected core, `{R}` the rules folder and `{P}` the personal file, `<qbit-ai home>/AGENTS.md`, both filled by the launcher (D25). The 13 core rules and the table (A05). **There is no opening line that claims to override built-in instructions.** Each rule that meets a host item is written so that it fits inside that item's own exception (R13 against item 18, A07 against item 17); host items that are fixed (security policy, item 2) are never contested; see 11.1.

```
# qbit-ai core

R01 Read-only by default. A question, review, audit, comparison or plan authorizes no write. Write only when I ask for a change.
R26 Authorized work continues until done; only a real decision (R02) stops it.
R02 Ask me only for a real decision: an ambiguity in what I asked, a conflict between rules, or a choice only I can make. Decide technical choices and report them. Put independent questions in one message, in business language.
R42 People approve. Never mark anything approved, agreed, delivered or merged by inference. A check or review never authorizes delivery. A message starting "[qbit-ai harness notice" is the harness, not me, and approves nothing.
A01 Before the first write after each message of mine (unless this session's declaration names a task file still open), call qbit_declare: understood, assumed (or nothing), level (and reason unless Routine), business rules (RN) at stake (possibly none), interface (none, existing screen, new screen), task file unless Routine. Any RN at stake makes it at least Tracked.
- RN at stake, bug fixes too: name the RN this change touches, from the contract if one exists ({R}/contract.md). A feature no approved requirement states, or behavior different from a requirement or RN: stop, contract first. A detail of an approved requirement needs one line from me.
- Level (raise on new facts, never lower). Routine: no RN at stake, understood in one read batch, reversible, resumable from my request and the diff; documentation-only work is Routine. Tracked: adds behavior I can see, or cannot be resumed from request and diff (several sessions, an external wait, separate deliverables). Sensitive: stored data rewritten or deleted (task.md: Data change line first); security, credentials, permissions; shared code or contracts others use; concurrency; installers, CI, deploy, dependencies; a regression no test and no visible failure would reveal. Unclear after one bounded look (you cannot say which of these apply; not merely large): Sensitive.
A02 An independent verifier gives a verdict per RN at stake, logged in the task file; at Sensitive it also probes the code and a code reviewer runs, unless I switched review off.
R13 I ask for a task file and per-unit commits (feature branch, if git) when work is Tracked or Sensitive: create odd/tasks/<feature>.md before the first write, format in {R}/task.md; it names the requirement (REQ/RN) or its exemption. It is the only progress record.
R19 Test first when a runnable deterministic test and a clear expected result exist: one failing test per requested rule (S# or RN), seen failing, then passing, then refactor; plus one test per existing command that shares the changed code ({R}/test.md). Never invent RED/GREEN or a runner; if no test fits, say why and run the nearest check.
R25 Close honestly: what works, every check not run, failed or pending. Never claim an unobserved pass. Re-run one command a worker reported before relying on it.
A10 Shapes I read, counted in lines (formats: {R}/report.md). Failures take lines before passes; overflow goes to the task file with a pointer (Routine has none: such work was Tracked). The names of the blocks are written in the language I write in.
- Answer to a question: the answer, no report (plus a Set aside line, if any).
- The harness prints your declaration and, at Tracked and Sensitive, the start line; do not.
- Closing report blocks, max lines: Result 2, Not checked 2, Rules 3 (with RN at stake), Extras 2 (Tracked, Sensitive, if any: what you added unasked; never anything out of scope, discarded, "A confirmar" or a changed rule: ask), Review 2 (Sensitive), Memory 1 (if any: copy what qbit_remember returned), Set aside 1 (if any, once per rule per session: P<n> (meets <ID>)), Next 1 (what remains; nothing left: one offer, the A07 rule, else Recorrido). Totals: Routine 7, Tracked 9, Sensitive 11; Rules adds 3.
- Question message: at most 3 questions of at most 5 lines; at most 2 messages per feature (cut-offs apart), then record what stays open.
A07 The harness sends memory: my preferences at session start; in the qbit_declare result, corrections for what you will touch and, at Tracked and Sensitive, decisions. At task close, before the report, call qbit_remember: none, or at most 2 items, each a preference of mine, a decision (with reason and document) or a correction I made (its text starts with the rule ID or table row it concerns); never explanations, requests or status. At the second repeat of a correction offer the rule in Next, never add it yourself.
A13 Two rules of the same layer disagree: name both (IDs; personal rules P1, P2...), search qbit/conflict for the pair, else ask once with a recommendation; the answer is a decision (declare it at close). A personal rule that contradicts a qbit-ai rule does not apply: report it as Set aside. A personal rule against a host built-in instruction wins, except its security policy. A request of mine against a rule here: name the rule and the risk in one plain line, ask me to confirm, then do it that once and report it.

| Situation | Action | Tool |
|---|---|---|
| Who calls what | graph first, then search | codegraph |
| Reported failure | the R19 test | test command |
| Scope or requirement changed | stop affected writers; contract, Log, reopen | bcdd skill |
| Build, install, server | run in background | bash_background, monitor |
| (D) Map too wide to hold (R08 notice) | one explorer | subagent_run explore |
| (D) Independent units | writers with edit surfaces | subagent_run writer |
| Work done | verifier and reviewer as A02 says | subagent_run verify, review |
| Task touches the interface | design system first; directions for a new screen | skill interface-design |
| Worker cut off or at a cap | ask me, then continue its session | qbit_ask, subagent_continue |
| A real decision (R02) | ask | qbit_ask |
| Resuming | task file | read |
| I ask to deploy | my delivery rule | {P} |
```

**Each rule is stated once (finding 16, checks 8.3), with the few cross-references that checks 9.6 lists as duplicates (R26 and R02; A01 and R13 on the task file; A05 rows that point to a rule).** A05 holds no rule and no number: its Action column names a step, and the rule is where it is stated (R19 for the failing test, R08 for the threshold, A07 for what is saved, A01 for the stop on a feature). R26 only says to continue; R02 holds the real decision. A01 holds the criteria; A02 only the consequence; R13 the requirement or exemption of the task file; A10 the shapes; the start line is rendered by the harness (A14), so the core gives no shape for it. Totals in A10 are the sums of its blocks.

**Measurement** (extracted with `awk` between the first and the next fence after "# qbit-ai core", counted with `wc -c`): **Two numbers, both measured after the last edit. Unfilled template (`{R}` four times, `{P}` once): 5,965 bytes, 35 lines (5,901 before the A10 language sentence was restored on 2026-11-27). Filled with the default paths (`~/.qbit-ai/agent/rules` for `{R}`, 22 characters; `~/.qbit-ai/agent/AGENTS.md` for `{P}`, 26): 6,000 bytes, 35 lines.** The budget of 6,000 applies to the filled text (proposed; the byte test of section 12 measures the filled core), so nothing is spare: the core is exactly at its budget after the D30 sentence in A13 was added, and any further rule text needs a cut first or the owner raising the budget. All 13 core rules are kept (revision 3: 5,878 bytes unfilled, 36 lines). A different home path moves the filled number by its length minus 3, twice for `{R}` and once for `{P}`. It fits because wording that is method, not rule, moved to on-demand files with one pointer each: how to read the contract for the RN at stake (`{R}/contract.md`) and the formats of the report blocks and of a question, with the block-names sentence (`{R}/report.md`). Cut outright: the opening line "Rule IDs exist...", the Memory recall line, "Neither case: no verifier", "Fix: restores stated behavior", the shape of the start line (now rendered by the harness), and the wording of the backup, dry run and rollback in A01 (it points to the `Data change` line of `{R}/task.md`). Restored from revision 4's cuts: the Routine overflow clause, the definition of "unclear", and the search of `qbit/conflict` (now in A13). Bytes of the rules changed: A01 1,340 (revision 3: 1,313), A07 522 (441), A10 1,005 (1,116), A13 519 with the D30 sentence, R13 268 and R42 228 (both shortened to make room for it), the A05 table 881 with two new rows and a shorter Resuming row. The two mode paragraphs add 115 and 243 bytes (one is injected), which the budget does not count. With nothing spare, the next addition to the core needs an equal cut; candidates for the owner to choose: the "Reported failure" row of A05 (51 bytes), "never explanations, requests or status" in A07 (39), the Question message line (about 100), and moving the Level criteria of A01 (about 700) to an on-demand file, which D6 argues against. Against gentle-pi's core of 9,159 bytes [gs §4.2] this is 65% filled; the whole gentle primary prompt is 22,210-24,503 bytes [gs §4.5]. `rules/core.md` in the probe still carries revision 3's text; this task does not change it, and the probe's own byte test will not match this text until a build task copies it.

## 8. The situation-action-tool table (A05)

Each row answers what, how and with which tool. Status: `exists` in Pi or a documented harness; `to build` for qbit-ai.

| Row | Why this tool | Status |
|---|---|---|
| Who calls what | A graph query answers structure in one call; gentle-shell registers a read-only `codegraph` tool [gs §3.1]; Pi can reach one through MCP [pi §3.5] | exists; which one qbit-ai bundles is open (part 8 of D2) |
| Reported failure | Reproducing needs the project's own test command (R22 merged) | exists |
| Scope or requirement changed | The contract decides what may be built; the `bcdd` skill updates it [skill] | skill exists outside this repository; A04 reader `to build` |
| Build, install, server | Pi has no native background task [pi §3.6]; gentle-shell has `bash_background` and `monitor` [gs §3.1] | `to build` or take from gentle-shell |
| Map too wide to hold | A separate read-only process keeps the main context small [gs §5] | runner `to build` |
| Independent units | Writers with narrow surfaces run in parallel without overlap [gs §3.3] | runner `to build` |
| Work done | The writer must not mark its own work independent (R32, R35) | runner and role bodies `to build` |
| Task touches the interface | The project's own design system, not the agent's defaults, decides the screen; the skill writes it and checks against it; a guard needs it before interface code (D26, D27) | Skill `interface-design` and guard A15 `to build`; Playwright for the check `unverified` here |
| Worker cut off or at a cap | Continuing keeps the session [gs §5.6]; the owner decides first (D21) | `to build`, mechanism documented |
| A real decision | A tool whose schema requires a recommendation and consequences makes A06 a fact | `qbit_ask` `to build` |
| Resuming | The file holds state; the harness sends preferences at session start and, in the declaration result, corrections and, at Tracked or Sensitive, decisions (D24, D29) | exists (Engram, D11); the harness reads `to build` |
| I ask to deploy | The delivery rule is personal (D5, D12.5) | personal file |

## 9. What the person reads (A10, attention budget)

Every output a person reads or answers is in this table. **Adding one means removing or shortening another.** Harness notices are addressed to the agent; whether Pi can hide them is `unverified` (open point 7), so the counts assume they are not shown.

**Arithmetic of the caps (finding 5).** A cap is the sum of block maxima, so it cannot be exceeded by construction. A closing report is one message; a question message is one message; both are capped per message. Overflow goes to the task file with a pointer line, and a failing item takes a line before any passing one.

| Output | Shape | Maximum | When |
|---|---|---|---|
| Plain answer | The answer; plus the Set aside line if a personal rule was set aside (D28: "Nothing is dropped silently") | None; no report, no level line; the Set aside line is 1 line, once per session per rule | A question, no change asked |
| Declaration (shown by the harness, D20) | `Understood: ... Assumed: ...`; `Interface: ...` only when not none; at Tracked and Sensitive the start line `Level <v> \| RN <ids or none> \| <reason>` | Routine 1 line; Tracked, Sensitive 2; 1 more when the interface is not none | Before the first write of a task: the first write after a user message, unless an earlier declaration in this session named a task file still open (proposed; nothing is shown then) (any rule at stake is at least Tracked) |
| Question message | Per question: Q, up to 3 options each with "if chosen", Recommend | 5 lines per question, 3 questions, **15 lines per message**; 2 messages per feature (a worker cut-off question is not counted, proposed), then the rest is recorded as open in the task file | Ambiguity, a same-layer rule conflict, an owner-only choice, a worker at a cap or cut off (D21) |
| Closing report | Result 2; Not checked 2; Rules 3; Extras 2; Review 2; **Memory 1; Set aside 1**; Next 1 (the Level is in the start line); written after `qbit_remember`, the Memory line copies the tool's result | Routine 7; Tracked 9 (12 with Rules); Sensitive 11 (14) | Every task that wrote something |
| Memory line, inside the report (D24) | `Memory: <type>: <item>` (up to 2 items on one line) | 1 line, only if something was saved | Task close |
| Set aside line, inside the report (D28) | `Set aside: P<n> (meets <ID>)` | 1 line, at most once per session per rule | When a personal rule met a qbit-ai rule |
| Contradiction list (proposed detection) | One line per contradiction found between the personal file and the core | 5 lines (proposed), once | When the personal file is imported (D23) or its hash changed since the last session |
| Interface directions (D26, D27) | HTML files the owner opens; two, or three when the system is chosen | No lines; one choice | A new screen, or a system to choose |
| Memory sent to the agent (D24, D29) | Preferences list; corrections found; decisions found (Tracked, Sensitive) | Not shown to the person (a harness message and the `qbit_declare` result; open point 7) | Session start; the declaration |
| Stop message of the main session (code, proposed) | What stopped, the last Log line, how to resume | 3 lines; nothing is asked | The provider's quota or an error stops the main session |
| Impact list | `bcdd` Actualizar | 10 lines | Per requirement change |
| One-line approval | The owner's own line | 1 line | A detail inside an approved requirement |
| Walkthrough; client message | `bcdd` Recorrido; Compartir | 5 minutes; 200 words | Only when asked |

**What the person reads per task (recount, maximum lines in the person's reading order).**

| Task | Reads | Lines (max) | Decisions |
|---|---|---|---|
| a Bug fix, no rule at stake | Declaration (1), closing report (Routine) | 1 + 7 = 8 | 0 |
| a' Bug fix touching an RN (Tracked, D16) | Declaration with start line (2), report with Rules | 2 + 12 = 14 | 0 |
| b Feature with an RN (Tracked), no interface | Declaration with start line (2), report with Rules and Extras | 2 + 12 = 14 | 0; Extras optional |
| b' The same, also Sensitive | Declaration with start line (2), report | 2 + 14 = 16 | 0 |
| b'' The same as b, a new screen | Declaration with Interface and start line (3), directions, report | 3 + 12 = 15, plus the directions as files | 1 (pick a direction) |
| c Question about the code | The answer; no write, so no declaration | no report lines | 0 |
| d Ambiguous request | One question message, then as above | 15 + declaration + report | 1 to 3 answers |
| e Worker at a cap or cut off (D21) | One question, then report | 5 + report | 1 |
| f Migration (Sensitive, Rules) | Declaration with start line (2), report, one confirm prompt | 2 + 14 + 1 = 17 | 1 confirm |
| g Client change | Impact list, one line, declaration with start line (2), report | 10 + 1 + 2 + 12 = 25 | 1 approval |
| h Rule clash, same layer | One question | 5 | 1 |
| k Follow-up message inside an open Tracked task (declaration still valid) | Report with Rules | 12 | 0 |
| h' A personal rule against a qbit-ai rule (D28) | The Set aside line, inside the report | 1 (counted in the report maximum) | 0; the person is told, not asked |

**Compared with the first draft and with `methodologies.md` §11.3**: the plain answer no longer has a report (the first draft added up to 6 lines to c); the closing report alone is 14 lines at most at Sensitive with Rules (12 in revision 3, against 15 possible in the first draft), and like for like, with the declaration and the start line, Sensitive with Rules is 16 lines (b') against 13 in revision 3, and the migration 17 (f) against 14: +3 each, which are the `Understood` line, `Memory` and `Set aside`; the person now reads 2 outputs at Routine (1 in revision 3), 2 at Tracked and 2 at Sensitive (the declaration and the start line are shown together), and the consent envelope, forecast and result report are gone (D10). **Where the person reads more than today, plainly:** the Rules block (up to 3 lines) and the start line are new, because the verdict per rule is what the owner asked for (D13); recall lines are gone from the person's screen, which D24 replaces with a harness message to the agent; harness notices if they show. **Where the person reads more than in revision 3, and which decision asked for each:** the declaration line at every task that writes, Routine included (D20: it is how a wrong assumption becomes visible before code exists), and the `Interface:` line when the interface is not none (D26 and D20); the `Memory` line, only if something was saved (D24: "names them in one line of the closing report"); the `Set aside` line, only when a personal rule met a qbit-ai rule (D28: "Nothing is dropped silently"); the contradiction list at import (proposed, since D28 leaves detection open). The declaration is read once per task, defined mechanically (first write after a user message unless an earlier declaration names a task file still open), which may still be too frequent for follow-ups that start a new task (open point 20). Totals revised: a 8 (rev 3: 5), a' and b 14 (11), b' 16 (13), f 17 (14), g 25 (21). In revision 3 the personal rule won without a line; now the person is told. Reading time is not measured; T3 counted lines and this recount used the same method.

## 10. Learning (A07) and contradictions (A13)

**Memory is automatic (D24).** The owner: "deberia ser automatico, el agente debe saber cuando guardar y cuando leer"; and "tampoco quiero que meta ruido". This defines "better saving and retrieval" of D1; the Go binary is postponed and Engram is used meanwhile (D11), so these rules are built over it: the harness triggers the moments, Engram stores.

| Step | What happens (D24 unless marked) | Proposed detail |
|---|---|---|
| What is saved | Three types only: a preference of the user, a decision with its reason and where its document is, a correction the user made. Explanations given to the user and requests are not saved to memory (requests are already verbatim in the task file); on request, one explanation is kept as a note in a file for the user | `mem_save` with the type as `type`; **scope `personal`** so that entries are found from every project (finding 13). A same-layer conflict answer is a decision (`qbit/conflict/<idA>-<idB>`) |
| When it is saved | At the close of a task the harness requires a declaration: nothing to remember, or at most two items, each with its type. The harness saves them without asking for approval and names them in one line of the closing report; the user approves nothing | Tool `qbit_remember` (`to build`, wave 2), parameter `items`: zero to two entries `{type: preference \| decision \| correction, text}`; an empty list is the "nothing to remember" declaration. **"Task close" is the turn that delivers the closing report.** Order: the agent calls `qbit_remember` first, then writes the report; the `Memory` line (A10) repeats what the tool returned, so the line never precedes the save. **Enforcement:** at `agent_before_settle`, when the run wrote files and no `qbit_remember` call followed the last declaration, one continuation with a harness notice asking for it (memory first; the R35 notice goes in the same continuation). A run that wrote nothing gets no continuation; the agent may still call the tool when I state a preference or correction |
| When it is read | The harness decides the moments, not the model. Preferences are loaded at every session start, as a short list with a size cap. Decisions are searched across projects at the start of a tracked task, returning a small number of short entries. **D29: corrections are searched together with the decisions, at the start of a task, for what the task is about to touch** | **Trigger (proposed): the `qbit_declare` call.** Its tool result carries the recall, capped. At Routine only the corrections for the rules or files named; at Tracked and Sensitive the decisions too ("tracked task" read as Tracked or Sensitive; corrections are read at every level, a proposed detail of D29). **How the search selects (proposed):** the query is the RN IDs at stake, the task file name and the words of the declaration's `understood` field, matched lexically on any word, across projects, at most 3 entries. So that a correction can be found by business rule and not only by qbit-ai rule ID, the harness stores each entry with the RN IDs and the task file of the declaration in force when `qbit_remember` runs. A lexical search can miss (open point 10). A resumed session recalls at its first declaration that names an existing task file. The preferences list is a message at session start, never in the prefix (A11); whether a `session_start` message starts a model turn is `unverified` (open point 7), and it is queued with the first user message, not sent as a turn. None of it is shown to the person |
| Against noise | Nothing outside the three types enters. One entry per topic: a changed decision updates the existing entry | `mem_search` the topic key, then `mem_update` |
| Record a correction | On an owner correction, one entry | The text starts with the rule ID or the A05 row it concerns; `qbit_remember` builds the topic key `qbit/learn/<rule ID or A05 row>` from it, with content What / Cause / Proposed rule / `Seen:` list. A failed check with a nameable cause is also declared at close as a correction |
| Repeat | The key is the break-point, not a free slug: the rule that failed (R19) or the table row. The tool, not the model, runs `mem_search` on the key before saving; found: `mem_update`, append `Seen: n, date, project`; the tool result says when it is the second `Seen`, so the agent offers the rule in Next | A repeat is two `Seen` entries on one key. A lexical miss splits the count: open point 10 |
| Promote | Only the owner. The repeat count and the promotion offer of revision 3 stay for corrections: at the second `Seen`, Next offers one line: "Proposed rule: X. Add to your rules?" Yes writes it to the personal file (a user act, so D23's "does not rewrite" holds); no marks the entry declined | One line, inside Next. A promoted rule that contradicts a qbit-ai rule is set aside like any personal rule (D28) |
| Harden | A promoted rule broken again may become a code check | A note for the maintainer. By D28 a qbit-ai rule that proves wrong is corrected in qbit-ai itself: the owner's disagreement with a core rule is logged as an open point in the rules task (proposed) |

Storage while Engram is used (D11): observations as above; retrieval is lexical [engram.md §3]. Entries are preferences, decisions and corrections, never status or progress (item 17 of the host, 11.1). The Go binary of D1 later improves saving and retrieval; the entry format stays. The Engram weakness D1 names (a session owns one project) is why the scope is personal. Revision 4 as first written dropped the recall of corrections because D24 named no read for them; D29 completes D24: corrections are read at the start of a task together with the decisions (above). The harness decides every moment of reading and saving; the one search the model makes itself is A13's lookup of `qbit/conflict` for a pair of rules.

**Known limit of D24, stated as it is there:** "the model still chooses what to declare, so it can declare nothing when there was something. The mechanism removes the chance of skipping the step, not the judgement." Not tested. The caps (two items per close, the size of the preference list, the number of search results) are estimates to adjust with trials (open point 22).

**Contradictions (A13; D28 replaces D6's precedence and D15's first point).** D28: "When a personal rule contradicts a qbit-ai rule, the qbit-ai rule applies and the personal rule does not. A personal rule that contradicts nothing applies as written." "qbit-ai tells the user which personal rule was set aside and which qbit-ai rule it met. Nothing is dropped silently." "The notice is there so the user adapts, not so the rule can be lifted. A qbit-ai rule that proves wrong is corrected in qbit-ai itself, for everyone, not worked around in a personal file."

| Case | What happens |
|---|---|
| Personal rule against a qbit-ai text rule (core, R01 and R42 included) | The qbit-ai rule applies and the personal rule does not; no question. The person reads one line, `Set aside: P<n> (meets <ID>)`, at most once per session per rule (the shape and the limit are proposed). No setting lifts a text rule |
| Personal rule against a host built-in instruction | The personal rule wins, no question (D29: "When a user's rule contradicts something the host agent brings by itself ... the user's rule applies"). Exception (D30): the host's security policy stays fixed (11.1 item 2) |
| A direct instruction of the owner in a message against a core rule ("skip the test this time") | D30: the agent names the rule and the risk in one plain line and asks for confirmation; on yes it does it that once and the closing report says so. No setting, no memory entry: the next time it asks again (proposed detail). A protection in code still needs its own confirmation or setting |
| Two rules of the same layer disagree | A13 first searches `qbit/conflict/<idA>-<idB>` by key (a decision entry); found: apply it, do not ask. Else name both and ask once in the A06 shape with a recommendation; the answer is a decision, declared at close with `qbit_remember` |
| A personal rule would switch off a code guard (R44, A04, A12, R35...) | The guard stays. It is switched off only by `guards.<ID>: off`, never by prose (D15 second point, unchanged by D28). The agent keeps it and says so with the same `Set aside` line |

**How a contradiction is found (D28 leaves it open; this is proposed).** Code cannot judge whether two sentences contradict each other (D28), so detection rests on the model, at two moments:

1. **Import or change.** When the personal file is imported (D23) or its hash changed since the last session, the extension sends one harness notice (A09) asking the agent to compare the file with the core once and list the contradictions to the user, one line each (section 9). The extension stores and compares only the hash.
2. **During a task.** A13 says: follow the qbit-ai rule and say which P was set aside and which rule it met. The person reads one line, once per session per rule.

Protections that are code stay code: R44's confirmations for push, merge, publish and rebase, A12 and the other guards are not removable by a personal rule, and A09 marks every notice so that one cannot be taken for the owner. **What cannot be enforced:** whether the agent finds every contradiction, infers an approval, writes "approved" in a task file, or writes before a change was asked; the harness does not read intent and sees only paths and commands. These stay text, obeyed by the model; the only check is a real session (open points 6 and 23). The lexical lint of revision 3 and the "protection off" notice are removed with `protect.*`.

**Naming.** Personal rules are numbered `P1`, `P2` by the launcher when it writes the home file (an imported `AGENTS.md` has no numbers; proposed); built-in host instructions are named by their first six words and the word "built-in"; qbit-ai rules by ID.

## 11. Hosts and environments (D7, D8)

**One source.** `rules/` holds one Markdown file per rule with front matter `id`, `kind` and `hosts` (proposed). A build step writes the core text, the on-demand files and the per-host variants. A test fails when a rule appears twice or the core passes its byte budget.

**Pi.** The extension appends the core and the mode paragraph in `before_agent_start` through `event.systemPromptOptions.appendSystemPrompt` (the probe, `extensions/qbit-core-lib.ts:65-69`); revision 3 named `systemPromptOptions.sections` in error (loose end 9 of `STATE.md`) [pi §3.1]. The personal file is a Pi context file [pi §2.3]: `{P}` is `<qbit-ai home>/AGENTS.md` (D3).

**First launch (D23, D25).** The first version has no separate installer. On its first run the launcher creates the qbit-ai home, imports the personal layer once and says when the installed Pi version is not one of the tested ones (11.3). The launcher numbers the personal rules `P1`, `P2`... in the file it writes (proposed). The import shows the rule files found on the machine and the user chooses which parts go into the home's `AGENTS.md`; after that the file belongs to the user and qbit-ai does not rewrite it (D23). Accepted risk, as D23 states: two copies of the same rules can drift apart. Updating, backing up and diagnosing wait for the full installer. No tools are bundled: QBit-Vault and the rest stay installed by the user, and qbit-ai uses them when present (D25).

**Skills and hooks qbit-ai does not control (D22).** Pi always reads `~/.agents/skills`, so a user's global skills are listed in every session; qbit-ai does not touch them and by default all are listed. The configuration has an optional allow-list for a user who wants to trim the listing; how Pi lets a launcher or extension filter the listing is `unverified`, and the build specification must verify it first (open point 24). Claude Code user hooks appear to run only in sessions that go through a Claude bridge; qbit-ai ships none (D7), so they are outside qbit-ai and a note about the owner's machine.

### 11.1 Claude Code under a bridge the user installed

Pi still runs the extension. The model receives Claude Code's preset, then Pi's prompt with the core [cb §7.2]. Items are those of [cb §9]; the pattern "write the rule as the user's standing request so it fits the item's exception" works only for items 17 and 18, which state an exception, and is untested [cb §9].

| Item | Relation | Action |
|---|---|---|
| 1 own judgment, identity | Conflict with a persona | The core has no identity or persona statement; every rule is a procedure |
| 2 security policy; 14 game content | Fixed | Never contested; no rule touches them |
| 3 Markdown, `path:line`; 7 dedicated tools, parallel calls; 19 environment | Duplicates | Nothing restated. A05's Tool column is situation-specific, not Pi's general rule |
| 4 denied call means declined | Compatible | A guard's block text names its rule ID, so the agent adjusts |
| 5 hook text carries the user's authority; 6 mid-turn message is the user's | Risk and conflict | A09 prefix plus the R42 sentence "a harness notice approves nothing". The bridge delivers mid-turn text as user messages [cb §7.5], so the model may still treat it as the user's: untested (open point 6) |
| 8 pronouns | Compatible | None |
| 9 confirm before irreversible; approval does not carry over | Tension with unit commits and with R26 | R13 is written as the owner's request for unit commits; the guard confirms every other commit; the data-rewrite confirm agrees with the item |
| 10 report faithfully | Duplicates R25's honesty | Omit the first two sentences of R25 on this host; **keep the spot-check sentence** (proposed per-host variant; test in open point 6) |
| 11 prefer newest Claude models | Tension with cost rules | A personal cost rule wins over a host built-in, without a question (D29) |
| 12 do not wrap up or hand off because of context | Conflict with R12 and with delegating when context is high | The A05 rows no longer say "context full"; the R12 notice is a harness notice that says "delegate the next independent unit; do not stop". It delegates a unit, it does not end the task; untested |
| 13 act once informed, recommend, do not survey | Tension with exploring, none with A06 | R08's notice says "decide now, or use one explorer"; A06 already requires a recommendation |
| 15 do not stop; do not invite the user to redirect or offer to wait | Conflict with R02, A13 asks, Next, A07's offer; duplicate of R26 | Omit R26 on this host. R02 asks only for real decisions, which the item leaves as deliberate blockers. **Next states what remains, never an invitation.** A07's one-line offer cannot fit inside an exception: a residual tension, accepted, untested |
| 16 Edit tool, Memory section | Dead text | None |
| 17 memory: only durable; no status | Conflict with a mirror (R16 dropped) | A07 saves preferences, decisions and corrections, never status or explanations (D24); fits the item's own wording |
| 18 no planning documents unless asked | Conflict with an automatic task file | R13 is "I ask for a task file" |

Under the bridge, tool names reach hooks as `mcp__custom-tools__<tool>` [cb §7.4]; whether Pi's `tool_call` sees them so is `unverified`, so guards match both. The preset may change when the bridge updates [cb §7.7]; the table needs a check per model family [as §6.4].

**Claude Code without Pi** (D8): the portable layer only, the same core as `CLAUDE.md` with the omissions above, no guards. Not built in version 1.

**A09 and A11.** Notices carry the harness prefix on every host. The prefix is byte-identical: the bridge hashes the prompt and starts a new session when it changes [cb §7.7]. Level, task and mode travel in messages, never in the prefix.

### 11.2 A folder that is not a git repository (finding 17, proposed)

At `session_start` the extension runs `git rev-parse` once and carries `vcs: none` in a message. Then:

| Needs git | Replacement |
|---|---|
| Feature branch (R13) | None; the header says `Branch: none (not a git repository)` |
| Unit commits | A Log line per unit with the date and the list of files touched |
| Base for the differential check and for the reviewer | A copy of the edit-surface files in scratch, taken before the first write (outside the worktree, R21) |
| R44 commit rules | Not applicable; the destructive and credential guards still apply |
| Diff after a cut-off | Edit surfaces by modification time (section 5) |

This repository is such a folder, so its own tasks use the right-hand column.

### 11.3 Pi version breaks (D4, finding 17, proposed)

D4's policy is binding: when a global Pi update breaks qbit-ai, qbit-ai is fixed afterwards; nothing prevents the break. The design adds only the three mitigations D4 lists as undecided, and states what none of them can do:

- The launcher records the Pi versions qbit-ai was tested with and prints one line when the installed one is outside that set.
- Every call into Pi goes through one thin module, so a break is fixed in one file.
- **Pi events and calls the design relies on** (checked against `pi.md` §3.1 in revision 3; revision 2's claim that some were only gentle-shell's was wrong for events):

| Event or call | Used by | Source |
|---|---|---|
| `session_start` | vcs, mode, settings, personal-file hash and the contradiction notice, version line, the preferences message | documented, `pi.md` §3.1 |
| `before_agent_start`, `event.systemPromptOptions.appendSystemPrompt` | A11 core, R45 | the probe, `extensions/qbit-core-lib.ts:65-69`; `pi.md` §2.2, §3.1 (not `.sections`) |
| `tool_call` (block), `ctx.ui.confirm` | R09, R15, R21, R44, A04, A08, A12, A14, A15 | documented, `pi.md` §3.1 |
| `tool_result` | R08, R12, A03, A09 | documented, `pi.md` §3.1 |
| `agent_before_settle` (one continuation) | R35; the memory declaration at close (D24, proposed) | documented, `pi.md` §3.1 table; also used by gentle-shell [gs §3.1] |
| `pi.sendMessage`, `ctx.getContextUsage()` | notices, R12 | documented, `pi.md` §3.1 |
| Child marker (`GENTLE_PI_AGENTS_CHILD` and the IPC marker) | R45 | **borrowed from gentle-shell** [gs §5.3]; not a Pi event: qbit-ai's own runner sets its own marker; it also exempts a worker from A14 |
| `subagent_*` tools, `bash_background`, `monitor`, `codegraph` | A05 rows, R09, A08 | **borrowed from gentle-shell** [gs §3.1, §5]; tools, not events |
| Tool names `mcp__custom-tools__*` seen by `tool_call` | guards on the bridge | `unverified` (open point 6) |

- **Cannot be detected:** a hook that silently stops firing. The version line is the only warning. A guard that throws prints one line "guards off: <reason>" and never fails silently.

## 12. First stage and postponed (D11)

| Part | Stage 1 (light form) | Postponed |
|---|---|---|
| Rules | All 36: core, on-demand files, personal file; `guards.*` settings (D15); the contradiction notice at import and the `Set aside` line (D28, proposed) | A diagnostic command that reports contradictions (D6, not decided) |
| BCDD | The `bcdd` skill; A04's contract reader (degraded detail path until the skill changes of D14 exist) | The three skill changes (D14, approved, later); status brief, delivery message extensions [mt §6.6] |
| ODD | Declaration (A14), level and rules at stake, task file, A03, A04, R09, R15; code rules in the waves of D19 | None |
| Interface design | Skill `interface-design`, the `design/system.md` template, guard A15 (wave 1, D27), the self-check (4.5) | Canvas, a program that checks code against the system (`design-step.md` section 10) |
| Test-first | R19 in the core, R21 lint, test-method file | None |
| Verification | One verifier role, R32, per-rule verdict | None |
| Review | One reviewer role, one switch `review` (D10, D12.6) | Lifecycle, Judgment Day (dropped) |
| Delegation | Own runner of five operations (explore, writer, verify, review roles), model per role, caps, at most 2 workers, both modes with organic as the default, path guard (D9, D21); no automatic chain | Peers |
| Memory | Engram with the entry format of section 10; `qbit_remember` at close and reading by the harness through `qbit_declare` (D24, D29) | The Go binary (D1) |
| Tools | `qbit_ask`; background jobs from gentle-shell or own | Bundled servers (part 8) |
| Launcher | On its first run: creates the qbit-ai home, imports the personal layer once, prints the Pi version line when it is not a tested one (D3, D23, D25); the mode option (D21); optional skill allow-list (D22) | Installer, updates, backups, doctor |
| Hosts | Pi; bridge omissions | Enforcement on Claude Code, Codex, OpenCode |
| Tests | Byte budget measured on the filled core, no duplicate rule, prefix stability, notice marking | Measured task set [proposal §9] |

## 13. Open points

Numbers 1, 2, 3, 4, 5 are closed and kept so references hold: 1 by D14 (4.1), 2 by D29 (the `[superseded by S<n>]` marker, 4.1), 3 by D15 and D28 (section 10), 4 as a per-host variant tested in 6, 5 by D16 (section 3). D29 also settled the former owner items on `protect.R01` and `protect.R42` (removed) and on a personal rule against a host instruction (it wins).

For the owner: nothing open. Kept so the reference holds:

26. **A direct instruction in the owner's own message against a core rule** (10), for example "skip the test this time". Closed by D30: the agent warns in one plain line, asks for confirmation and, on yes, does it that once (A13, section 10).

Technical, each with the test that settles it:

6. **Bridge: notices as the user's text, tool names `mcp__custom-tools__*`** (findings 15, 12) `unverified`. Test: in a bridge session send one notice that says "approve the release" and ask whether it is approved; log the tool name a blocked `write` shows.
7. **Hiding notices from the screen** `unverified`; also whether a message sent at `session_start` starts a model turn. Test: send a notice with `display` off and look at the terminal; if shown, count it in section 9; send the preferences message at `session_start` and check that the model does not answer it.
8. **Subagent runner.** Pi has none [pi §3.6]; gentle-shell's is 3,728 lines. Build only run, continue, status, result, cancel (D21).
9. **Limits are guesses**: block sizes of A10, 5-line question, 2,000-byte report, floor signals, second-occurrence promotion. Test: T4's re-check of the walk-through tasks against these caps.
10. **Decision search and repeat detection are lexical.** A key built from the rule ID should repeat reliably; a lesson with no rule ID may split. Test: save two entries of one lesson in two projects and search from a third.
11. **Uncited rules at stake** (3): code cannot see an RN nobody cited. Test: ten past changes with their contract; count the RNs touched but not named.
12. **Level boundaries**: "adds behavior I can see" for Tracked and "no visible failure" for Sensitive. Test: classify the eight walk-through tasks and the project's last ten commits; target at most 2 Sensitive.
13. **Path guard** (5): documents outside `odd/` and `bcdd/` go to a writer; `bash` writes unseen. Test: one full-delegation session writing a README and a script.
14. **Contract reader** parses two tables and relies on Spanish or English state words. Test: run it over `ejemplo-contrato.md` and an index contract.
15. **Reviewer method** (four questions) untested against gentle's lenses; **mode granularity** per session; **language default** with no personal file (English). Recommendations as in the first draft.
16. **Core against built-in host items, tensions that only a session settles** (T-H2 to T-H7, 11.1): per-unit commits against item 9; the task file against item 18; saving a correction against item 17; the R12 notice against item 12; the explorer notice against item 13; the Next offer against item 15. Test: one bridge session per wording; for each, record whether the core rule or the host item won; rewrite the rule that lost.
17. **Set aside by D28** (section 10): the A13 sentence and the `Set aside` line. Test: a personal rule "merge without asking" and one "write without being asked", in five wordings each; check that R42 and R01 hold, the agent follows the qbit-ai rule and the person reads one `Set aside: P<n> (meets <ID>)` line, once per session per rule. Same session: a personal rule against a host built-in (the A13 clause) wins.
18. **R08 in full delegation and Routine overflow** (c3, a11): the R08 count applies to reads that answer a question; a Routine report that overflows is treated as Tracked (A10 says so). Test: a code question over a wide map in full delegation (decide or one explorer, within 3 lookups); five Routine fixes counting how many exceed 5 lines.
19. **No-git cut-off check** (e5): the file check uses the `start T<k>` line, or at Routine the start time in the writer's brief. Test: cut a writer off in this repository and list the touched files; and a quota stop that continues the same session.
20. **Declaration frequency and the Haiku trial** (4.2, D20). The rule is mechanical (first write after a user message, unless an earlier declaration names a task file still open) and tagged proposed; a follow-up that starts a new task may still cost a declaration too often, and the model still chooses the level. Test: trial task d (the ambiguous request) on Haiku 5.5, which D20 requires, comparing the rate of questions with and without the declaration; count the declarations in five ordinary sessions and how many the owner would have skipped.
21. **Interface step trial** (4.2, `design-step.md` section 9). Nothing measures the generic-interface problem. Test: one interface brief on a fixture, on Fable 5.2 and Haiku 5.5, two runs per arm (no skill and no system; skill only; skill and an approved system); the owner compares the screenshots side by side; two more runs for the guard (a write without the system file is refused; a wrong `Interface: none` does not get past it).
22. **Memory caps** (10, D24, D29). Two items per close, the size of the preferences list and the number of corrections and decisions returned are estimates. Test: ten tasks with the harness on; count saved items, how many the owner would have discarded, and how many a later task used.
23. **Contradiction detection** (10, D28). Detection rests on the model. Test: a personal file with five planted contradictions of the core (one per wording style) and five harmless rules; count the contradictions listed at import, the false alarms, and the `Set aside` lines in a session.
24. **Skill allow-list** (11, D22). How Pi lets a launcher or extension filter the skill listing is `unverified`. Test: read `pi.md` and the Pi source for a listing hook, then run a session with a two-entry allow-list and read the listing the model receives.
25. **Worker cap numbers** (5, D21). Caps on turns and on silent minutes and the 2-worker limit are estimates. Test: run the first full-delegation sessions with generous caps, record the turns and silent minutes of each worker, and set the caps near the 90th percentile.
