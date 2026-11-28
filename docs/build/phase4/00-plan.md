# Phase 4 plan: the core and its rules, polished

Build specification, plan of the phase. Task: `odd/tasks/product-parity.md`, P1, specs S2 and S7 (internal technical work on the owner's
own product, exempt from the contract under Working Agreement rule 2). Phase 4 of [product.md](../../product/product.md) section 9
(approved 2026-11-28); D49 point 4: "ODD, TDD, RDD obligatorios e incluidos en el nucleo. BCDD opcional", plus independent verification by
risk and work-unit commits mandatory, and every gentle-ai methodology improved. The owner's inventory is
[methodologies.md](../../product/methodologies.md) (29 practices); the measure is
[context-budget.md](../../product/context-budget.md) (first call 9,595 tokens; qbit-ai adds about 4,800).
Status: written 2026-11-28 on `feat/phase4-spec`. **Documents only; nothing is built.** Every choice marked "decided by Opus, pending owner
review" (D39) is in the unit documents; section 10 lists the five that are the owner's.

## 1. What this phase delivers

A core that is smaller than today's (about 5,000 bytes against 6,149 as injected) and carries more: the four methodologies the owner made
mandatory, each with a code part that does not depend on a weak model remembering text. The work in one sentence per idea:

- Each rule is one record; the core, the role bodies, the tool descriptions and the on-demand files are generated from records, per host (unit 1).
- Rules a harness can check become checks: the declaration's risk items, the risk line, the claims of the close, RED evidence, a verifier by
  risk, the work-unit commits, a code review with four lenses, remote-operation authorization (units 4 to 11). Text keeps judgment.
- The contract method (BCDD) leaves the core and becomes a module; no personal tool is named anywhere (unit 3).
- Behavior is measured with a real model before a text rule stays (unit 2). A weak model that fails a text rule must see it become a guard
  or leave the core (product.md 4.5 N2).

## 2. The units

Letters are those of the request. Numbers are the build order; each unit document follows the wave 1 format (rule, trigger, effect,
events, tests with behavior evals, byte budget, known limits) plus "decided by Opus" and "files and estimate".

| # | Unit | Document | Methodologies rows | Kind of change | Depends on | Lines |
|---|---|---|---|---|---|---|
| 1 | (a) Rule records, generated core per host (Pi now; Claude Code, Codex, OpenCode shapes for Phase 5), core points fixed | [01-rule-records.md](01-rule-records.md) | 27, 29 | code (renderer, parser); text moves | none | 770 |
| 2 | (m) Eval kit and the eval of the two shortened tool descriptions | [02-eval-kit.md](02-eval-kit.md) | 27 | code (runner, assertions); cases | 1 | 620 |
| 3 | (k) BCDD as an optional module; no personal tool named | [03-method-module.md](03-method-module.md) | 4 (BCDD half) | code (gating, a12 message); text leaves the core | 1 | 450 |
| 4 | (b) Task size, one shared high-risk list, risk line; `qbit_close` | [04-size-risk-close.md](04-size-risk-close.md) | 1, 2, 3, 15, 18 | code (declare refusals, close tool, report printing); text shrinks | 1, 2, 3 | 760 |
| 5 | (l) Claims against events (the evidence ledger) | [05-claims-against-events.md](05-claims-against-events.md) | 29 input; new | code (ledger, comparison, scan) | 4 | 620 |
| 6 | (d) TDD with RED evidence recorded and checked at close | [06-tdd-red-evidence.md](06-tdd-red-evidence.md) | 6 | code (evidence parser, close check); one text clause | 4, 5 | 450 |
| 7 | (c) ODD task document, memory mirror, resume reconciliation | [07-odd-task-document.md](07-odd-task-document.md) | 4, 5, 26 | code (mirror, reconcile, resume message); format change small | 4, 6 | 650 |
| 8 | (e) Independent verification by risk, bounded correction (verify worker) | [08-verify-worker.md](08-verify-worker.md) | 7, 8, 10, 11, 12 | code (tier, handoff, state machine, gate); role body text | 4, 5, 7 | 700 |
| 9 | (g) Work-unit commits | [09-work-unit-commits.md](09-work-unit-commits.md) | 14, 24 | code (branch, tree, notices) | 4, 5, 7 | 480 |
| 10 | (f) RDD: qbit-ai's own code review, four lenses, tiers, consent, one correction round | [10-code-review.md](10-code-review.md) | 9 | code (the whole flow); lens bodies text | 5, 8, 9 | 800 |
| 11 | (j) Remote-operation authorization | [11-remote-authorization.md](11-remote-authorization.md) | 22 | code (guard); one text rule | 1 | 520 |
| 12 | (h) Skill registry and intent discovery, generated, no per-session copy | [12-skill-registry.md](12-skill-registry.md) | 16, 17 | code (resolver, hint, builder); one text rule | 1, 8 | 480 |
| 13 | (i) Language boundary and optional persona (off by default) | [13-language-persona.md](13-language-persona.md) | 20, 21 | one text rule, a persona mechanism | 1 | 330 |
| | | | | **Total** | | **about 7,630** |

