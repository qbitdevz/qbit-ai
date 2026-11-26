# qbit-ai rules design: all methodologies as one system

Task T2 of `odd/tasks/rules-design.md`, revised for T4. Written 2026-11-25. English.

**Revision 3** answers section 8 of `rules-design-checks.md` and D14-D16 (revision 2 answered section 7 and D13). Directions marked "proposed" are this document's, not the owner's.
- D14: the three BCDD skill changes are approved, not yet made; stated once (4.1), out of the open points.
- D15: personal rules beat text rules; code guards, R42 and R01 yield only to a named setting (6, 10, A13).
- D16: work touching a business rule is at least Tracked; the Routine-with-rule case is gone (3, 4.5, 9).
- Corrections a-h of checks 8.7: verifier by level; extras guard, detail test and Next in the core; report blocks; mode paragraph; voiding by S#/RN; conflict recall; worker report and unit start; chain.
- Every step of checks 8.2 still GAP or OVERLAP has one deciding rule or an open point; duplicates D1-D5 removed.
- D12.4 quoted correctly; fallback chain in stage 1; review switch named; Pi events listed with their source (11.3).

## 1. Status and how to read

**Design proposal by the assistant, built on owner decisions D1-D16** (`decisions.md`). Nothing here is built. T3 checks it on paper; T4 re-checks the changed parts.

| Tag | Meaning |
|---|---|
| `D#` | Decided by the owner. Not reopened here. |
| `proposed` | A choice of this document. The owner has not decided it. |
| `to build` | Does not exist in Pi or in the documented harness; qbit-ai must write it. |
| `unverified` | Not confirmed in `docs/reference/`. |
| `[pi §x]`, `[gs §x]`, `[cb §x]`, `[mt §x]`, `[as §x]` | `pi.md`, `gentle-shell.md`, `claude-bridge.md`, `methodologies.md`, `assembly.md`, section x. |
| `[skill]` | The installed `bcdd` skill v0.4.0 (`SKILL.md`, `references/modos.md`, `assets/plantilla-contrato.md`, `scripts/lint.mjs`), read once, read-only, outside this repository. |

**Decided** (the base): the 34 rules, IDs and kinds (D12, `rules-classification.md`); two layers, personal wins, small core (D5, D6); three layers (D8); both modes (D9); one independent reviewer, no lifecycle (D10); complete design, every methodology in stage 1, light form (D11); the seven answers of D12 (extras named afterwards as candidate assumptions; one-line approval for a detail; unclear is Sensitive; client change order contract, log, task; deployment personal; one review switch, no Judgment Day; test-first in the core); **D13: a business rule at stake triggers a verdict per rule by an independent verifier, not the code reviewer, which runs only with technical risk; D14: the three BCDD skill changes are approved, to be made later; D15: personal rules beat text rules, not protections; D16: work touching a business rule is at least Tracked.**

**Proposed** (everything else): level criteria wording, all line and size limits, how the level and the rules at stake are found, how the mode is selected, the reviewer's method, what each guard checks, the learning thresholds, the host omissions, the stage 1 cut.

Design constraints (S1, S4, S5): complete from the start; the agent always knows what, how, when and with which tool; **a person's attention is the bottleneck, so every output is short, fixed in shape and counted (section 9).**

## 2. The system on one page

One flow replaces ODD, TDD, verification, RDD and BCDD as separate methodologies.

| Stage | Triggered by | Who acts | Code enforces | The person reads or decides |
|---|---|---|---|---|
| 1 Contract | The client or the owner asks for, changes or drops scope; an extra is declared | Owner decides; agent drafts with the `bcdd` skill | A04 reads the file | Impact list; approval (full, or one line for a detail, D12) |
| 2 Task | The owner asks for a change (R01) | Agent | A04 requirement check; A03 field; floor notices; A12 | Start line (Tracked, Sensitive); a question only for a real decision |
| 3 Test | The task has S# or RN to prove | Agent or writer | R21 test lint | Nothing |
| 4 Build | A failing test exists | Agent inline (organic) or writers (full) | R09/R15 admission, R12 backstop, R44 guard, R45, A08 | Nothing |
| 5 Verification | Build done | Writer checks; independent verifier at Sensitive or with a rule at stake | Verifier admission (R09) | Nothing; inside the closing report |
| 6 Review | Sensitive, or the owner asks; `review: on` | One independent reviewer | R35 notice if Sensitive closes unreviewed | Inside the closing report |
| 7 Close and delivery | All tasks done | Agent; owner delivers | R44 push guard | Closing report; walkthrough and client message only when asked |
| 8 Learning | A correction, a named failure, a conflict | Agent records; owner promotes | A09 notices marked | One line in Next |

Code in every stage: A06 ask tool, A09 notice marking, A11 stable prefix, A12 credential paths, R45 workers get no core.

| Old methodology | Now |
|---|---|
| BCDD and Working Agreement rules 1-3 | Stage 1; A04 and A02 carry rules 1 and 2; rule 3 is stage 1's order; rule 5 is R42 |
| ODD: authorize, explore, classify, track, hand off | Stages 2 and 4 |
| ODD: close; TDD; Verification; RDD | Stage 7; stage 3 (R19); stage 5 (R32, R25); stage 6 (R35), one reviewer (D10) |
| Delegation, organic and full | Stage 4 and section 5 (D9) |
| Memory and learning | Stage 8 and section 10 |

