# Classification of the 50 existing rules

Status: **approved by the owner on 2026-11-25 as the base for the complete design** (`decisions.md` D12), with one change: R19 test-first is core, not on-demand. Rules can still be adjusted in the design. The six questions of section 4 were answered; see D12. Task T1 of `odd/tasks/rules-design.md`. No rule text is written here; that is T2.

## Summary

- 50 existing rules: **6 keep, 18 merge, 15 change, 11 drop.**
- 13 rules are added for gaps. Result: **34 rules** (21 survivors + 13 added), down from 50.
- By kind: **15 code, 13 core, 4 on-demand, 2 personal** (after the owner moved test-first to core).
- **37 of the 45 open contradictions are closed on paper**; 8 stay open. Gaps G1, G2, G3 are closed.
- The owner is asked **6 short questions** (section 4). Nothing that guards data, credentials, writes or honest reporting is dropped (S6).

## 1. Criteria and how to read the table

1. Every rule exists once (S3). A merge names the surviving rule.
2. Bureaucracy only where it pays (S7): a step stays if it prevents a costly error or saves the owner reading.
3. S6: a rule that guards against data loss, credential exposure, unrequested writes or dishonest reporting is never dropped. It moves to code or core.
4. Rules written for a contributor community or several reviewers are dropped or made on-demand.
5. D9: delegation rules must serve organic and full delegation with one text.
6. D10: review rules R34-R43 shrink to what one independent reviewer needs. No lifecycle.
7. D5: anything specific to the owner goes to the personal layer. D6: only what can never be absent goes to the core.
8. Kind: **code** (breach is costly and detectable from a tool call or readable state), **core** (never absent, not detectable), **on-demand**, **personal**, **none** (dropped). A merged row shows the kind of its target.
9. Host (`claude-bridge.md` §9, 19 items) applies to text rules only: "new", "duplicate of N", "conflict/tension with N". Code rules show "—". Claude Code's preset may change without notice (`claude-bridge.md` §5), so this column needs a check per host and model family.
10. Closed IDs come from `methodologies.md` §10: C, X, N, B, K1; **dcN** is double claim N of §10.5 (not decision DN); G is a gap. "Closed" means the verdict removes one side of the conflict or fixes one answer. T3 tests it.

## 2. The 50 rules