Each unit is one to three commits of about 120 to 440 changed lines (the table "Files, order and estimate" at the end of each document), at
or under the review budget of about 400 lines per commit; the unit estimates above are their sum and none passes about 800.

Left untouched on purpose: rows 19, 23, 25 and 28 of methodologies.md are "keep" (the question tool, authorized-work continuity, path boundary,
notice prefix already exist; this phase does not rewrite them). Row 13, the half-written-file check ("add to the runner"), is an item of the
inventory that no listed unit owns: see section 8.

## 3. Build order

```
1 records ─┬─ 2 evals ─── 3 module ─── 4 size/risk/close ─┬─ 5 claims ─ 6 RED ─ 7 task doc ─┬─ 8 verify ─┬─ 10 review
           │                                              │                                 ├─ 9 commits ┘
           ├─ 11 remote (needs only 1)                     │                                 └─ 12 skills (needs 8)
           └─ 13 language, persona (needs only 1, built last: role bodies are final by then)
```

Why this order:

1. **Records first**: every later unit writes a record, not a line of `core.md`.
2. **Evals second**: the kit measures today's wording before any wording changes, so a regression has a baseline (the `before` arm). It also
   settles the two shortened descriptions, which a later unit would otherwise rely on without evidence (D50.8).
3. **The module third**: it removes about 660 bytes of core, so every later unit adds to a core at its smallest, and the total never
   rises above today's at any commit (section 4).
4. **Size, risk and close fourth**: it introduces `qbit_close`, the one place units 5, 6, 8, 9 and 10 hang their checks.
5. **Claims, RED, task document**: the ledger (unit 5) is the input of units 6, 8, 9 and 10; the `task.md` record is edited by units 3, 6 and 7 in that order.
6. **Verify, commits, review**: review needs commit candidates (9) and runs after the verifier (8), as gentle-ai's gate orders them.
7. **Remote, skills, language last**: they add bytes and have no dependent. Remote is safe to build earlier in parallel if the owner wants the
   guard first; it needs only unit 1 and touches `r44-parse.ts` read-only.

Parallel building (units 11, 12, 13 are independent of 4 to 10) follows the writer rule: only with disjoint edit surfaces and only for work
of real size; the byte test is run once all land. The order above is the serial one.

## 4. The always-loaded budget

"Always loaded" is what a clean install puts in front of the model on the first call, in bytes: the core as injected, the mode paragraph, the
declarations of qbit-ai's tools (name, description, parameters) and qbit-ai's skill listing entry. It is the number of
context-budget.md's table (12,436 bytes, 70% of the 17,866 bytes the transcript shows).

### 4.1 Before and after

| Layer | Today (bytes, measured) | After Phase 4 (target, bytes) | Change |
|---|---|---|---|
| Core as injected (module off, Pi, organic) | 6,149 | **5,035** | −1,114 |
| Mode paragraph (organic) | 117 | 117 | 0 |
| Tool declarations, qbit-ai's: 9 tools today (`qbit_remember` leaves, `qbit_close` arrives, still 9) | 5,740 | **5,554** | −186 |
| Skill listing entry (`interface-design`) | 430 | **342** | −88 |
| **Total always loaded** | **12,436** | **11,048** | **−1,388 (−11.2%)** |
| Same, contract module on | 12,436 (the contract wording is in it) | about 11,830 | −606 |
| Same, a 700-byte persona on (its 160-byte scope clause included) | n/a | about 11,910; with the module also on, about 12,690 | the second is 254 over today: the doctor shows it, the gate is not stated for it |