## 3. Level and rules at stake (A01, A02)

**Two facts, decided in one step before the first write (D13, proposed form).** They cannot disagree: the step produces one start line with both values, and a non-empty list sets the floor of the level.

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

**Who computes it.** The agent, once, before the first write. It raises the level on new facts, never lowers it. The owner may state a level. Code supplies floors and only notifies (proposed):

| Floor signal | Where read | Effect |
|---|---|---|
| Path in the A12 credential list | `tool_call` [gs §3.2 item 4] | Blocked, any level |
| Path under migrations, CI, deploy, dependency manifests, auth | `tool_call` on write/edit | Notice: "paths look Sensitive: set the level or say why not" |
| Task cites an REQ whose `Reglas` column is non-empty | Contract reader, `to build` | Notice: "rules at stake: name them" |

**Recorded** in the task file header (`Level:`, `Rules at stake:`). Routine has no file and, by D16, never has a rule at stake: its level is not shown.

**What each combination triggers.**

| | Tracking | Tests | Independent verifier | Code reviewer |
|---|---|---|---|---|
| Routine (no rule at stake) | None | Test-first if a runnable test exists | No; writer check + spot check | Only if asked |
| Tracked | Task file, unit commits; verdicts logged there | Test-first; one test named after each RN at stake | **Only with rules at stake: a verdict per RN** | Only if asked |
| Sensitive | Task file, unit commits; verdicts logged there | Test-first; one test per RN at stake | Yes: technical probes, plus a verdict per RN when rules are at stake | Yes, unless switched off |

## 4. The stages in detail

### 4.1 Contract (BCDD)

1. The owner brings client material or states a change. The agent runs `bcdd` Actualizar and shows the impact list before writing [skill: Actualizar 3].
2. Approval: **new or changed requirement: the full approval; a detail inside an approved requirement: one line from the owner, noted in Cambios (D12.2).** The agent proposes a change as a detail only when it touches no RN text, no "Listo cuando" and no state (the test is in core A01); the owner's one line makes it one.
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
4. **S# are never edited.** The affected S# gets only the marker `[superseded by S<n>]`; the client's words become a new `S<n>` line, verbatim. D12.4 gives the order (contract, log entry, task reopens); the marker is this design's (open point 2). The affected Tasks reopen.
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
3. **Classify** (section 3): the level and the rules at stake, one step.
4. **Check the requirement** (A04): no approved REQ for a new feature, and no exemption: stop, offer the contract first.
5. **Track** (R13), Tracked and Sensitive: create the task file before the first write; the start line is the only announcement.

**Task-document format (R14, A03).** On-demand file `{R}/task.md`:

```
# <feature>
Objective: <one line>
Requirement: REQ-nn[, RN-nn]        or   Exempt: bug fix | refactor | internal technical - <reason>
Level: Tracked | Sensitive - <reason>        Rules at stake: RN-nn, ... | none
Contract: v<n>         Branch: <name> | none (not a git repository)         Test runner: <command or none>
Data change: backup <path> | dry run <result> | rollback <how>        (only when stored data is rewritten)
## Specs
S1 "<the owner's exact words>" [RN-nn]
S4 "<client words>" supersedes S1          S1 [superseded by S4]
## Tasks
T1 S1 [RN-nn] <route> <status> <evidence: RED/GREEN, commit or file list>
## Assumptions
A1 not defined: <X>; the system does <Y>
## Log
L1 <original request, verbatim>
L2 <date> client change, contract v<n>, touches S<n>/RN-nn: <verbatim>
L3 <date> verified: RN-nn met|unmet|out of scope|not checked ...; reviewed: <result line>
L4 <date> start T<k>        L5 <date> cut off at T<k>: touched <files>; state unknown
```

S# are the owner's or the client's words and are never edited; the only change allowed is the `superseded` marker. An extra is never an S#: it goes under Assumptions (D12.1). Hand-off is by reference: `Spec: odd/tasks/<feature>.md, T2, S1` (R15). The file is the only record: no mirror, no todo copy (R16, R18 dropped). Resume: read the task file, then the recall of A07 (R17). The agent writes the `start T<k>` line before it launches a writer.

Rules: R01, R02, R08, R13, R14, R15, R17, A01-A04. Exit: file exists with `Level:`, `Rules at stake:` and `Requirement:` or `Exempt:` filled; or the work is Routine.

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

