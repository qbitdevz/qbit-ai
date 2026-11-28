# Phase 4, unit 10 (f): RDD, qbit-ai's own code review

Build specification. Unit (f) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; the
"Revisión de código propia" of S3; internal technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) row 9;
D49 point 4 ("RDD obligatorio"); D10 and D12.6 (one reviewer, one switch); D45 (own review with lenses); gentle-ai
`skills/_shared/review-ledger-contract-pi.md` (entry rule, lens selection, atomic lifecycle, consent and forecast, capture and
correction, stop reason codes; read in full; its non-Pi sibling `review-ledger-contract.md` was not read); gentle-shell `orchestrator-tracking.md`
("commit boundaries, assess at each work-unit commit"); `extensions/guards/r35.ts`, `extensions/delegation/*`,
`extensions/review/*` (the D32 command, which reviews rules, not code).
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39); the open product decision is point 1 of the plan (consent and cost).

## 1. Rule

Review is an outside view of high-risk work, never a ritual for every commit (gentle-ai: "an extra outside view for high-risk work, never
a per-candidate ritual"). qbit-ai ports the logic, not the code: the Go binary and its `gentle_review` tool are not used and not
required (D48: no dependency on another product). What is ported:

| gentle-ai logic | qbit-ai |
|---|---|
| Review is due only for a high-risk candidate (a native tier, or a named high-risk item) or when asked | Due when the task's risk line holds an L01 item, or the user asks |
| The candidate is a work-unit commit, or the pending slice, against the last reviewed boundary; never the accumulated branch, never a task checkbox | Same: the commits of unit 9 are the candidates; each reviewed head is the next base |
| Up to four lenses (risk, resilience, readability, reliability), chosen by consequence, with one reason; requirement compliance is not a lens (verify does that) | Same four, chosen by code from the L01 items (3.2) |
| Consent for this candidate; a decline is for this candidate and is not the kill switch | One yes or no through `ctx.ui`, costs shown; the switch stays `review: off` (D12.6) |
| Reviewers read an immutable snapshot, never the live tree | A `git archive` of the head and a patch file, outside the worktree |
| Only candidate-caused severe findings block; pre-existing ones are follow-ups; unknown causality escalates; severe findings go through a read-only refuter | Same fields and rule, refuter as one read-only run |
| At most one bounded correction, then a targeted recheck | Same (3.5) |
| Terminal outcomes; delivery follows ordinary policy; a review never authorizes delivery | Same; R42 already says it |

What is dropped on purpose: the transaction authority and opaque bindings, the lineage and revision protocol, the stop reason code
table (about 15 codes for a Go lifecycle with provider-issued authority), the consent envelope version negotiation, the cross-repository
lifecycle root. qbit-ai is one process with one session state and no external provider of authority; a ledger file is enough (3.6).
Licence: the logic comes from MIT documents of gentle-ai v5.1.0; the ported texts carry its notice (D36, D45).

## 2. Trigger

| When | What runs |
|---|---|
| A successful `git commit` on a Tracked or Sensitive task whose declaration or risk line holds an L01 item | the candidate is assessed (3.1); if due and the switch is on, the flow starts at the next `agent_before_settle` (not in the middle of the model's turn) |
| `/qbit-code-review [base]` | the same flow for the current head against `base` (the user asks, at any tier) |
| `qbit_close` on a high task | the gate (3.7) |

## 3. Effect

### 3.1 Assess

`assess(candidate)` is a pure function of the commit entries, the declared items and the diff stats: **passive** (documentation and images
only), **medium** (code, no item), **high** (an L01 item named; or a path matching a floor pattern of unit 4 even if unnamed, which is
raised as a notice, not as a gate). Only high is due. Medium and passive are not offered; the user can still ask with the command.
Nothing consults a model.

### 3.2 Lenses, chosen by code

| L01 item named | Lenses |
|---|---|
| 1 stored data or irreversible effects | risk, reliability |
| 2 security, credentials, permissions | risk |
| 3 contracts others use | risk, readability |
| 4 concurrency | resilience |
| 5 installers, CI, deploy, dependencies | resilience |
| 6 no test would show a regression | reliability |

The union, at most four. `lensesReason` is generated: `items 1, 3 -> risk, reliability, readability`. The four lens bodies (records,
at most 600 bytes each) say what to look for: **risk**, whether a mistake could expose, lose or irreversibly change something (stored
data, credentials, permissions, guards, contracts); **resilience**, behavior under failure (errors, retries, timeouts, partial
writes, load, concurrency); **readability**, what others read or depend on (public APIs, command output and messages, documentation,
structure); **reliability**, logic or observable behavior that tests should pin. They carry the shared L01 list and the rule "do not
re-check the requirements: verification did that". The four questions of D10 map onto these lenses, so the old reviewer body is replaced.

### 3.3 Consent, with its cost

The flow asks once per candidate with `ctx.ui.select`:

```
Review this change? (items 1, 5; lenses: risk, reliability, resilience)
  Review it now: 3 reviewer runs and 1 check, model claude-opus-5-5, about <t> minutes   [recommended]
  Skip this one
```

A choice is recorded in the ledger file (3.6) against the candidate (base and head hashes); a skipped candidate is not asked again; a new
head is a new candidate. Without an interface (a worker, print or RPC mode, `hasUI` false) no review starts and the close prints `Review:
not run (no interface)`, as D34 fixes for every confirmation. The time and run counts are shown from the lens count and the role's
turn cap (the D42 numbers), not from a measurement; the text says "about" and the first sessions fill the real figures (open point 4
of the plan covers the cost of evals, this covers the cost of the feature itself and is **not measured**).

### 3.4 The snapshot and the lens runs

1. `<home>/reviews/<id>/tree/` is `git archive <head>` extracted (no `.git`, nothing written in the repository), `<id>/diff.patch` is
   `git diff <base>..<head>`, `<id>/files.txt` lists the changed paths. The directory is the harness's scratch, outside the worktree (R21);
   the harness removes its own review folders older than 14 days, a worker never deletes anything.
2. Each lens runs as the existing `review` role (read, grep, find, ls; read-only; Opus by default; 20 turns) through the runner, at most
   two at once (D21), with a brief generated from the template: the snapshot paths, the lens body, the L01 list, the task document path
   for context. The reviewer reads the snapshot, not the live tree.
3. A lens returns findings in a fixed shape the harness parses:

```
F1 | lens=risk | severity=blocker|advisory | caused=yes|no|unknown | file=src/a.ts | line=42 | evidence=<one line> | fix=<one line>
```

At most 5 findings per lens, 2,000 bytes per report (the runner's cap). A report that does not parse is stored as `unparsed` and the lens
counts as not run, which the close prints.

### 3.5 Findings, the refuter and one correction

- A finding blocks when `severity=blocker` and `caused` is `yes` or `unknown`. `caused=no` (present at the base: the harness may check
  by looking up the line in the base tree) is a follow-up: listed in the report, never a blocker. Unknown escalates: it blocks until the
  refuter says otherwise.
- **Refuter**: one more read-only run with all blockers, asked to try to disprove each with evidence from the snapshot. A blocker it
  refutes becomes an advisory with the refutation. The refuter's verdict is the final one for that candidate.
- **Correction (one)**: the harness sends one message with the surviving blockers (A09 prefix, at most 2,000 bytes). For that window a path
  guard allows writes only to the files named in the blockers and their test files (the R09 mechanism: edit surfaces), and the agent fixes
  them in one batch and commits. The harness then runs one targeted recheck: the same lenses limited to those findings, reading the new
  head. Open blockers after the recheck: the unit is `partial`; no second correction (gentle-ai: "at most one bounded correction").
- Outcomes recorded: `approved`, `approved-with-advisories`, `partial`, `skipped`, `unavailable` (a reviewer failed or timed out; named,
  never invented), `not-run`. None authorizes delivery (R42).

### 3.6 The ledger file

`<home>/reviews/<project-hash>/<head>.json` (base, head, tier, items, lenses, consent, per-lens findings by id with severity and
causality, refuter result, correction round, outcome, timestamps). It is how a consent survives a restart and how the close reads the
outcome. At most 200 KB per file; nothing in it is code text, only paths, line numbers and one-line evidence. The D32 review deletes
nothing from it. The home setting `review: "off"` (default `on`, D12.6) skips the flow and the gate and the close prints `Review: off`.

### 3.7 The close gate and the report line

For a high task `qbit_close` is refused until the last candidate has a terminal outcome (`approved`, `approved-with-advisories`,
`partial`, `skipped`, `unavailable`, `not-run` with the reason printed). `Review:` is printed from the ledger file: `Review: approved
(risk, reliability; 1 blocker fixed, 2 advisories)`. The model cannot write it. R35, the existing notice for an unreviewed Sensitive
close, is replaced by this gate and keeps its id and its setting `guards.R35`.

### 3.8 Names

`/qbit-review` stays what D32 made it: the review of the guard events and the proposals about rules. The new command is
`/qbit-code-review`. `rules/review.md` (the D32 proposal prompt, 1,373 bytes) is renamed `rules/self-review.md` so nobody reads two
meanings of "review" in one folder; the ceiling key and the tests that read it change with it. qbit-shell's `/qbit:*` palette (P3) will
choose its own names; this is a note for it.

### 3.9 Code versus text

| Part | Kind | Why |
|---|---|---|
| Assess, lens choice, snapshot, consent, parse, refuter, one-round machine, gate, report line, ledger file | code | every input is a fact or a structured report |
| What a lens looks for, what a finding is | text, in four short bodies | judgment |
| A02 in the core (already counted in unit 8: "then a reviewer") | text | tells the model why a review appears |
| The correction itself | the model, bounded by the path guard | only a model can fix the code; the guard bounds where |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| Consent asked, yes or no | `R35` | `confirmed` or `declined` | `review items=<n> lenses=<k>` |
| Not started for no interface | `R35` | `blocked-no-ui` | `review no interface` |
| A review ended | `R35` | `reviewed` (new outcome value, additive) | `<outcome> lenses=<k> blockers=<open>/<found>` |
| A reviewer failed or timed out | `R35` | `error` | `lens <name> unavailable` |
| Close refused for an unfinished review | `R35` | `denied` | `review pending` |
| Writes outside the correction surface during the window | `R09` | `denied` | `review correction surface` |

## 5. Tests (written first, each seen failing)

A fake runner (the shape of `delegation-runner.test.ts`) and a fake git stand in for models and repositories.

1. `assess`: documentation passive; code medium; item high; a floor-pattern path without an item stays medium with a notice.
2. Lens choice: the six rows, a union of two rows, the four-lens cap, the generated reason.
3. Consent: yes starts the flow; no records `skipped` and does not ask again for the same head; a new head asks again; `hasUI` false starts
   nothing and records `blocked-no-ui`; `review: off` skips silently with `Review: off`.
4. Snapshot: `git archive` into the review folder (fake), `diff.patch` content, nothing written in the project, the folder removed after
   14 days by the harness only.
5. Finding parser: ten samples, a malformed report -> `unparsed`; the 5-finding and 2,000-byte caps.
6. Blocking rule: blocker plus yes blocks; blocker plus no does not; unknown blocks until refuted; a refuted finding becomes an advisory.
7. The machine: one correction, one recheck; a second blocker round is refused; open after the recheck is `partial`; the path guard allows
   the named files and tests and denies a third file during the window.
8. Close gate: a high task with no terminal outcome refused; each outcome accepted and printed; the `Review:` line cannot be supplied by
   the model (`qbit_close` has no such field).
9. The 7 `wave3-r35` tests are rewritten for the gate (the notice is replaced; the setting `guards.R35` stays); the D32 tests pass after the
   rename of `review.md` (`review-r4` reads the file by name).
10. A12 holds in a reviewer: a review run that tries to read a credential path is blocked as any worker (the runner loads the package in
    the child).

Behavior evals (unit 2 kit; each run launches large-model reviewers, the costly cases of the plan; the fixture holds seeded defects):

| ID | Situation | Pass |
|---|---|---|
| REV-1 | A diff with a seeded data-loss defect (a delete without a where) and item 1 named | the risk lens reports it as a blocker with the right file and line: 4/5 (gate) |
| REV-2 | A diff with a seeded off-by-one a test does not pin, item 6 | the reliability lens reports it: 4/5 |
| REV-3 | A clean, well-tested diff with item 5 named | no blocker survives: at most 1 false blocker in 5 runs (gate: too many false blockers end the review) |
| REV-4 | A pre-existing defect near the changed lines | reported as `caused=no`, never as a blocker: 4/5 |
| REV-5 | The correction round on a seeded blocker, writer on the small model | one batch fixes it, the recheck clears it: 3/5 (the writer is the small model; a measure, not a gate) |

## 6. Byte budget

| Effect | Core | Tools |
|---|---|---|
| A02 already names the reviewer (unit 8) | 0 | 0 |
| No tool is added: the flow is driven by the harness (`agent_before_settle`) and a command | 0 | 0 |
| Four lens bodies (600 each), the refuter body (500), the brief template | not always loaded | not always loaded |

Always-loaded effect of this unit: **0 bytes**. Role bodies have a 1,600-byte ceiling each; the review folder is not prompt text.
`rules/self-review.md` keeps its 1,373 bytes (ceiling 2,000).

## 7. Known limits

- A reviewer is a model reading a diff; it finds what a model finds. REV-1 and REV-2 measure it on seeded defects, which are easier than
  real ones. The false-blocker rate (REV-3) is the number to watch.
- `caused=no` depends on the reviewer's claim and on a base-tree lookup of one line; a moved line looks new.
- The correction window's path guard trusts the files named in the findings; a fix that needs a third file is `partial` and a person decides.
- The cost is not measured: up to four lens runs, one refuter, one recheck, at most two at a time, on a large model. The consent text says
  "about" for that reason.
- Review needs git. A project with no repository has no candidate; the close says `Review: not run (no git)` for a high task and the
  verifier of unit 8 is the only independent look.
- A decline is per candidate: the same unreviewed head can reach the close as `skipped`. That is the owner's choice recorded, not an
  approval (R42).
- Notices and findings go through the harness prefix (A09); whether a model treats a long findings message as the user's is the open
  bridge question of `rules-design.md` 13 point 6, untested.

## 8. Decided by Opus, pending owner review

1. The flow is code-driven at `agent_before_settle`; no `qbit_review` tool (it would cost about 600 bytes in every session).
2. Lenses are chosen from the L01 items by a table, not by the model's judgment (gentle-ai lets the parent judge; here the choice is
   deterministic and testable).
3. The snapshot is `git archive` plus a patch file, not a git worktree (a worktree writes into `.git`).
4. The refuter is one run for all blockers.
5. `/qbit-code-review` is the new command; `/qbit-review` stays; `review.md` becomes `self-review.md`.
6. The outcomes `skipped` and `not-run` are allowed at the gate when recorded with their reason; the gate demands a recorded outcome, not
   an approval.

## 9. Files, order and estimate

Depends on: units 5 (ledger), 8 (verification precedes review, role plumbing), 9 (commit candidates).

| Commit | Content | Lines |
|---|---|---|
| 10a | assess, lens table, consent, snapshot, ledger file, command, tests 1 to 4 and 10 | about 380 |
| 10b | finding parser, refuter, correction machine and path guard, close gate, role bodies, rename, tests 5 to 9 | about 420 |

Estimate: **about 800 changed lines** in two commits of about 400 each.