First call, real tokens, clean install: today **9,595** (bare Pi 4,803 plus about 4,800 for qbit-ai). The target is **at or under 9,595**.
At the measured 2.7 bytes per token for qbit-ai's text, 1,388 bytes are about 510 tokens, so the expected first call is about 9,085. That is
an estimate from one model, one run and one bridge (context-budget.md says so); the gate is the measured number: the meter is run again on a
real session, with the same method as run B, at the end of the phase, and **the phase does not exit above 9,595**. The module-on figure has
no real-session measure promised; its gate is the bytes (12,436 or less).

### 4.2 Ceilings (enforced by a failing test, replacing `test/context-budget.json`)

| Layer | Ceiling | Where it lands |
|---|---|---|
| Core, module off | 5,400 (6,000 until unit 3) | unit 3 |
| Core, module on | 6,000 | unit 1 |
| Mode paragraph | 130 organic, 270 full delegation | unchanged |
| Each tool description | 300 (product.md 4.2) | units 1, 4, 8 |
| Tool declarations, total | 5,700; per tool: run 1,080, close 1,080, declare 1,340, ask 1,130, continue 390, recall 300, status 230, result 210, cancel 220 | unit 1 measures, 4 and 8 lower |
| Skill listing line | 160 characters | unit 12 |
| Each on-demand file | 2,000 (`report.md` 700; `verify.md` 1,600; `self-review.md` 1,520) | unit 1 |
| Each role body | 1,600 (not always loaded: a worker launch cost) | unit 1 |
| Persona | 700 shipped, warning at 1,200 for a user's | unit 13 |
| Whole injected total, clean install | 11,200 | unit 13; falls by unit before that |
| Any rendered combination without a persona | at most 12,436 (today) | every unit |

The duplication lint runs over the records and the rendered layers; a snippet or a record rendered into two layers is one source, not a
repeat (unit 1).

### 4.3 The ledger, unit by unit (bytes, clean install; the total never rises above today's)

| After unit | Core | Tools | Skills | Mode | Total | What moved |
|---|---|---|---|---|---|---|
| today | 6,149 | 5,740 | 430 | 117 | 12,436 | |
| 1 | 5,690 | 5,740 | 430 | 117 | 11,977 | one path line instead of five paths; deploy and Resuming rows; the repeated phrase |
| 2 | 5,690 | 5,740 | 430 | 117 | 11,977 | tests only |
| 3 | 5,030 | 5,710 | 430 | 117 | 11,287 | contract wording out of the core (module records) |
| 4 | 4,300 | 5,944 | 430 | 117 | 10,791 | L01, level text, `qbit_close` replaces `qbit_remember`, the harness prints the report blocks |
| 5 | 4,300 | 5,944 | 430 | 117 | 10,791 | checks live in code and in `qbit_close` fields already counted |
| 6 | 4,340 | 5,944 | 430 | 117 | 10,831 | R19 names RED |
| 7 | 4,365 | 5,944 | 430 | 117 | 10,856 | R13 names resume |
| 8 | 4,440 | 5,494 | 430 | 117 | 10,481 | A02 by risk; `subagent_run` 598 to 300 bytes of description and a trimmed schema |
| 9 | 4,470 | 5,554 | 430 | 117 | 10,571 | R13 names work units; `uncommitted` field |
| 10 | 4,470 | 5,554 | 430 | 117 | 10,571 | no tool and no core line: the flow is driven by the harness |
| 11 | 4,724 | 5,554 | 430 | 117 | 10,825 | R50 |
| 12 | 4,834 | 5,554 | 342 | 117 | 10,847 | R52; `interface-design` line 248 to 160 |
| 13 | 5,035 | 5,554 | 342 | 117 | **11,048** | R51 |