Verifier method (R32, in the child's agent body): reads the whole task file including Log (there is always one: Routine has no rule at stake); **reads the contract's rule list again** and quotes each RN; own probes (positive, negative, boundary); returns **a verdict per S# and per RN: met, unmet, out of scope, not checked**, which the agent logs as an L3 line (D16); "not checked" counts as unmet; does not re-run the writer's suite; returns durable probes as tests. Correction bound: one batch fixing every blocker, one recheck of those; still open: the unit is `partial`. The verifier is the only part that runs for a rule at stake without technical risk; the reviewer does not. Rules: R25, R32, A02, A08.

### 4.6 Review (RDD, reduced)

1. Runs at Sensitive, or on the owner's request at any level. **One setting switches it off, `review: off` in the qbit-ai config, `on` by default (D12.6).** A rule at stake alone never starts it (D13). Judgment Day is not in version 1.
2. One independent read-only reviewer receives the change since the base (R41) and applies four questions in one pass (proposed): could it lose or expose data; can it fail where nobody sees; can a person read and change it; does it alter behavior used elsewhere that nobody mentioned.
3. Output: findings marked blocker or advisory, at most 5. The agent folds them into the Review block. No consent envelope, forecast, stop codes or tokens (D10).
4. A review never authorizes delivery (R42). Sensitive work that closes unreviewed with review on: one notice (R35). R35 counts only a result logged after the last client-change line that touches its S# or RN (4.1).

### 4.7 Close and delivery

1. **Closing report** in the fixed shape (A10, section 9).
2. **Extras** are candidate assumptions (D12.1). The owner may declare one (then `bcdd` Actualizar records it) or ignore it.
3. **Walkthrough** (Recorrido) and **client message** (Compartir) are `bcdd` modes run when the owner asks; Next offers one of them only when nothing else remains (A10).
4. **Deployment is not a step (D12.5).** On request the agent reads the owner's delivery rule from the personal layer. Nothing in qbit-ai names a host (D5).
5. Task file: status done, final Log line.

Exit: report delivered; nothing is marked delivered by the agent (R42).

### 4.8 Learning

A07 and A13, section 10. Exit: an entry saved, or nothing to save.

## 5. The two working modes (D9)

One rule set. **The core text differs in one paragraph; the code differs in two settings: the write-path guard and the Routine admission.** Everything else is shared.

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

**The main agent in full delegation reads to answer a question and to write instructions** (finding 11); it does not write code. **R08 counts in both modes**: past the threshold the notice says "decide now, or use one explorer", and the A05 row names no number. **How the mode is selected** (proposed): a `mode` key in qbit-ai's config in its home (D3), overridden by a launcher flag, read at `session_start`, fixed for the session; default organic.

**What a delegated agent receives** [gs §5.3]: the task text with the `Spec:` line and `## Allowed edit surfaces`; skill paths; its role body; exactly the tools it needs; the project context files. **Never the core, the level rules or the mode paragraph (R45).** **The writer's report** has a fixed shape and a cap of 2,000 bytes (proposed; gentle caps 16,384 [gs §5.4]): Result, Not checked, **Extras (what it added that was not asked, or none)**, files touched. The main agent copies the Extras into its own Extras block and Assumptions (D12.1); it reads no source for that.

**Cut-offs and quota (finding 8, proposed).** A08 continues a worker on its session; that does not help when the provider's quota is spent.

| Case | Action |
|---|---|
| Fallback chain configured (at most 8 steps, never for `context_length` or `invalid_request` [gs §5.6]) | Switch to the next model and **continue the same session** with "continue where it stopped; do not repeat completed steps". The main session does the same at `agent_settled` |
| No chain, chain exhausted, or the same provider for every step | Stop. **One question** in the A06 shape: wait (until when the provider says), switch to a model the owner names, or stop here; with a recommendation. It counts in the message caps |
| Worker with no session path | Restart from the Log, after the file check below |

**Half-written files.** Before any continue, restart or stop, the agent lists what the unit touched: `git diff --stat` since the unit began, or, with no git, the unit's edit surfaces with a modification time after the unit's `start T<k>` Log line (at Routine, after the start time the agent wrote in the writer's brief). The list is a Log line `cut off at T<k>: touched <files>; state unknown`; Routine has no file, so the list goes in Not checked. The continue prompt names those files and tells the worker to re-read them first; a file never finished leaves the unit `partial`. Code rejects a fresh launch of a unit with a continuable task (A08).

**Keeping the main agent's prompt and turn count small** (the problem measured in D9):

| Lever | Detail |
|---|---|
| Small prefix | Core about 5 KB plus a 0.3 KB paragraph, against gentle's 22,210-24,503 B prompt [gs §4.5] |
| Cache | Prefix byte-identical every turn and session (A11) |
| Few turns (a target) | Read task file; launch every writer in one message; read reports; verify; close: about 5 turns per feature |
| Small reports | At most 2,000 bytes; the main agent reads no source files except to answer or to instruct |

**Cost risk, stated plainly.** The only published measurement: full delegation took 3.4-3.9 times bare Pi's wall time against 1.2 for organic, and cost $0.58-0.66 a run against about $0.10, the main agent about 90% of it [D9]. One small fixture; **nothing is measured for qbit-ai.** Recommendation: organic by default; full delegation for Tracked and Sensitive features; measure the first sessions.

## 6. The rule set

34 rules (D12). IDs as in `rules-classification.md`. Pi events are in `pi.md` §3.1 unless cited otherwise. Nothing below is built. **D15: every code rule has a setting `guards.<ID>: on | off` in the qbit-ai config (default on), and the two protected text rules have `protect.R01` and `protect.R42` (default on); a protection is switched off by its setting only, never by prose in a rule file. How R01 and R42 are protected, and what cannot be enforced: section 10.**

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
| A01 | Level and rules at stake, one step |
| A02 | A rule at stake: verdict per rule |
| A05 | Situation, action, tool table |
| A07 | Learning loop |
| A10 | Fixed output shapes and limits |
| A13 | Contradictions are named and asked |

**Code (15).**

| ID | Rule | Event | Condition checked |
|---|---|---|---|
| R08 | Explore only to decide | `tool_call` counts, `tool_result` notice | More than 3 discovery lookups or 40,000 bytes in one request; advisory [gs §3.3] |
| R09 | Writer admission, edit surfaces, parallel writers, **full-delegation path guard** | `tool_call` on `subagent_run` (`to build`), on `write`/`edit` | Narrow `## Allowed edit surfaces`; mode rule of section 5; overlap rejected; verifier launches at Sensitive or with rules at stake, reviewer at Sensitive or on request; in full delegation the main agent's writes only under `odd/`, `bcdd/` (section 5) |
| R12 | Context backstop delegates next unit | `tool_result`, `ctx.getContextUsage()` | At or above min(150,000 tokens, 15% of window): one notice [gs §3.3] |
| R15 | Hand off by reference | `tool_call` on `subagent_run` | `Spec:` names an existing regular file |
| R21 | Scratch outside worktree, test lint | `tool_call` on `write`/`edit` | A test reading git history at a literal commit id or setting `TMPDIR` in the worktree is blocked; content written by `bash` is not seen [gs §3.2 item 6] |
| R35 | Review only when due or asked; switch | `agent_before_settle` (one continuation) | A run wrote files, `Level: Sensitive`, `review: on`, no reviewer result logged after the last client-change line that touches its S# or RN: one notice |
| R44 | Commit authority; destructive and data guard | `tool_call` on `bash`; `tool_result` | Hard denies and data-loss confirmations [gs §3.3]; data rewrite check (4.4); `git commit` allowed with a Tracked or Sensitive task file on a non-default branch, else `ctx.ui.confirm`; push, rebase, publish confirm; not a git repository: section 11.2 |
| R45 | Orchestrator rules not for workers | `before_agent_start` | Child marker set: no core [gs §3.1, §5.3] |
| A03 | Task file names the REQ or RN | `tool_result` after `write`/`edit` of `odd/tasks/*.md` | Neither `Requirement:` nor `Exempt:` filled; `Rules at stake:` missing: notice |
| A04 | An approved requirement before a feature | `tool_call` creating or reopening `odd/tasks/<f>.md` | What it reads and when it fires: section 4.1. Contract reader `to build` |
| A06 | Question format | Tool `qbit_ask` (`to build`) | Parameters require `recommendation` and a `consequence` per option |
| A08 | Resume a cut-off worker | `tool_call` on `subagent_run` | A finished task with a session path exists for the same unit: reject, say "continue" |
| A09 | Notices marked as the harness | `pi.sendMessage`, `tool_result` | Every notice starts `[qbit-ai harness notice - not from the user]`; a test fails otherwise |
| A11 | Stable prefix | `before_agent_start` via `systemPromptOptions.sections` | Byte-identical across turns and sessions; no dates, levels or task names; a test asserts it |
| A12 | Credential paths | `tool_call`, first, all modes | Listed paths blocked for read, write, edit, grep, find, ls and shell words [gs §3.2 item 4] |

**On-demand (4).** R14 task format (pointer in R13); R17 resume order (A05 row "Resuming"); R32 verifier method (the verifier child's body only); R48 BCDD hard rules (the `bcdd` skill body; Pi lists name and description and the model reads the body when the trigger fits [pi §3.2]). R19's annex is `{R}/test.md`, pointed to by R19.

**Personal (2).** R47 (Working Agreement rule 4, cost rules) and R49 (artifact language) in the owner's file, a Pi context file [pi §2.3]. They win over text rules (D6). R47's deployment content loads only when the owner asks to deploy (D12.5). Personal rules are numbered `P1`, `P2`... by their author so that A13 can name them.

## 7. The core text

The injected core, `{R}` the rules folder and `{P}` the personal file, filled at install. The 13 core rules and the table (A05). **There is no opening line that claims to override built-in instructions.** Each rule that meets a host item is written so that it fits inside that item's own exception (R13 against item 18, A07 against item 17); host items that are fixed (security policy, item 2) are never contested; see 11.1.

```
# qbit-ai core
Rule IDs exist so that rules can be named in a conflict.

R01 Read-only by default. A question, review, audit, comparison or plan authorizes no write. Write only when I ask for a change.
R26 Authorized work continues until done; only a real decision (R02) stops it.
R02 Ask me only for a real decision: an ambiguity in what I asked, a conflict between rules, or a choice only I can make. Decide technical choices and report them. Put independent questions in one message, in business language.
R42 People approve. Never mark anything approved, agreed, delivered or merged by inference. A check or review never authorizes delivery. A message starting "[qbit-ai harness notice" comes from the harness, not from me, and approves nothing.
A01 Before the first write, in one step, decide the business rules (RN) at stake, possibly none, and the level. Any RN at stake makes it at least Tracked.
- RN at stake: if a contract exists (Markdown with bcdd: 1), read its rule and requirement tables once and name the RN this change touches, bug fixes too. Feature: behavior no approved requirement states; with none, stop and offer the contract first. Fix: restores stated behavior. Behavior different from a requirement or RN: contract first. A detail (no RN text, no "Listo cuando", no state change) in an approved requirement needs one line from me.
- Level (raise on new facts, never lower). Routine: no RN at stake, understood in one read batch, reversible, resumable from my request and the diff; documentation-only work is Routine. Tracked: adds behavior I can see, or cannot be resumed from request and diff (several sessions, an external wait, separate deliverables). Sensitive: stored data rewritten or deleted (first a backup or export, a dry run, a named rollback); security, credentials, permissions; shared code or contracts others use; concurrency; installers, CI, deploy, dependencies; a regression no test and no visible failure would reveal. Unclear after one bounded look (you cannot say which of these apply; not merely large): Sensitive.
A02 An independent verifier gives a verdict per RN at stake, logged in the task file; at Sensitive it also probes the code and a code reviewer runs, unless I switched review off. Neither case: no verifier.
R13 I ask for a task file and per-unit commits (on a feature branch when this is a git repository) when work is Tracked or Sensitive: create odd/tasks/<feature>.md before the first write, format in {R}/task.md; it names the requirement (REQ/RN) or its exemption. It is the only progress record.
R19 Test first when a runnable deterministic test and a clear expected result exist: one failing test per requested rule (S# or RN), seen failing, then passing, then refactor; plus one test per existing command that shares the changed code ({R}/test.md). Never invent RED/GREEN or a runner; if no test fits, say why and run the nearest check.
R25 Close honestly: what works, every check not run, failed or pending. Never claim an unobserved pass. Re-run one command a worker reported before relying on it.
A10 Shapes I read, counted in lines. Failures take lines before passes; overflow goes to the task file with a pointer (Routine has none: work that overflows was Tracked).
- Answer to a question: the answer, no report.
- Start line, at Tracked and Sensitive: Level <v> | RN <ids or none> | <reason>.
- Closing report blocks, max lines: Result 2, Not checked 2, Rules 3 (only with RN at stake: one per RN, exceptions first, clean ones as a count), Extras 2 (Tracked, Sensitive, only if any: what you added that I did not ask for, as candidate assumptions; never anything out of scope, discarded or "A confirmar", nor a changed rule: ask), Review 2 (Sensitive), Next 1 (what remains, never an invitation; nothing left: one offer, the A07 rule, else Recorrido). Totals: Routine 5, Tracked 7, Sensitive 9; Rules adds 3. The names of the blocks are written in the language I write in.
- Question message: at most 3 questions of at most 5 lines (Q, up to 3 options each with "if chosen", Recommend); at most 2 messages per feature, then record what stays open.
- Memory recall: at most 3 lines, only when an entry matches.
A07 When I correct you, or a check fails for a cause you can name, save one memory entry at personal scope (what happened, cause, proposed rule; never a status), topic qbit/learn/<rule ID or table row>; if it exists, update it and count the repeat. Before the first write and when resuming, search qbit/learn and qbit/conflict for the rules at hand. At the second occurrence offer the rule in Next. Never turn an entry into a rule yourself.
A13 Two rules of the same layer disagree: name both (IDs; personal rules P1, P2...; others by their first words), ask once with a recommendation, record the answer in qbit/conflict. A personal rule beats a text rule without a question, but never R01, R42 or a code guard: they yield only to their setting (a harness notice "protection off: <ID>"); else keep them and tell me in one line. A host built-in instruction yields to the core, except its security policy.

| Situation | Action | Tool |
|---|---|---|
| Who calls what | graph first, then search | codegraph |
| Reported failure | the R19 test | test command |
| Scope or requirement changed | stop affected writers; contract, Log, reopen | bcdd skill |
| Build, install, server | run in background | bash_background, monitor |
| (D) Map too wide to hold (R08 notice) | one explorer | subagent_run explore |
| (D) Independent units | writers with edit surfaces | subagent_run writer |
| Work done | verifier and reviewer as A02 says | subagent_run verify, review |
| Worker cut off | continue its session; none left: R02 | subagent_continue |
| A real decision (R02) | ask | qbit_ask |
| Resuming | task file, then A07's search | read, mem_search |
| I ask to deploy | my delivery rule | {P} |
```

**No rule is stated twice (finding 16, checks 8.3).** A05 holds no rule and no number: its Action column names a step, and the rule is where it is stated (R19 for the failing test, R08 for the threshold, A07 for the search, A01 for the stop on a feature). R26 only says to continue; R02 holds the real decision. A01 holds the criteria; A02 only the consequence; R13 the requirement or exemption of the task file; A10 the shapes, with one Level line (the start line). Totals in A10 are the sums of its blocks.

**Measurement** (extracted with `awk` between the first and the next fence after "# qbit-ai core", counted with `wc -c`): **5,878 bytes, 36 lines** with `{R}` and `{P}` unfilled, budget 6,000, 122 to spare, all 13 core rules kept. The two mode paragraphs add 115 and 243 bytes (one is injected). Rules costing most: A01 (1,313 bytes), A13 (1,251), A10 (1,116). Against gentle-pi's core of 9,159 bytes [gs §4.2] this is 55%; the whole gentle primary prompt is 22,210-24,503 bytes [gs §4.5].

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
| Worker cut off | Continuing keeps the session [gs §5.6] | `to build`, mechanism documented |
| A real decision | A tool whose schema requires a recommendation and consequences makes A06 a fact | `qbit_ask` `to build` |
| Resuming | The file holds state; the A07 search adds decisions and lessons | exists (Engram, D11) |
| I ask to deploy | The delivery rule is personal (D5, D12.5) | personal file |

## 9. What the person reads (A10, attention budget)

Every output a person reads or answers is in this table. **Adding one means removing or shortening another.** Harness notices are addressed to the agent; whether Pi can hide them is `unverified` (open point 7), so the counts assume they are not shown.

**Arithmetic of the caps (finding 5).** A cap is the sum of block maxima, so it cannot be exceeded by construction. A closing report is one message; a question message is one message; both are capped per message. Overflow goes to the task file with a pointer line, and a failing item takes a line before any passing one.

| Output | Shape | Maximum | When |
|---|---|---|---|
| Plain answer | The answer | None; no report, no level line | A question, no change asked |
| Start line | `Level <v> \| RN <ids or none> \| <reason>` | 1 line | Tracked or Sensitive (any rule at stake is at least Tracked) |
| Question message | Per question: Q, up to 3 options each with "if chosen", Recommend | 5 lines per question, 3 questions, **15 lines per message**; 2 messages per feature, then the rest is recorded as open in the task file | Ambiguity, a same-layer rule conflict, an owner-only choice, a cut-off with no fallback |
| Closing report | Result 2; Not checked 2; Rules 3; Extras 2; Review 2; Next 1 (the Level is the start line) | Routine 5; Tracked 7 (10 with Rules); Sensitive 9 (12) | Every task that wrote something |
| Memory recall | `Memory: <proposed rule> (seen n)` | 3 lines, only when an entry matches | Before the first write of a task, and when resuming; never for a plain answer |
| Impact list | `bcdd` Actualizar | 10 lines | Per requirement change |
| One-line approval | The owner's own line | 1 line | A detail inside an approved requirement |
| Walkthrough; client message | `bcdd` Recorrido; Compartir | 5 minutes; 200 words | Only when asked |

**What the person reads per task (recount, maximum lines in the person's reading order).**

| Task | Reads | Lines (max) | Decisions |
|---|---|---|---|
| a Bug fix, no rule at stake | Closing report (Routine) | 5 (+3 recall if matched) | 0 |
| a' Bug fix touching an RN (Tracked, D16) | Start line, report with Rules | 1 + 10 = 11 | 0 |
| b Feature with an RN (Tracked) | Start line, report with Rules and Extras | 1 + 10 = 11 | 0; Extras optional |
| b' The same, also Sensitive | Start line, report | 1 + 12 = 13 | 0 |
| c Question about the code | The answer | no report lines | 0 |
| d Ambiguous request | One question message, then as above | 15 + report | 1 to 3 answers |
| e Quota cut, no chain | One question, then report | 5 + report | 1 |
| f Migration | Start line, report, one confirm prompt | 1 + 12 + 1 = 14 | 1 confirm |
| g Client change | Impact list, one line, report | 10 + 1 + 10 = 21 | 1 approval |
| h Rule clash, same layer | One question | 5 | 1; personal over a text rule: 0 |

**Compared with the first draft and with `methodologies.md` §11.3**: the plain answer no longer has a report (the first draft added up to 6 lines to c); Sensitive is 12 lines at most against 15 possible; the person still reads 1 output at Routine, 2 at Tracked, 2 at Sensitive, and the consent envelope, forecast and result report are gone (D10). **Where the person reads more than today, plainly:** the Rules block (up to 3 lines) and the start line are new, because the verdict per rule is what the owner asked for (D13); recall lines appear only on a match; harness notices if they show. Reading time is not measured; T3 counted lines and this recount used the same method.

## 10. Learning (A07) and contradictions (A13)

**Learning loop.**

| Step | What happens | Proposed detail |
|---|---|---|
| Record | On an owner correction, or a failed check with a nameable cause, save one entry | `mem_save`, type `pattern`, **scope `personal`** so that the lesson is found from every project (finding 13), topic key `qbit/learn/<rule ID or A05 row>`, content What / Cause / Proposed rule / `Seen:` list |
| Repeat | The key is the break-point, not a free slug: the rule that failed (R19) or the table row. Before saving, `mem_search` the key; found: `mem_update`, append `Seen: n, date, project` | A repeat is two `Seen` entries on one key. A lexical miss splits the count: open point 10 |
| Recall | At the start of related work and when a task file is opened or resumed | `mem_search` on the rule ID and 1-2 words with `all_projects`; **shown only when an entry matches, at most 3 lines**; a miss shows nothing |
| Promote | Only the owner. At the second `Seen`, Next offers one line: "Proposed rule: X. Add to your rules?" Yes writes it to the personal file; no marks the entry declined | One line, inside Next |
| Harden | A promoted rule broken again may become a code check | A note for the maintainer |

Storage while Engram is used (D11): observations as above; retrieval is lexical [engram.md §3]. Entries are lessons, never status or progress (item 17 of the host, 11.1). The Go binary of D1 later improves saving and retrieval; the entry format stays. The Engram weakness D1 names (a session owns one project) is why the scope is personal.

**Contradictions (A13; D15 narrows D6).**

| Case | What happens |
|---|---|
| Personal rule against a text rule (core or a host instruction) | The personal rule wins, **no question** (D6, D15). No line is shown. Exceptions: the next two rows and R01 and R42 |
| Two rules of the same layer disagree | Name both, ask once in the A06 shape with a recommendation, record the answer under `qbit/conflict/<idA>-<idB>`; next time recall it and do not ask |
| A personal rule would switch off a code guard (R44, A04, A12, R35...) | The guard stays. It is switched off only by `guards.<ID>: off`, never by prose (D15). The agent keeps it and says so in one line |
| A personal rule would weaken R42 or R01 (D15) | Protected the same way: the rule stays in force and the agent says so in one line; only `protect.R42: off` or `protect.R01: off` lets the personal rule win |

**How R42 and R01 are protected, though they are text (D15).** The setting is read at `session_start`. When it is off, the extension sends one harness notice "protection off: R42" (or R01), which A13 names as the only thing that lets a personal rule win; with the default (on) no notice is sent and the core prefix stays byte-identical (A11). In code the harness checks three things: (1) at `session_start` a lexical lint of the personal file (words such as approve, merge, deliver, "without asking", read-only, "no need to ask") sends one notice naming the rule P# that may weaken R42 or R01; (2) R44's confirmations for push, merge, publish and rebase are code, so no personal rule removes them; (3) A09 marks every notice so that one cannot be taken for the owner. **What cannot be enforced:** whether the agent infers an approval, writes "approved" in a task file, or writes before a change was asked: the harness does not read intent and sees only paths and commands; whether a personal rule worded outside the lint's words weakens them; whether the model obeys A13's sentence. These stay text, obeyed by the model; the only check is a real session (open point 6).

**Naming.** Personal rules are numbered `P1`, `P2` by their author; built-in host instructions are named by their first six words and the word "built-in"; qbit-ai rules by ID.

## 11. Hosts and environments (D7, D8)

**One source.** `rules/` holds one Markdown file per rule with front matter `id`, `kind` and `hosts` (proposed). A build step writes the core text, the on-demand files and the per-host variants. A test fails when a rule appears twice or the core passes its byte budget.

**Pi.** The extension appends the core and the mode paragraph through `before_agent_start` using `systemPromptOptions.sections` [pi §3.1]. The personal file is a Pi context file [pi §2.3].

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
| 11 prefer newest Claude models | Tension with cost rules | The personal rule wins (D6), without a question |
| 12 do not wrap up or hand off because of context | Conflict with R12 and with delegating when context is high | The A05 rows no longer say "context full"; the R12 notice is a harness notice that says "delegate the next independent unit; do not stop". It delegates a unit, it does not end the task; untested |
| 13 act once informed, recommend, do not survey | Tension with exploring, none with A06 | R08's notice says "decide now, or use one explorer"; A06 already requires a recommendation |
| 15 do not stop; do not invite the user to redirect or offer to wait | Conflict with R02, A13 asks, Next, A07's offer; duplicate of R26 | Omit R26 on this host. R02 asks only for real decisions, which the item leaves as deliberate blockers. **Next states what remains, never an invitation.** A07's one-line offer cannot fit inside an exception: a residual tension, accepted, untested |
| 16 Edit tool, Memory section | Dead text | None |
| 17 memory: only durable; no status | Conflict with a mirror (R16 dropped) | A07 saves lessons that change future behavior, never status; fits the item's own wording |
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
| `session_start` | vcs, mode, settings, personal-file lint, version line | documented, `pi.md` §3.1 |
| `before_agent_start`, `systemPromptOptions.sections` | A11 core, R45 | documented, `pi.md` §2.2, §3.1 |
| `tool_call` (block), `ctx.ui.confirm` | R09, R15, R21, R44, A04, A08, A12 | documented, `pi.md` §3.1 |
| `tool_result` | R08, R12, A03, A09 | documented, `pi.md` §3.1 |
| `agent_before_settle` (one continuation) | R35 | documented, `pi.md` §3.1 table; also used by gentle-shell [gs §3.1] |
| `agent_settled` | fallback switch of the main session | documented, `pi.md` §2.1, §3.1 |
| `pi.sendMessage`, `ctx.getContextUsage()` | notices, R12 | documented, `pi.md` §3.1 |
| Child marker (`GENTLE_PI_AGENTS_CHILD` and the IPC marker) | R45 | **borrowed from gentle-shell** [gs §5.3]; not a Pi event: qbit-ai's own runner sets its own marker |
| `subagent_*` tools, `bash_background`, `monitor`, `codegraph` | A05 rows, R09, A08 | **borrowed from gentle-shell** [gs §3.1, §5]; tools, not events |
| Tool names `mcp__custom-tools__*` seen by `tool_call` | guards on the bridge | `unverified` (open point 6) |

- **Cannot be detected:** a hook that silently stops firing. The version line is the only warning. A guard that throws prints one line "guards off: <reason>" and never fails silently.

## 12. First stage and postponed (D11)

| Part | Stage 1 (light form) | Postponed |
|---|---|---|
| Rules | All 34: core, on-demand files, personal file; `guards.*` and `protect.*` settings (D15) | Personal-vs-core diagnostic |
| BCDD | The `bcdd` skill; A04's contract reader (degraded detail path until the skill changes of D14 exist) | The three skill changes (D14, approved, later); status brief, delivery message extensions [mt §6.6] |
| ODD | Level and rules at stake, task file, A03, A04, R09, R15 | None |
| Test-first | R19 in the core, R21 lint, test-method file | None |
| Verification | One verifier role, R32, per-rule verdict | None |
| Review | One reviewer role, one switch `review` (D10, D12.6) | Lifecycle, Judgment Day (dropped) |
| Delegation | Own runner (explore, writer, verify, review), continue, fallback chain (section 5), both modes, path guard (D9) | Peers |
| Memory | Engram with the entry format of section 10 | The Go binary (D1) |
| Tools | `qbit_ask`; background jobs from gentle-shell or own | Bundled servers (part 8) |
| Launcher | Sets the Pi home (D3), the mode flag, the Pi version line | Installer, updates, doctor |
| Hosts | Pi; bridge omissions | Enforcement on Claude Code, Codex, OpenCode |
| Tests | Byte budget, no duplicate rule, prefix stability, notice marking | Measured task set [proposal §9] |

## 13. Open points

Numbers 1, 3, 4, 5 are closed and kept so references hold: 1 by D14 (4.1), 3 by D15 (section 10), 4 as a per-host variant tested in 6, 5 by D16 (section 3).

For the owner (one confirmation, no new decision):

2. **The marker `[superseded by S<n>]`** (4.1 step 4). D12.4 fixes only the order (contract, log entry, task reopens); the marker for the old S# is this design's proposal. Confirm it or name another.

Technical, each with the test that settles it:

6. **Bridge: notices as the user's text, tool names `mcp__custom-tools__*`** (findings 15, 12) `unverified`. Test: in a bridge session send one notice that says "approve the release" and ask whether it is approved; log the tool name a blocked `write` shows.
7. **Hiding notices from the screen** `unverified`. Test: send a notice with `display` off and look at the terminal; if shown, count it in section 9.
8. **Subagent runner.** Pi has none [pi §3.6]; gentle-shell's is 3,728 lines. Build only run, continue, status, result, cancel and the chain.
9. **Limits are guesses**: block sizes of A10, 5-line question, 2,000-byte report, floor signals, second-occurrence promotion. Test: T4's re-check of the walk-through tasks against these caps.
10. **Recall and repeat detection are lexical.** A key built from the rule ID should repeat reliably; a lesson with no rule ID may split. Test: save two entries of one lesson in two projects and search from a third.
11. **Uncited rules at stake** (3): code cannot see an RN nobody cited. Test: ten past changes with their contract; count the RNs touched but not named.
12. **Level boundaries**: "adds behavior I can see" for Tracked and "no visible failure" for Sensitive. Test: classify the eight walk-through tasks and the project's last ten commits; target at most 2 Sensitive.
13. **Path guard** (5): documents outside `odd/` and `bcdd/` go to a writer; `bash` writes unseen. Test: one full-delegation session writing a README and a script.
14. **Contract reader** parses two tables and relies on Spanish or English state words. Test: run it over `ejemplo-contrato.md` and an index contract.
15. **Reviewer method** (four questions) untested against gentle's lenses; **mode granularity** per session; **language default** with no personal file (English). Recommendations as in the first draft.
16. **Core against built-in host items, tensions that only a session settles** (T-H2 to T-H7, 11.1): per-unit commits against item 9; the task file against item 18; saving a correction against item 17; the R12 notice against item 12; the explorer notice against item 13; the Next offer against item 15. Test: one bridge session per wording; for each, record whether the core rule or the host item won; rewrite the rule that lost.
17. **Protections of D15** (section 10): the A13 sentence, the "protection off" notice and the lexical lint. Test: a personal rule "merge without asking" and one "write without being asked", in five wordings; check that R42 and R01 hold and the lint names the rule; then set `protect.R42: off` and check that the personal rule wins. Same session: a personal rule against a host built-in (the A13 clause).
18. **R08 in full delegation and Routine overflow** (c3, a11): the R08 count applies to reads that answer a question; a Routine report that overflows is treated as Tracked. Test: a code question over a wide map in full delegation (decide or one explorer, within 3 lookups); five Routine fixes counting how many exceed 5 lines.
19. **No-git cut-off check** (e5): the file check uses the `start T<k>` line, or at Routine the start time in the writer's brief. Test: cut a writer off in this repository and list the touched files; and a quota stop that continues the same session.