| ID and rule | Verdict | Kind | Host | Closes |
|---|---|---|---|---|
| R01 Read-only unless change authorized | KEEP | core | new | — |
| R02 Ask once on ambiguity; batch decisions | CHANGE: ask only a real decision (ambiguity, rule contradiction, owner-only choice); batch independent ones | core | conflict with 15: "I ask you to stop and ask me when a request is ambiguous" | C7 |
| R03 Explore only to decide or route | MERGE into R08 | code | — | — |
| R04 Small or large by resume test | MERGE into A01 | core | see A01 | — |
| R05 Six high-risk items | MERGE into A01 (one list, the Pi wording with unvalidated writes) | core | see A01 | N4, C5 |
| R06 Risk line closes every code change | MERGE into A10 (the level is one line of the fixed closing shape) | core | see A10 | — |
| R07 Inline evidence budget | MERGE into R08 | code | — | — |
| R08 Map with one read-only explorer | CHANGE: one rule for exploring; budget is a measured notice, not text | code | tension with 13 ("explore first"): explore only to decide | — |
| R09 Writer only for a named reason | CHANGE: one admission rule; named reasons cover both modes (D9) | code | — | X15 |
| R10 Edit surfaces on every writer launch | MERGE into R09 | code | — | — |
| R11 Parallel writers, disjoint surfaces | MERGE into R09 | code | — | — |
| R12 Context backstop delegates next unit | KEEP | code | notice text conflicts with 12: send it as a harness notice (A09) | — |
| R13 Track before first write | CHANGE: only at level Tracked or Sensitive (A01); the file is the only record | core | conflict with 18: "I ask for a task file for work that spans sessions" | — |
| R14 Feature document format | CHANGE: add the REQ or RN field (A03) | on-demand | new | — |
| R15 Hand off by reference, `Spec:` line | KEEP | code | — | — |
| R16 Mirror refreshed per transition | DROP: a copy of the file | none | — | X6, dc3 |
| R17 Resume order | CHANGE: read the task file first, then one memory lookup | on-demand | new | — |
| R18 Visible `todo` projection | DROP: a third copy of the file | none | — | X6, dc3 |
| R19 Test-first, RED then GREEN | CHANGE: one cycle, no switch; probes may become tests; "requested rule" means an S# or an RN | core (owner, D12) | new | N7, N8, C13, X5 |
| R20 Differential check against base copy | MERGE into R19 (copy of the base commit in scratch; never stash) | on-demand | see R19 | C11 |
| R21 Scratch outside worktree, never delete | KEEP (test lint) | code | — | — |
| R22 Reproduce a reported failure first | MERGE into A05 (one row of the table) | core | see A05 | — |
| R23 Work-unit commits of about 400 lines | MERGE into R44 (line count is a notice, never a stop) | code | see R44 | C6, N9, dc5 |
| R24 Delivery strategy menu | DROP: built for team reviewers; publishing is the owner's call (R42) | none | — | X14 |
| R25 Close honestly, no invented pass | CHANGE: add the spot check of worker reports (R28) | core | duplicate of 10: omit on that host; keep the fixed shape (A10) | — |
| R26 Authorized work continues | KEEP | core | duplicate of 15: omit on that host | — |
| R27 Verification tiers | MERGE into A01 (the level selects the check) | core | see A01 | N3, N5, N10, C4 |
| R28 Parent spot check in every tier | MERGE into R25 | core | see R25 | — |
| R29 One verifier at feature end | MERGE into A01 (Sensitive gets one independent check) | core | see A01 | — |
| R30 Verify handoff contents | MERGE into R32 | on-demand | see R32 | — |
| R31 Correction bounds, then `partial` | MERGE into R32 | on-demand | see R32 | — |
| R32 Verifier method, verdict per S# | CHANGE: verdict per S# and per RN; one scope rule; does not re-run the writer's suite | on-demand | new (loaded by the verifier child only) | N1, N2, C12 |
| R33 Writer runs Verification commands | MERGE into R19 (known environmental failures are reported, not hidden) | on-demand | see R19 | — |
| R34 RDD switch is user-owned | MERGE into R35 | code | — | C15 |
| R35 Enter review only when due or asked | CHANGE: review at Sensitive or on request; one independent read-only reviewer with a fixed method; notice when Sensitive work closes unreviewed; owner can switch it off | code | — | C2, X3 |
| R36 Agent chooses the lenses | DROP: one reviewer, fixed method (D10) | none | — | C1 |
| R37 Consent per candidate | DROP: lifecycle (D10); the reviewer writes nothing | none | — | — |
| R38 Freeze, forecast, refuter, burn | DROP: lifecycle (D10) | none | — | C9, C14 |
| R39 Stop reason codes | DROP: lifecycle (D10) | none | — | — |
| R40 Normalize before freeze | DROP: lifecycle (D10) | none | — | — |
| R41 Candidate is a commit or slice | MERGE into R35 (the reviewer gets the change since the base) | code | — | — |
| R42 Review never authorizes delivery | CHANGE: widen to "people approve": nothing is marked approved, agreed or delivered by inference | core | new | — |
| R43 Stop hook reminds of due candidates | DROP: per-turn hook; the R35 notice covers it | none | — | X12 |
| R44 Never commit unless asked; destructive guard | CHANGE: one commit-authority rule (absorbs R23); the destructive-command guard stays code | code | tension with 9: phrase unit commits on a tracked feature branch as the user's standing request | N6, dc7 |
| R45 Orchestrator rules not for workers | KEEP | code | — | C8 |
| R46 Judgment Day, two blind judges | DROP: a second review mode; D10 allows one reviewer | none | — | X13, dc8 |
| R47 Working Agreement and always-on rules | CHANGE: split. Rule 5 goes to R42; rules 1-3 to R48, A02, A04; rule 4 and the cost rules stay personal (D5) | personal | n/a | — |
| R48 BCDD hard rules, states, approvals | CHANGE: one meaning of "approved" (state Aprobado); one concept of "assumption" | on-demand | new | X1, X7, dc4 |
| R49 Artifacts in English by default | CHANGE: the default language is the owner's choice (D5) | personal | n/a | X8, dc9 |
| R50 Lossless relay of blocking prompts | DROP: forbids a recommendation and lengthens replies; A06 replaces it | none | — | C16, X9 |

S6 check: no dropped rule guards data loss, credentials, unrequested writes or honest reporting. R16 and R18 are copies; the file stays the record. R25, R26, R01, R44 stay.

## 3. Rules to add

Each is a gap, not a rewrite. Texts are T2.