Each number is an estimate from the drafted core (unit 1, appendix) and the declarations' targets; each commit must replace its row with
the measured one, and the ceiling test fails when a commit passes today's total. A unit that cannot hold its row either shortens something
in the same commit or stops and reports. The words the evals recommend can raise a row; the ceilings leave about 8% for that.

What was not measured here and so is not in the table: memory recall, the declaration result, harness notices and workers' prompts (a
worker's role body is capped at 1,600 bytes; its launch cost is the runner's, not the session's).

## 5. What is code and what is text, and why

Of the core's 20 points (unit 1, table 3.2), **seven are text only**: the rules R01, R26, A07, A13 and R51 (they ask for judgment or tell the
model whose words something is) and the pointer line and the routing table; every other point has a code part that does not need the model to remember it (declaration refusals, the
risk line and report, claims against events, RED evidence, the verifier gate, the branch and clean-tree checks, the review gate, the
remote guard, the skill resolver). The principle is product.md 4.1: a rule that must always hold and can be checked from tool-call data
is code; text keeps what only a reader can judge. Each unit document ends its Effect section with a table "Code versus text" that names
the part and the reason.

## 6. How the units are built

The method of S7, applied to this phase:

1. Tests first. Every unit lists its tests; each is written and seen failing before its code (RED, recorded in the commit message and the
   task line, now checked by unit 6 once it exists). `npm test` stays green; the byte test is updated in the same commit as the text.
2. Behavior evals are written with the unit and run by the owner or a worker by hand (D49 point 9), the unit's cases on the small model,
   before the unit merges.
3. Verify by risk. By qbit-ai's own list (L01), the units that touch the prompt that every other agent reads or a security guard name
   an item: units 1, 3 (a12), 4, 8, 10 and 11. Those get an independent verifier at the end of each commit group and the review
   of unit 10 once it exists (before it exists, the existing `review` role at Sensitive). The others get the writer's checks and the
   parent's spot check. Rule-text edits are verified with the "rule text" method of unit 8: each rewritten sentence is compared with the
   old one for lost qualifiers.
4. Work-unit commits: the commit groups of each document, each under about 400 lines, tests with their code. No commit, push or merge is
   made by a worker; merges and releases are the owner's (R42).
5. A unit that finds its spec wrong stops and reports; it does not widen itself.

## 7. Behavior evals

56 cases across the units (unit 2 builds the kit); **22 are gate cases** (marked "(gate)" in the unit documents): CORE-1, CORE-2, ASK-1,
ASK-2, REM-1, REM-3, BCDD-1, BCDD-2, CLOSE-1, CLOSE-3, CLAIM-1, CLAIM-2, TDD-1, ODD-1, VER-1, COMMIT-1, REV-1, REV-3, REMOTE-1, SKILL-4,
LANG-1, LANG-4. Five runs per cell (D49 point 9), a small model and a large one, assertions that read events, files and tool calls, no
model judging a model.

Cost: the first full run of the 90-run comparison of unit 2 is the only fixed cost; after that, each unit runs its own cases on the small
model (10 to 35 runs); a release runs the 22 gate cases on both models, **220 runs**. The trials of runs 15 to 25 processed 62,000 to
210,000 tokens per Haiku 5.5 run, so the small-model half of a release gate is roughly 7 to 23 million tokens processed (cache reads are
counted in "processed"); the large model is not measured. These are not measured on the owner's subscription: open point 4.

## 8. What Phase 4 of product.md lists that this plan does not build

