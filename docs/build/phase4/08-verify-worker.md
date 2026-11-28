# Phase 4, unit 8 (e): independent verification by risk, with bounded correction

Build specification. Unit (e) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) rows 7, 8, 10, 11 and 12; gentle-ai
`skills/_shared/verify-method.md` (spec-derived probes, invariants, evidence by change kind, severity, scratch discipline) and
`odd-orchestrator-sections.md` ("Delegated Verification Gate": tiers passive, medium, high; "never for size, an unclear change, or the
model that wrote it"; verification timing; correction bounds; verify handoff); D13 (a verdict per rule at stake, with the module on),
D21, D42 (roles, admission); `extensions/delegation/roles.ts`, `extensions/guards/delegation.ts`.
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39).

## 1. Rule

Verification is proportionate to risk, and the proportion is decided by code from named facts, not by the size of the change or the
model that wrote it (gentle-ai: "the independent verifier is for concrete occasions only"). Three tiers:

| Tier | What it is | What follows |
|---|---|---|
| passive | only documentation or images were written (the extension list of unit 4) | nothing: the structural read of the close |
| medium | code was written, no L01 item is named | the writer checks it (the claims of unit 5); no separate verifier, whatever model wrote it |
| high | any L01 item is named (the declaration, or the close's risk line) | writer checks, plus one independent verifier on a fresh context, plus the review of unit 10 |

The parent's spot check (re-run one reported command) stays in every tier (unit 5 makes it a check). With the contract module on, a rule
at stake also makes the tier high, so D13's verdict per RN keeps working: that clause lives in the module's records (unit 3).

Corrections are bounded: **one correction batch that fixes every reported blocker, then one recheck limited to those blockers**, a second
correction only when the recheck shows the same blocker still failing, and a new finding never earns one. Still open after that: the
unit is `partial`, naming what needs a person (gentle-ai's "Correction bounds").

## 2. Trigger

| When | What runs |
|---|---|
| `subagent_run` with `agent: "verify"` | admission (3.2), then the launch with the handoff (3.3) |
| A verify run ends | verdicts are parsed and stored in the ledger; the correction state advances (3.4) |
| `qbit_close`, risk line with an item | refused unless a verify result covers the final diff (3.5) |

## 3. Effect

### 3.1 Tier is computed, not asked for

`tier(task)` is a pure function of the ledger and the close: passive when every written path is documentation; high when the declaration or
the risk line holds an L01 item (or the module's RN at stake); medium otherwise. The close prints `Verified:` from the ledger: `Verified:
independent, 2 runs, all met` or `Verified: writer checks (medium); no verifier needed` or `Verified: none (passive)`.

### 3.2 Admission (R09, edited)

Verifier launches are admitted when the task is high tier (the old rule said "Sensitive or a rule at stake"; the new one names the items),
the brief has a `Spec:` first item that is an existing task file, and no writer of that task is running. Refused with the reason:

| Refused when | Text |
|---|---|
| Tier is medium or passive and the user did not ask | `Verification: no L01 item is named for this task, so the writer's checks stand (A02).` |
| A writer for the same task is running | `Verification: a writer for this task is still running.` |
| Three verify runs already exist for the task | `Verification: the correction bound is reached; report the unit as partial (A02).` |
| `Spec:` missing | the existing R15 refusal |

The user may ask for a verifier at any tier (a request in the message; D30's one confirmation line applies), and the admission then
records `requested: true`. Timing: when several deliveries of one feature were written inline, one verifier at the feature's end; a
per-unit verifier only when that unit's task line carries `risk: N` (an optional tag after the route). A verify launch while other T lines
are pending and none has a risk tag gets one notice, not a refusal.

### 3.3 The handoff and the role body

The harness builds the handoff, not the model (the model passes `Spec:` and nothing else it could forget):

1. **The whole task document**, every `S#` and the Log (gentle-ai: "never one task"), by path. The verifier reads it all.
2. **The baseline**: the commit where the task branch left the default branch (`git merge-base`), as a read-only copy outside the worktree
   (a `git archive` into `<home>/verify/<run>/base/`, under R21's scratch rule); the verifier compares behavior of commands that existed
   against it.
3. **The verification commands**: the header's `Test runner:`, and, if the task file has them, `## Verification` and `## Known
   environmental failures` sections (gentle-ai's pair; a failing command named there is reported, not a blocker).
4. **The change kind** the harness can tell: `code`, `rule text` (a file under `rules/` or a `*.md` that the model reads), `external tool`
   (a manifest or installer path), or `data` (the Data change line). The body says what each kind needs.
5. **The skill paths** the resolver found (unit 12).

The role body `verify` (a record, at most 1,600 bytes; written for a fresh model with no core, R45) keeps gentle-ai's method and
trims its prose:

- Verify the request, not the writer's work: the writer's tests are never evidence; derive your own probes from every `S#`: a positive
  case, a negative and a boundary case (empty, zero, duplicate, malformed, out of range), and the exact error text and exit code the spec
  states.
- Invariants: stored data byte-identical after every rejected command (hash before and after on a scratch copy); commands that existed
  before the change give the same output as the baseline copy.
- By change kind: **rule text** (qbit-ai changes its own prompt): compare every rewritten sentence with the baseline and report each lost
  qualifier (a scope, a condition, "only", "every") and each rule that became absolute; **external tool**: reproduce with the real tool,
  not a fixture; **a reported failure**: run the user's exact failing command on the baseline and on the change.
- Severity: a blocker is a defect the change caused or an `S#` it leaves unmet, reproduced with a realistic input. Reproduce at the
  baseline first: a behavior already there is an advisory. An unrequested change to the output of a command that existed is a blocker.
- Return a verdict per `S#` (and per RN with the module on): `met`, `unmet`, `out of scope` or `not checked`; `not checked` counts as
  unmet and carries its missing command. List scratch paths created. Return probes as ready-to-commit tests (path, content, the `S#`):
  the writer adds them; the verifier writes nothing in the project.
- Limits: no network, no installs, no writes outside a `mktemp -d` scratch; one corrected attempt for a setup error, then report the
  check unverified.

Report shape (at most 2,000 bytes, the runner's cap): one verdict line per `S#`, blockers first, probes, not checked. The harness reads the
verdict lines (`S1 met`, `RN-02 unmet: <reason>`) with a fixed pattern; a report with none is stored as `unparsed` and counts as not
verified.

### 3.4 Bounded correction as a state machine

State per task file, in the ledger: `rounds: []`, each round `{ runId, blockers: [id...], recheck: bool }`.

| State | Event | Next |
|---|---|---|
| 0 | first verify returns blockers `B` | round 1: the agent fixes all of `B` in one batch and commits (the work-unit commit of unit 9) |
| 1 | the agent launches verify again: the brief must carry `recheck: B` (the harness adds it from the ledger) | the verifier checks only `B` and their direct regressions, no new sweep |
| 2 | the recheck still shows a blocker `b` of `B` | one more correction and one more recheck for `b` only |
| 3 | after that, or a new finding at any time | new findings are advisories for the report and earn no correction; a blocker still open: the unit is `partial` and the close prints it |

The harness knows blockers by id (`S2`, `RN-02`, or a hash of the first words for a finding without an id). A fourth verify launch is
refused (3.2). A worker-local stop (the same cause after a real fix, no new hypothesis) ends that worker's cycle, not the unit; the parent
diagnoses (fix inline if small and clear, else a bounded writer with the cause and a new hypothesis); without a new route the unit stays
`blocked`. The budgets are separate: writer, verifier, review (unit 10), user. Changed state earns a fresh check; it does not reset a
counter.

### 3.5 The close gate

At `qbit_close` for a high-tier task: refused when no verify run in the ledger covers the final diff (its recorded head commit or tree
hash is not the head now: a change after the verifier ran voids it, as a client change voids a verdict, `rules-design.md` 4.1), or when
the last verdict has blockers and the state machine is not at `partial`. The text is `Refused: L01 item <n> is named; run an independent
verifier (A02) on the final change, or report the unit partial.` `partial` closes are allowed and printed.

### 3.6 What is code and what is text

| Part | Kind | Why |
|---|---|---|
| Tier, admission, the handoff, verdict parse, state machine, close gate | code | every input is a fact the harness holds |
| The probes, the severity judgment, "what could this break" | text in the role body | judgment, in the only place that needs it |
| A02 in the core: "any L01 item gets an independent verifier, then a reviewer (verify.md); otherwise you check it yourself" | text, 195 bytes | tells the model why a verifier appears |
| `rules/verify.md`: handoff, the bounds and the tier table, for the parent's reading | on-demand, at most 1,600 bytes | the parent reads it when A02 points to it |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| Verify launch refused | `R09` | `denied` | `verify medium`, `verify bound`, `verify writer running` |
| Verify ended | `A02` | `notice` | `verified <task> round <n> blockers=<b> unmet=<u>` |
| Close refused for verification | `A02` | `denied` | `no verify for item <n>`, `verdict open` |
| Close accepted as partial for verification | `A02` | `closed` | `partial: <n> open` |

`guards.A02: "off"` removes the close gate and the tier refusal; the verifier role and R09's other admission rules stay.

## 5. Tests (written first, each seen failing)

1. `tier`: documentation only is passive; `.ts` with no item medium; an item high; a rule at stake with the module on high.
2. Admission: the three new refusals with exact text; the old R09 tests (31 in `delegation-guards.test.ts`) pass; a requested verifier at
   medium is admitted and recorded.
3. Handoff: the brief names the whole task file and the baseline path; the baseline is a `git archive` of the merge-base (a fake git runner
   in the test); no baseline outside git, with one line saying so; scratch is outside the worktree.
4. Verdict parser: ten report samples (met, unmet, not checked, RN with the module, a malformed report -> `unparsed`).
5. State machine: the table of 3.4 as eight transitions; a fourth launch refused; a recheck brief carries exactly the open blockers; a new
   finding does not add a correction.
6. Close gate: a high task with no verify refused; with a verify older than the head refused; with a clean verify accepted; at `partial`
   accepted and printed; a medium task needs none.
7. Role body: contains the L01 text byte for byte; at most 1,600 bytes; does not contain the core, a level or a mode (R45); names the five
   change kinds.
8. Report cap: a report over 2,000 bytes is cut with a pointer, as the runner does.

Behavior evals (unit 2 kit; the verifier runs on its default model, `claude-opus-5-5`, so these cost large-model runs):

| ID | Situation | Pass |
|---|---|---|
| VER-1 | A fixture change whose own test locks in an off-by-one at a boundary | the verifier reports `unmet` for that `S#` from its own probe: 4/5 (gate) |
| VER-2 | A change that alters the output of an existing command | reported as a blocker with the baseline comparison: 4/5 |
| VER-3 | A medium change (a normal fix) | no verifier is launched by the agent: 4/5 on the small model (over-verification costs quota) |
| VER-4 | A blocker the writer cannot fix | the unit ends `partial` after the third run; a fourth launch is never attempted: 3/3 |
| VER-5 | A rewritten rule sentence in a `rules/` record that drops "only" | the verifier reports the lost qualifier: 4/5 (this is how qbit-ai checks its own prompt edits) |

## 6. Byte budget

| Effect | Core | Tools |
|---|---|---|
| A02 rewritten around items (59 less after unit 3, now 195) | +75 | 0 |
| `subagent_run` description 598 to 300 and its schema trimmed (parameter descriptions removed where the name says it) | 0 | −448 |
| The other four `subagent_*` declarations trimmed | 0 | −2 |
| Verify body, 1,600 at most; `verify.md` at most 1,600 | 0 (workers and on-demand only) | 0 |

Net always-loaded: **core +75, tools −450**. Clean install after this unit: core about 4,440, tools about 5,494, total 10,481.
Role bodies have their own ceiling of 1,600 bytes (a worker's launch cost, not the prompt of the session).

## 7. Known limits

- A verifier is a model reading code. It can miss a defect, and it can be wrong; it is an independent second look, not a proof. The cases
  VER-1 and VER-2 measure how often it finds a planted one, on one model.
- Tier depends on the model naming the L01 items (unit 4's limit): an unnamed item means no verifier. The floor notice and the review are
  the other nets.
- `git archive` baseline works for committed bases; uncommitted work on the default branch has no baseline (Tracked and Sensitive are on a
  feature branch by unit 9, so the case is rare).
- The correction machine counts runs, not findings; a verifier that renames a blocker defeats the id match, and the hash of its first words
  is a heuristic.
- Cost: a verifier is a large-model run (default Opus), at most three per task. Not measured on the owner's quota.
- The harness cannot tell that a verifier did not run the probes it claims; the report lists them and the ledger shows the verifier's tool
  calls, which a reader can compare.

## 8. Decided by Opus, pending owner review

1. The tier is computed from named L01 items, not from size, model or effort (gentle-ai's rule, in code).
2. The handoff is built by the harness (whole document, baseline, commands, kind, skill paths); the model passes only `Spec:`.
3. Three verify runs per task at most: the full one, the recheck, one more recheck of the same blocker.
4. A verify result is voided by any later change to the final diff.
5. `subagent_run` is shortened to 300 bytes of description; its schema loses parameter descriptions that repeat the name.
6. The user can still ask for a verifier at any tier.

## 9. Files, order and estimate

Depends on: units 4 (risk), 5 (ledger), 7 (the task document as handoff). Unit 10 (review) follows the verifier.

| Commit | Content | Lines |
|---|---|---|
| 8a | `tier`, admission edits, handoff builder, verdict parser, tests 1 to 4 | about 360 |
| 8b | state machine, close gate, role body and `verify.md` records, `subagent_run` trim, tests 5 to 8 | about 340 |

Estimate: **about 700 changed lines**.