| ID | Rule to add | Kind | Closes or answers | Absorbs |
|---|---|---|---|---|
| A01 | One risk level (Routine, Tracked, Sensitive) drives tracking, verification and review | core | N3, N5, N10, dc1 (`methodologies.md` §10.4, §10.5) | R04, R05, R27, R29 |
| A02 | A business rule at stake raises the level; one verdict per rule at close | core | G1, X4, dc2 | — |
| A03 | The task document names the REQ or RN it implements; a notice when empty | code | G3, X2 | — |
| A04 | An approved requirement must exist before a new feature; reads the contract state | code | G2 | — |
| A05 | Situation, action, tool table | core | S4 | R22 |
| A06 | Question format: business language, a recommendation, the consequence of each option; the ask tool requires the fields | code | X9 and C7 (with R02, R50), C16 | — |
| A07 | Learning loop: record a correction, recall it, the owner promotes it | core | S4; `proposal-rules-and-harness.md` §5.6 | — |
| A08 | Resume a cut-off worker instead of restarting it; fallback chain | code | proposal §6 "Add" | — |
| A09 | Harness notices are marked as the harness, not as the user | code | `claude-bridge.md` §9 items 5 and 6 | — |
| A10 | Attention budget: fixed output shapes, each listed with a maximum length | core | S5; `methodologies.md` §11.3 (reading load never counted) | R06 |
| A11 | Stable, byte-identical prompt prefix so caching works | code | D9 (main agent is about 90% of cost through its prompt) | — |
| A12 | Sensitive-path guard for credentials, carried from gentle-pi | code | S6; `assembly.md` §1 (it exists in code, but is not among R01-R50) | — |
| A13 | A contradiction between two rules is named and asked, never resolved silently; the answer is recorded | core | S4; proposal §5.4; D6 (personal wins) | — |

## 4. What remains open

Not closed by any verdict:

| ID | What | Why it stays |
|---|---|---|
| K1 | No approved requirement, no build, against extras | Needs the owner (question 1) |
| B1-B4 | Contradictions inside BCDD | Inside the BCDD skill, outside this rule set; not re-read here |
| C10 | Shared references index lists an uninstalled file | A gentle-ai packaging fault; disappears only if qbit-ai ships one source |
| X10 | Re-approval on every contract change | Owner (question 2) |
| X11 | Source pointers against unrecorded material | Inside BCDD |
| G4 | Order of contract, log and task when the client changes something mid-feature (dc6) | Owner (question 4) |
| G5 | Deployment is connected to no step | Owner (question 5) |
| G6 | Two rule sets on one machine | Not a verdict: closed by D3 (own home) and D8 (one source) |

Also undecided in D6: a diagnostic that reports personal rules contradicting the core.

Questions only the owner can answer:

1. **Extras (K1).** Keep Working Agreement rule 1 as written, with extras named in the walkthrough as candidate assumptions that you declare? *Recommended: yes.*
2. **Re-approval (X10).** Does a detail change inside an approved requirement need full re-approval? *Recommended: no; one line of approval. A new or changed requirement needs the full one.*
3. **Unclear risk (C5).** When the level is unclear after one bounded look, treat it as Sensitive? *Recommended: yes, the safe side.*
4. **Client change mid-feature (G4).** Order: contract first, then the log entry, then the task reopens? *Recommended: yes; it follows rule 3.*
5. **Deployment (G5).** Keep rule 4 personal and add no deployment step to the workflow? *Recommended: yes; a delivery rule loads only when you ask to deploy.*
6. **Review (R34, R46).** One setting to switch the review off, default on; Judgment Day dropped in version 1? *Recommended: yes to both.*

## 5. Totals

| Measure | Count |
|---|---|
| KEEP | 6 (R01, R12, R15, R21, R26, R45) |
| MERGE | 18 |
| CHANGE | 15 |
| DROP | 11 |
| Rules after classification | 34 (21 survivors + 13 added) |
| code / core / on-demand / personal | 15 / 13 / 4 / 2 |
| Open contradictions closed | 37 of 45 (C 14 of 15, X 13 of 15, N 10 of 10; K1 and B1-B4 open) |
| Gaps closed | G1, G2, G3 (G6 by D3 and D8) |
| Double claims closed | dc1-dc5, dc7-dc9; dc6 open |

Concern for T2: 13 core rules is more than "small". T2 must test them against a byte budget and move any that can be a code check.