| Item (product.md section 9, Phase 4, and methodologies.md) | State | Proposal |
|---|---|---|
| Rule records, generated core, gating by tool presence, byte ceilings per combination | units 1 and 3 | built here |
| Method module, generic credential message | unit 3 | built here |
| Claims against events (N1) | unit 5 | built here |
| Scope receipt (N3), rule retirement (N4) | not in the request | a small later unit; N4 needs a release cycle of event data first (the D32 review already reads it) |
| `CHANGELOG.md`, release workflow, the eval gate as a release step | not in the request | a small unit "release gate": the workflow, the changelog format, the table of unit 2 linked from each release (product.md 7.3) |
| User-layer format and packs | dropped by D49 point 5 ("nada, las pegás a mano") | the user layer is Pi's own `AGENTS.md`; qbit-shell's `qbit rules` commands are its own |
| "The default install loads zero personal rules (test)" | unit 1 test 9 (denylist over every render) | built here; the qbit-shell side of it is Phase 1 of qbit-shell |
| "qbit-shell raises its pin and its suite stays green" | qbit-shell's work | after the phase exits and the owner tags a qbit-ai version |
| Retire the status paragraph mechanism, `rules/status.md` | unit 1 | built here |
| Half-written-file check after a cut-off (methodologies row 13: "add to the runner") | owned by no unit | it fits unit 8's neighbor, the runner: when a worker is cut off, list the files its edit surface touched since its start. Proposed as part of a small runner unit, about 150 lines; not specified here because it was not in the request |
| Rows 10 to 12 (delegation triggers, writer rule, edit surfaces): "keep" | exists | the evidence-budget paragraph of gentle-ai (3 lookups, about 10,000 tokens) is R08 already |
| Marking `docs/design/rules-design.md` section 7 as superseded; a D51 entry for the "decided by Opus" points | outside this document's allowed surfaces | for the controller, after the owner reads the open points |

## 9. Risks of the plan, stated

- **The weak model is the case that matters** and the evals are small (n=5). A gate that passes 4 of 5 is a signal, not a rate. The plan
  keeps text a small model needs and moves what can be checked into code; where a gate fails, the unit's own document says what to move.
- **`qbit_close` is a heavier tool** than `qbit_remember`: more fields, more ways to be refused. The three-refusals-then-partial rule, the
  optional fields and the harness-printed blocks are the mitigation. Haiku 5.5 had an invalid-parameters refusal on `qbit_declare` once
  (run 30); the CLOSE evals measure it.
- **The harness prints more than before** (Risk, Checks, Review, Verified, Mirror), so the person reads one line more than D49's inventory
  assumed (unit 4). The attention budget of `rules-design.md` 9 is the reference for any further line.
- **Costs of verification and review are model runs** on a large model, up to 3 verifier runs and up to 5 reviewer runs per high-risk
  task, unmeasured. D49 made them mandatory by risk; the open points ask only how automatic the review is.
- **Pi API assumptions** are listed per unit as build step 1: the exit status of `bash` (unit 5), `Type.Unsafe` for raw schemas (unit 1),
  `systemPromptOptions.skills` with paths (unit 12), `pi.getAllTools()` at `before_agent_start` (unit 1), `session_compact` and
  `resources_discover` (units 7, 3: documented in Pi's `extensions.md`, not run). None is built until its test shows what Pi does.
- **Nothing in this plan runs on macOS or Linux**; the CI of Phase 0a is the first test of any file that touches git, paths or processes.
- **The drafted core is a draft.** Its 5,012 bytes size the plan; the final wording comes from the evals. A sentence a small model
  needs is put back and the ledger absorbs it up to the 8% headroom.

## 10. Open points for the owner

Only real product decisions. Each has a recommendation; if you do not answer, the recommended option is built (D39), and it is marked in
the unit document.

1. **Reviews spend your subscription: how automatic should they be?** (unit 10) The review you made mandatory (RDD) sends a large model to
   read your change from up to four angles and then checks the findings, about 3 to 5 model runs for one change; the cost is not measured.
   - A. *Recommended.* It is offered only for high-risk work (stored data, security, contracts others use, concurrency, installers and
     dependencies, untested regressions). The program asks you yes or no once per change and tells you the cost first. If you say no, it is
     written in the closing report as "skipped" and the work is not called reviewed. You can also turn review off in settings.
   - B. It runs by itself on every high-risk change without asking. Fewer interruptions; you pay for every run.
   - C. It is offered on every commit. Safest for quality; far more cost and noise.
2. **Which BCDD skill goes into the optional module?** (unit 3) The module reads contracts in a fixed format that your own `bcdd` skill
   defines, and that skill is yours and lives outside this repository.
   - A. *Recommended.* Publish your `bcdd` skill inside qbit-ai with the three changes you already approved (D14), after you read it for
     any personal or Tec5 text. One format, one author.
   - B. Write a new, shorter skill inside qbit-ai. Cleaner ownership, but two formats can drift apart.
   - C. Ship no skill: the module only checks files and tells the user which skill to install. Least work, least useful.
3. **Does qbit-ai ship a persona (a way of speaking) at all?** (unit 13) It is off by default in every option.
   - A. *Recommended.* None. qbit-ai ships the mechanism and a documented example file that is not loaded. A brand voice (for example
     bit0) belongs in qbit-shell, where the product identity lives.
   - B. One neutral built-in persona (short, plain answers).
   - C. A built-in persona in your own voice (rioplatense). It would put your personal style inside the engineering product.
4. **How much of your subscription goes to the behavior tests?** (unit 2 and section 7) They are real model runs, run by hand, five per case.
   - A. *Recommended.* While building, each unit runs only its own cases on the small model (10 to 35 runs). Before a release, the 22 gate
     cases run on the small and the large model (220 runs, a few hours; the small-model half is roughly 7 to 23 million tokens processed).
     All 56 cases run again only when the model changes.
   - B. The small model only, even at release (110 runs). Cheaper; a regression that only the large model shows is missed.
   - C. Everything on both models at every unit. The most certain; several times the cost.
5. **Should the task document be copied into memory?** (unit 7) You decided memory saves only preferences, decisions and corrections (D24).
   gentle-ai also keeps a copy of the whole task document in memory so a lost or reverted file can be recovered after the session is cut
   or compacted. It is a fourth kind of entry, kept per project, never shown during ordinary work, read only when you resume.
   - A. *Recommended.* Keep the copy (on by default, one setting turns it off). It costs nothing in the prompt and rescues a resumed task.
   - B. No copy: the file in git is the only record, and memory stays at the three kinds you decided.

## 11. What was read, and what was not

Read in full or in the parts that matter: `odd/tasks/product-parity.md` to the end of its Log; `docs/product/product.md` (all sections),
`methodologies.md`, `context-budget.md`; `docs/design/decisions.md` D19 to D50 (D1 to D18 not re-read: they are the base of D19 onward);
`docs/design/rules-design.md` (sections 1 to 13; some long table cells were cut at 700 to 1,200 characters in the reading, including part
of the declaration paragraph of 4.2 and of section 10); `rules/*.md`; the wave 1 and Phase 0a build specifications as format; the parts of
`trials/results.md` with the model comparison, runs 27 to 39 and the findings; the extensions listed by size, and fully or in part
`qbit-core-lib.ts`, `qbit-core.ts`, `qbit-guards.ts`, `delegation/roles.ts`, `guards/types.ts`, `task-state.ts`, `registry.ts`, the
declaration, ask and memory registration code, and the lines of `a12.ts` that name qbit-vault; `package.json`, `test/context-budget.json`.
From gentle-ai: `skills/_shared/odd-orchestrator-sections.md`, `verify-method.md`, `skill-resolver.md`, `persistence-contract.md`,
`engram-convention.md`, `review-ledger-contract-pi.md` (all in full), `generic/agent-language-contract.md`,
`generic/remote-authorization-contract.md`, `skills/work-unit-commits/SKILL.md` (first 70 lines), `skills/skill-registry/SKILL.md` (first
40), `generic/persona-neutral.md` (first 60 lines); from gentle-shell: `assets/orchestrator.md` and `orchestrator-tracking.md`.

**Not read:** `docs/design/rules-design-checks.md` beyond its headings (its findings are carried into `rules-design.md`); runs 1 to 14 of
`trials/results.md` beyond what the later tables quote; gentle-ai's `generic/orchestrator.md`, `review-ledger-contract.md` (the non-Pi
variant) and `persona-gentleman.md`; the other `orchestrator-*.md` of gentle-shell; the Go source of gentle-ai; every `docs/reference/*.md`
beyond the Pi extension documents searched for events. Pi's documents were searched (`extensions.md`, `skills.md`) for specific events and
calls, not read through. Nothing was run, built or measured here except the byte count of the drafted core with `wc -c`.
