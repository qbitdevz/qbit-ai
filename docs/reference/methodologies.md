# Methodologies reference: ODD, RDD, test-first, verification, BCDD and the Working Agreement (version 5)

Research date: 2026-11-24. Scope: describe what the version 5 texts and code say (gentle-ai v5.0.0, gentle-shell v5.0.0) and how they fit the user's own rules. This file does not design qbit-ai. The 4.x document is kept unchanged at `docs/reference/v4/methodologies.md`.

## Changes since the 4.x document

**What changed in the rule text** (measured with `diff -rq` and `diff` between the 4.6.0 and 5.0.0 clones, ignoring the `/v4/` to `/v5/` import-path rename).

1. gentle-ai: of everything under `internal/assets`, only two files differ between 4.6.0 and 5.0.0, `skills/_shared/review-ledger-contract.md` and `review-ledger-contract-pi.md`. The ODD text (`odd-orchestrator-sections.md`, `claude/orchestrator.md`, `verify-method.md`) is byte-identical. In Go, `routing.go` differs on one line (238, the per-commit review bullet). Everything else that differs is review-authority plumbing, installer, TUI, update and Hermes-path code.
2. The review entry rule gained two sentences: the agent may raise a candidate it judges high risk with `--escalate-item N --escalate-reason` (Pi: `input.escalate`), and "A verifier never replaces this review for a high or escalated candidate: it runs in addition" (`contract:9`, `contract-pi:7`). The reason for not entering a review changed from "verify already covered it by the risk tier" to "the risk tier already routed it" (same lines).
3. The 400-line size no longer makes a review due. In the 4.6.0 code a medium candidate became due once it reached 400 changed lines (`slice_budget_reached`); in 5.0.0 that reason is gone, `review_due` is true only for `high`, and `under_budget` is "a frozen wire spelling ... not a size cap" (`ga:internal/cli/review_assess.go:64-74`, `:146-159`; `routing.go:238`; `ga:docs/usage.md:31`). The 4.x contradiction C3 therefore no longer holds.
4. Legacy v1 review authority is unsupported and its repair and quarantine commands were deleted (`ga:docs/review-authority-threat-model.md:62-68`, `ga:docs/review-integration.md:137-138`). This is plumbing, not methodology.
5. gentle-shell: the `escalate` coupling is now stated (`gs-core:43`, `gs-deleg:22`, `gs-verif:22`: with RDD on, `escalate` also makes native review due and a verifier never replaces it); `under_budget` "never triggers review by itself" (`gs-track:39`); the 4.9.0 wording "Checklists grant no approval or receipt and never skip an existing delivery gate" became "Checklists grant no approval; with RDD on, review the candidate before delivery" (`gs-track:33`); the verifier never stages sensitive paths (`gs-verify-agent:90-93`); the Judgment Day dispatch digest is defined (`gs:skills/judgment-day/SKILL.md:64-67`).

**What changed in how this document is built.**

6. The 4.x document described one runtime: Claude Code with a 649-line `CLAUDE.md`. Version 5 is documented here as two rule sets that share a source: Claude Code (gentle-ai renders one monolithic block, with an opt-in split into modules) and Pi (gentle-shell ships a 9 KB core, eleven lazy assets and runtime code that enforces part of the rules). The user works with both (`~/.claude` and `~/.pi` exist).
7. New: section 10.1 (rule inventory with every place and whether code or prompt text enforces it), section 10.4 (re-count of the contradictions) and section 10.5 (interactions: handoffs, double claims, gaps).
8. Sections 6 (BCDD) and 7 (Working Agreement) are unchanged apart from a new 7.4 on how version 5 interacts with them. The BCDD repository and the user's rules have not changed since the 4.x research (file dates 2026-11-20; `~/.pi/agent/AGENTS.md:14-74` is identical to the Working Agreement in `~/.claude/CLAUDE.md:589-649`, checked with `diff`).
9. Local state: `gentle-ai --version` prints 5.0.0, but `~/.claude/CLAUDE.md` still has the 4.x layout (649 lines, 93,497 bytes by `wc`; the managed blocks are unchanged). No sync was run, so what 5.0.0 would write there was measured from the source and the test baseline, not from the machine.

**Contradiction count.** The 4.x document recorded 36. Re-checked against version 5: 1 resolved, 7 changed, 28 still present; 10 new were found. Total tracked: 46, of which 45 are open (section 10.4).

## Summary

1. Six methodologies are active: ODD (workflow), the test-first policy, verification, RDD (native review), BCDD (business contract) and the user's Working Agreement that chains them. Version 5 changed none of them in kind; it tightened how verification and review meet (section 5.3, step 3).
2. Always-loaded text, measured now. Claude Code: 80,545 bytes for the orchestrator and routing blocks as pinned by the 5.0.0 install baseline (about 20,100 tokens at 4 bytes per token), of which the review contract is 18,113 bytes; persona, Engram and CodeGraph blocks and the user's Working Agreement (3,701 bytes in `AGENTS.md:16-74`) come on top. Pi: a fixed assembled fixture of 33,993 bytes (about 8,500 tokens) plus 63,245 bytes of lazy assets read on demand.
3. By methodology on Claude Code (component sums, section 1.3): ODD and orchestration about 42,400 bytes (10,600 tokens), RDD about 24,400 (6,100), verification about 4,400 (1,100), test-first about 1,800 (460). On Pi the review contract is 11,369 bytes and is dropped when RDD is off.
4. ODD is a seven-step protocol; its only durable artifact is `odd/tasks/<feature>.md` (`S#`, `T#`, `L#`), created only for large work. Pi adds a visible `todo` projection of it.
5. RDD is opt-out and on for this user, but a review is entered only when the assessment says `high_risk` or the user asks, each review needs per-candidate consent, and in version 5 a named high-risk item (`escalate`) now both adds the independent verifier and makes the review due.
6. Code enforcement differs by runtime. Claude Code: the native review lifecycle, the risk tier and `review_due` are code; everything else is prompt text. Pi: additionally verifier admission, writer admission, edit-surface disjointness, the measured context backstop and child-context filtering are code, two delivered-test lints block bad test writes, and the exploration budget and the 400-line slice count are advisory notices (section 10.1).
7. BCDD produces one file, `bcdd/contrato.md` (REQ, RN, P identifiers), and never implements; only people approve, agree, or mark delivered.
8. No installed mechanism checks built code against the business rules for ordinary (non-high-risk) work (section 10.5, gap G1). Version 5 does not change that.
9. Forty-six contradictions, ambiguities or gaps are tracked: 36 from the 4.x list (1 resolved, 7 changed, 28 unchanged) and 10 new.
10. Section 11 keeps the essential versus accidental assessment, now with Pi alongside Claude Code, where some of the accidental prompt weight moved into code.

## Sources and citation legend

Paths below sit under `C:/Users/QuBit/AppData/Local/Temp/gpVrRN0e/qbitref.kEJSUQ/`. Line numbers of `.go` and `.ts` files are source lines; for `routing.go` the quoted text is a Go string literal rendered into the prompt.

| Prefix | Full path or origin |
|---|---|
| `ga:` | `gentle-ai/` at tag v5.0.0 (`ga4:` is the v4.6.0 clone, used only for comparison) |
| `gs:` | `gentle-shell/` at tag v5.0.0 (`gs4:` is the v4.9.0 clone) |
| `routing.go` | `ga:internal/components/agentguidance/routing.go`: renders the ODD protocol, Task Size, triggers, the ODD reference detail and the RDD switch for every runtime |
| `sections` | `ga:internal/assets/skills/_shared/odd-orchestrator-sections.md` (shared orchestrator sections; the "(ODD only)" variants are for runtimes without RDD) |
| `claude-orch` | `ga:internal/assets/claude/orchestrator.md` (Claude Code orchestrator skeleton; `{{...}}` placeholders are filled from `sections`) |
| `contract`, `contract-pi` | `ga:internal/assets/skills/_shared/review-ledger-contract.md` and `review-ledger-contract-pi.md` (the native review contract; `ga:internal/components/reviewassets/contract.go:46-78` selects the transport per runtime) |
| `verify-method` | `ga:internal/assets/skills/_shared/verify-method.md` |
| `routing-pi` | `gs:contracts/review-provider-contract-mirror/v1.6.0/bundle/routing/pi.md`: the rendered routing block for Pi (30,792 bytes). Gentle Shell loads only its ODD steps (`gs:extensions/gentle-ai.ts:1696-1720`); line N is a line of the rendered text |
| `gs-core` | `gs:assets/orchestrator.md` (Pi always-on core, 86 lines) |
| `gs-track`, `gs-mem`, `gs-verif`, `gs-writer`, `gs-deleg`, `gs-prompts` | `gs:assets/orchestrator-tracking.md`, `-memory.md`, `-verification.md`, `-writer.md`, `-delegation.md`, `-prompts.md` (lazy assets) |
| `gs-verify-agent`, `gs-worker` | `gs:assets/agents/gentle-ai-verify.md`, `gentle-ai-worker.md` |
| `harness` | `gs:extensions/gentle-ai.ts` (Pi harness text and runtime hooks) |
| `AGENTS.md:N` | `C:/Users/QuBit/.pi/agent/AGENTS.md` (user-owned; lines 16-74 are the Working Agreement) |
| `CLAUDE.md:N` | `C:/Users/QuBit/.claude/CLAUDE.md` (installed, 4.x layout; used only in sections 6 and 7, where its Working Agreement text is the same as `AGENTS.md:14-74`) |
| `BCDD/...`, `diseno:N` | `D:/Proyectos/Propios/BCDD/...` (skill 0.4.0) and `BCDD/odd/briefs/diseno-deuda-de-comprension.md` (unapproved design proposal); bare names `SKILL.md`, `modos.md`, `redaccion.md`, `plantilla-contrato.md`, `recorrido.md`, `mensaje-cliente.md` are under `BCDD/skills/bcdd/`, `METODOLOGIA.md` is `BCDD/docs/METODOLOGIA.md` |

Token counts in this file are bytes divided by 4, not tokenizer output. "Enforced by code" means a program refuses, blocks, computes or reports; "prompt only" means the rule exists as text the model is asked to follow.

---

## 1. Measured size of the always-loaded instructions

### 1.1 Claude Code (gentle-ai monolith)

| Measurement | Bytes | Source |
|---|---|---|
| Rendered orchestrator block | 49,108 | `ga:internal/components/agentguidance/testdata/orchestrator-module-baseline.json:2` (`renderedBytes`) |
| of which the review contract | 18,113 | same line (`contractBytes`) |
| Whole managed install (`~/.claude/CLAUDE.md` in the test) | 80,545 | same line (`installed[0].bytes`); it matches orchestrator plus routing; persona, Engram and CodeGraph blocks and the user's rules are not in it (inferred from the difference, 80,545 - 49,108 = 31,437 for routing and remote authorization) |
| Change from 4.6.0 | +280 whole, +293 contract | `ga4:` baseline line 2 gives 80,265 and 17,820; `wc -c` on `contract`: 16,948 to 17,241 |
| Codex, for comparison | 86,027 | same baseline file, line 3 |

Raw source files (`wc -c`): `claude-orch` 11,809 (with placeholders), `sections` 27,650 (only some sections are used per runtime), `contract` 17,241, `contract-pi` 11,369, `verify-method` 8,466 (on demand), `provider-defect-report.md` 9,372 (on demand).

Optional split: `gentle-ai install --agent claude-code --scope global --claude-orchestrator-modules` installs a core plus on-demand modules (`ga:internal/cli/install.go:58,94`). The pinned module table moves only two fragments, `orchestrator-writer.md` (3,378 bytes) and `orchestrator-skills.md` (3,318 bytes); the review contract and the verification gate stay in the core because "RDD/consent fallback, prelaunch verification, mandatory delegation and incident handling must apply before a pointer could fire" (`ga:internal/components/agentguidance/orchestrator_modules.go:40-43`; `ga:internal/components/agentguidance/orchestrator_module_budget_test.go`, `claudeModuleFiles`). The default is the monolith (`ga:docs/rollback.md:107`).

### 1.2 Pi (gentle-shell)

| Piece | Bytes | Source and loading |
|---|---|---|
| Core `assets/orchestrator.md` | 9,159 | `wc -c`; always on |
| ODD steps 1-7, phase line, resume line | 6,943 | extracted from `routing-pi:5-17` (`awk` over the section); always on |
| Test-first principle | 1,511 | `harness:1796` (`sed -n 1796p`, then `wc -c`); always on |
| Review execution contract | 11,369 | `gs:contracts/review-provider-contract-mirror/v1.6.0/bundle/orchestration/pi.md`; injected unless RDD is off (`harness:1671-1739`, `:13129`; `gs:docs/delegated-verification.md:3`) |
| Identity, continuity and harness principles | about 5,600 | `harness:1819-1860` (`sed -n 1819,1860p`, then `wc -c`; includes the placeholders) |
| Fixed assembled fixture | 33,993 | `gs:docs/prompt-budget.md` (a test fixture, RDD unknown; budget ceiling 40,000) |
| Lazy assets read when named | 63,245 | `wc -c` of `-delegation`, `-delegation-reference`, `-tracking`, `-memory`, `-verification`, `-writer`, `-prompts`, `-skills`; plus the full-delegation mode files (3,497 and 7,458) and `-quota-recovery` (748) |
| Agents | worker 16,805; verifier 15,623; explorer 2,827 | `wc -c` of `gs:assets/agents/*.md`; read by the child, not the parent |

Change from 4.9.0: core 9,160 to 9,159, tracking 10,302 to 10,297, verification 8,899 to 8,880, review contract 11,048 to 11,369 (all `wc -c`).

Pi has a second workflow variant, full delegation mode ("you never implement": `gs:assets/orchestrator-full-delegation.md:1`), selected per profile; the organic core is replaced by it, never appended (`harness:1472-1480`). It is not described further here.

### 1.3 By methodology on Claude Code (component sums)

Component bytes were measured on the source with `sed -n A,Bp | wc -c`; the routing parts are measured on `routing-pi` as a proxy for Claude's render (Pi's differs in the ODD steps, the lookup limit, the backstop sentence and the parallel-launch phrase). Sums are approximate, within a few percent of the 80,545 total.

| Methodology | Components (bytes) | Total | Tokens |
|---|---|---|---|
| RDD | contract 18,113; Native Checking Contract `claude-orch:72-82` 1,941; per-commit review bullet `routing-pi:79` 2,177; assess bullet `:81` 921; RDD switch `:83-92` 1,230 | about 24,400 | 6,100 |
| Verification | Delegated Verification Gate `sections:13-24` 4,090; Verification trigger `routing-pi:48` 355 | about 4,400 | 1,100 |
| Test-first | bullet `routing-pi:78` 1,844 (plus sentences inside step 6, not counted) | about 1,800 | 460 |
| ODD and orchestration | routing remainder (30,792 minus the parts above, about 24,300); delegation rules `claude-orch:31-66` 4,696; identity `sections:62-95` 3,715; routing and delivery `sections:97-199` 9,724 (includes edit surfaces 3,334) | about 42,400 | 10,600 |
| Not methodology | lossless prompts `claude-orch:13-24` 3,831; language `sections:5-11` 1,040; skill registry `sections:201-224` 1,858; persona, Engram, CodeGraph (not in the pinned 80,545) | about 6,700 plus persona etc. | 1,700 |
| Working Agreement | `AGENTS.md:16-74` | 3,701 | 925 |
| BCDD | none always loaded; the skill description is in the skill listing; `SKILL.md` 75 lines, `modos.md` 151, `redaccion.md` 84 load on demand | 0 | 0 |

On Pi the same split is: ODD about 16,100 bytes (core 9,159 plus steps 6,943), test-first 1,511, RDD 11,369 (zero when RDD is off), verification inside the core (`gs-core:43`) and in `gs-verif` (8,880, read when verification fires or a writer returns, `gs-verif:3`). Section 10.1 lists where each rule lives.

---

## 2. ODD: Organic Driven Development

### 2.1 Purpose and claimed problem

ODD is "the predefined workflow of this orchestrator. Every request enters it, on every runtime, without the user asking for a workflow, a plan, or task tracking" (`routing.go:110`). The stated design goal is that "the harness should get out of the way: Small request: do it directly. Substantial authorized work: use ODD; track feature progress automatically" (`sections:89-92`). Upstream's rationale: an agent "inferred" requirements nobody asked for and built them, hence "Good human decisions do not survive contact with an agent unless something enforces them" (`ga:docs/architecture/the-organic-rdd-story.md:43`, `:55`). The same story claims that "A system that forces ceremony to change a comma gets uninstalled in three days" (`:9`); the Pi repository adds a dated friction triage that removed several ceremonies (`gs:docs/rdd-odd-friction-triage-2026-11-07.md`).

### 2.2 Protocol (seven steps, mandatory order, every request)

Claude Code: `routing.go:115-133`. Pi: the same seven steps in a Pi variant, `routing.go:76-86`, loaded from `routing-pi:7-17` (`harness:1850-1853`).

1. **Authorize** (`routing.go:115-117`; Pi `:77`). A request authorizes a change only if it says so; investigation, explanation, review, audit, comparison and planning are read-only: no writes, no writer, no implementation artifacts. Ambiguous or conditional intent: one clarification, then stay read-only. Pi adds that hedged delivery wording ("I may stop you", "review commits one at a time") asks for notes and separate commits, not a stop (`:77`, `gs-track:11`).
2. **Explore** (`:118`; Pi `:78`). Proportionate, "only for a map you need to decide or route, never to read files you will read anyway before writing inline".
3. **Resolve uncertainty** (`:45`, shared string `resolveUncertaintyStep`). Optional research only for a named uncertainty; at most one scoped read-only assumption challenge for a high-consequence unproven premise; decision routing: "Continue when no human decision remains; ask with the available compatible tool; text only for a genuinely open clarification or no usable compatible interface; batch independent ordinary decisions when the interface supports it; wait. Provider consent keeps its closed lossless protocol; text is never its approval" (`:41`).
4. **Classify** (`:120`; Pi `:80`). Small or large by Task Size (2.4); "Never classify by counting files, commands, tests, fixes, or a requested todo list".
5. **Track before the first write** (`:121`; Pi `:81`), large work only. Create `odd/tasks/<feature-name>.md` and its Engram mirror `odd/<feature-name>/tasks` "automatically, before the first source write, without asking permission for tasks or storage"; tell the user in one line which document and how many tasks. Pi also creates the visible `todo` list from the tasks before the first write.
6. **Implement task by task** (`:126`; Pi `:82`). Hand off "by reference, never by paraphrase" (`Spec: odd/tasks/<feature>.md, T2, S3-S4`); workers read until `## Log` and report which `S#` they covered; "When the user reports a failure, reproduce it before deciding it already works"; "Verify reads the whole document ... and returns a verdict per `S#`"; tests assert every observable effect through the public interface; update help text and docs when a command, option or message changes; check an item off only after its outcome and checks were observed; commit work units "in reviewable slices of about 400 authored changed lines on the feature branch (branch first when on the default branch), with tests and docs alongside the behavior and a Conventional Commit message"; a unit whose Risk line names a high-risk item "gets its own commit so native review can take it alone". Record each task's commit. Push, PR and merge "remain the user's decisions".
7. **Close** (`:129`; Pi `:83`). Report the verified outcome, every failed, skipped or pending check, and the next step; "Missing, partial, unavailable, or declined proof forbids claiming completion of the affected work ... never invent a pass"; "Never turn a report into a blind self-reprompt loop" (`continuityCanon`, `:67`). Before writing `Risk: none`, check whether the diff changes code that existing behavior the request did not mention also uses; if so that is item 3 (Pi states it in step 7, `:83`; Claude Code in the Risk line, `:147`).

Resume: `mem_context`, then project- and feature-scoped `mem_search`, then `mem_get_observation`, then the task file; reconcile before continuing (`:133`, `:234`; `gs-mem:20`).

### 2.3 Artifacts

| Artifact | Rule | Source |
|---|---|---|
| `odd/tasks/<feature-name>.md` | One per large feature; "Keep one feature document, not a separate plan file or topic"; filename-safe name; never overwrite another feature | `routing.go:226`; `gs-mem:7` |
| Header | Two or three lines: objective, branch, delivery strategy, test runner | same |
| `## Specs` | `S1`..`Sn` with scope, acceptance criteria and checks, "quoting the user's exact strings ... verbatim in the user's language (number and order them, but never summarize or reword those fragments; Do not add requirements the user never asked for, and mark assumptions as assumptions)" | same; `gs-mem:10` |
| `## Tasks` | One line per task: stable ID, linked `S#`, route, status, commit identity or RED/GREEN evidence | same; `gs-mem:11` |
| `## Log` | Last. `L1` is the user's original request verbatim; corrections verbatim with date; analysis, evidence, progress appended; "no exhaustive decision journal" | same; `gs-mem:12` |
| Engram mirror `odd/<feature-name>/tasks` | Full document plus repository-relative locator; refreshed once per task transition, material plan change and at close; "The file is the source" | `routing.go:226,233`; `gs-mem:14,18` |
| Visible `todo` (Pi only) | Required for large ODD, "not a third authority"; rebuilt from the tasks before the first source write and updated in the same turn as each transition; `dropped` and `blocked` states are defined | `gs-mem:24`; `gs-core:44` |
| Work-unit commits | On the feature branch; part of authorized large implementation | `routing.go:126`; `sections:195` |
| Risk line | Closes every code change: `Risk: item N (reason)` or `Risk: none` | `routing.go:147`; `gs-core:29` |

Change handling: "A requirement change appends its verbatim Log entry, rewrites only the affected `S#`, and reopens only its task"; "Findings alone never authorize scope expansion or automatic acceptance. Business scope changes still require user authorization" (`routing.go:121,227`). The worked example `BCDD/odd/tasks/docs-install-audit.md` (dated 2026-11-11) has no test runner, delivery strategy, status field, Risk line or REQ citation. This task's own document (`odd/tasks/reference-v5.md`) records its exemption inside the header, which the format allows only because the header is free text.

### 2.4 Triggers and thresholds

**Task size.** Small when all three hold: understood (provable "within one bounded read batch (at most 3 calls, approximately 10k tokens)"), contained risk (no high-risk item), resumable "from the original request and `git diff` alone". Large "only when the resume test fails: several sessions, waiting on something external, separate deliverables the user wants apart (never several features asked at once), or requirements too long to survive compaction" (`routing.go:135-140`; `gs-core:15-23`). Small path: inline; "No explore, worker, or verifier; no feature document, mirror, or commits unless the user asks" (`routing.go:141`; Pi also allows a `todo` on request, `gs-core:25`).

**The six high-risk items** (`routing.go:142`; Pi `gs-core:27`):

| Item | Claude Code text | Pi text (differences) |
|---|---|---|
| 1 | data or irreversible effects that cannot be rebuilt: migrations, changing or deleting existing stored data, persisted format changes | "rewriting or deleting stored data, format changes, writing data without validation" |
| 2 | security: auth, permissions, credentials, secrets, guards, sandbox | same |
| 3 | contracts others consume: changing or removing public API, CLI flags, config formats, published exports, mirrored prompts or contracts; "unrequested breaks in shared code are" | "changing shared code that unrequested behavior also uses is" |
| 4 | concurrency: locks, races, async ordering | "concurrency" |
| 5 | delivery or environment: installers, release, CI, deploy, dependencies | same |
| 6 | no test would catch a regression in what changes | same |

"Count 'unclear' as high only when a bounded look cannot tell whether (1)-(5) apply." Claude Code adds: with RDD on "the native assess tier decides native review and you may only raise it; it never adds an independent verifier by itself, only a named high-risk item does" (`routing.go:143-145`). Pi: "When RDD is on and native assess returns a tier, that tier wins" (`gs-core:27`; see N5).

**Numbers.**

| Threshold | Claude Code | Pi | Source |
|---|---|---|---|
| Inline evidence budget | one parallel batch, at most 3 calls, about 10k tokens | same | `routing.go:152`; `ga:internal/agents/capabilitymanifest/manifest.go:218`; `gs-core:19` |
| Mapping trigger | more evidence than the batch, or more than about 5 sequential lookups: one read-only explorer, handoff at most about 2k tokens, one spot check | more than 3 lookups; the runtime posts a notice past 3 lookups or 40,000 output bytes | `routing.go:160-169`; `manifest.go:227`; `gs-core:42`; `gs:lib/exploration-budget.ts:54` |
| Writer trigger | two or more independent units, disjoint edit surfaces, each "several files or roughly 100+ changed lines", launched together in one turn; units of about 100 lines or less always inline | same, and the runtime admits a writer only for a feature-document task, at the measured backstop, or as 2+ disjoint writers alone in one message | `routing.go:194`; `gs-deleg:24`; `gs:lib/bounded-writer-admission.ts:214-228,272` |
| Context backstop | about 150k parent-context tokens, "advisory ... not mechanically observed or enforced" | measured: the lower of 150,000 tokens or 15% of the context window, sampled every 5 s | `routing.go:160-168,199`; `claude-orch:62`; `gs:lib/context-backstop.ts:9-12,41-44` |
| Planning heuristic | "about 400 authored changed lines per ODD task", additions plus deletions; "not a task acceptance criterion, hard cap, counter-trigger, automatic stop, forced split, or RDD trigger" | same | `routing.go:225`; `gs-track:15` |
| Work-unit slice | about 400 authored lines per commit | the runtime reports the branch's authored line count after each commit (generated files excluded) | `routing.go:126`; `gs:lib/commit-slice-signal.ts:9,61-90` |
| Delivery budget | forecast or running count over about 400 authored changed lines applies the delivery strategy, "only when the user asks to publish (push or PR)" | same | `routing.go:242`; `gs-track:41` |
| Assumption challenge | at most one, read-only | same | `routing.go:210`; `gs-track:25` |
| Focused test and suite | "once each" | one command | `claude-orch:46`; `gs-core:25` |

**Routes.** Exactly one of "direct inline" or "delegated direct" (`routing.go:152-176`). "File count, changed lines, size, or perceived risk alone never forces a heavier route"; "no trigger holds by default, and when in doubt work inline" (`routing.go:170`, `claude-orch:57`). A delegated writer must receive an `## Allowed edit surfaces` section of exact repository-relative paths or narrow globs, "never `.`, a bare repository root, or an absolute path" (`sections:146-162`; `gs-writer:9-24`).

**Delivery strategies.** One per feature: `ask-on-risk` (default), `auto-chain`, `single-pr`, `exception-ok`; chain strategies `stacked-to-main` or `feature-branch-chain` (`routing.go:242`; Pi offers an ordered three-outcome menu, `gs-track:41-49`). In a headless Pi session the question is not asked: the runtime text resolves it to `feature-branch-chain` and records it in the Log (`harness:1869-1873`). Skills: `work-unit-commits`, `chained-pr` (section 10.3, C6 and X14).

### 2.5 Who approves what

| Decision | Owner | Source |
|---|---|---|
| Whether a request authorizes a change | User (agent asks one clarification if unclear) | `routing.go:115-117` |
| Product and scope decisions | User; "the parent owns product decisions" means the parent agent asks, workers never assume | `routing.go:207` |
| Feature document, task list, mirror, `todo` | Agent, without asking | `routing.go:121`; `gs-mem:24` |
| Work-unit commits on a feature branch | Agent, for authorized large work | `routing.go:126`; `sections:195` |
| Commits for small work | User | `routing.go:141` |
| Push, pull request, merge | User; the delivery-strategy menu is asked only when the user asks to publish | `routing.go:126,242`; `gs-core:82` |
| Widening a writer's edit surface | Parent agent first; the human only for a new objective, unapproved repository, private material, destructive operation, missing consent, denial or exhausted limit | `sections:161`; `gs-writer:24` |
| Whether a named high-risk item exists | The parent agent (the `Risk:` line and `escalate`); the human is never asked | `routing.go:147`; `gs-verif:22` |

### 2.6 Cost to the human per task

- Small task: zero mandatory prompts; possibly one clarification; the closing report and its Risk line.
- Large task: one line announcing the feature document; the closing report; the delivery-strategy question once when the user asks to publish over about 400 lines under `ask-on-risk`; push, PR and merge decisions. In version 5, a named high-risk item with RDD on also puts a consent prompt in front of the user (section 5.7).
- Synthesis is meant to be short: "decision, outcome, next action" (`sections:71`), "Never end a turn merely announcing an immediately executable authorized next step; execute it instead" (`sections:75`).
- Always-loaded text: section 1.3.

---

## 3. Test-first policy

### 3.1 Purpose

One default policy for ODD behavior changes, so that a change is proven by an observed failing test first and regressions in shared code are caught by comparison with the previous code (`routing.go:236`). Upstream's account: the related rule "a failing existing test is never edited — you stop and report" caught "nine wrong premises" (`ga:docs/architecture/the-organic-rdd-story.md:61-63`); that rule is not in any version 5 prompt file.

### 3.2 Rules

All from `routing.go:236` (rendered at `routing-pi:78`) unless noted; Pi states the same policy in `harness:1796` and in the worker contract `gs-worker:63-72`.

1. Applicability: "when a relevant runnable deterministic test and clear expected outcome exist"; "Tests or frameworks being present alone do not establish applicability."
2. Cycle: "observe RED before implementation, implement GREEN, then refactor while tests stay green". Small path: "observe RED inline before the fix" (`routing.go:141`).
3. Count: "Write one RED test per requested rule. For every existing command or option the change touches, add one test proving its previous behavior still holds; add no other cases." Touched means it shares the code you changed.
4. Assertion scope: every observable effect of the rule, the cases the rule names, through the public interface (`routing.go:126`).
5. Differential check: for each existing command that shares the changed code, run the new or changed input against the previous code (a copy of the base commit in a `mktemp -d` scratch directory, never committed as a test; committed tests never read git history or a fixed commit) and against the change, compare stdout, stderr and exit code; any difference nobody asked for is a regression to fix and pin with a test. Pi runs it only "when your diff changes shared code ... that an existing command the request did not name also uses" (`harness:1796`).
6. Exceptions: passive documentation, unavailable runner, no meaningful RED: explain, and run proportionate functional or structural checks.
7. Scratch: outside the worktree in `mktemp -d`; subagents never delete scratch, they report its paths and the parent removes it.
8. Honesty: "never invent RED/GREEN evidence or a runner"; evidence goes in the `## Tasks` line (`routing.go:226`).
9. Shared state: whoever writes "reuses the existing function for shared state and never re-implements that step with a different shape" (`routing.go:196`).

The verifier assesses the same policy: "Do not infer RED from a test file existing or claim GREEN without observed execution" (`verify-method:5`; `gs-verify-agent:18`).

### 3.3 What is enforced by code

Nothing in gentle-ai. In gentle-shell two narrow lints block a test write: a test that reads git history at a literal commit id (`git show <sha>`), and a `TMPDIR` assignment inside the working directory (`gs:lib/delivered-test-lint.ts:19-41`, wired at `harness:13320-13321`). The rest is prompt text; `gs:docs/delegated-verification.md:29` says of the correction limits "This is prompt policy, not a runtime-enforced limit; contract tests establish instruction delivery, not agent compliance".

### 3.4 Three definitions of the cycle, and a switch

The ODD policy says RED, GREEN, refactor (`routing.go:236`). The Pi worker contract says RED, GREEN, PRESERVE, REFACTOR (`gs-worker:65-70`). The retained file `gs:assets/support/strict-tdd.md:5-9` says RED, GREEN, TRIANGULATE, REFACTOR and the smallest test, while gentle-ai's own test calls TRIANGULATE "retired" (`ga:internal/assets/assets_test.go:1709`). Separately, gentle-ai documents a "Strict TDD" switch for Pi that "follows the resolved configuration" (`ga:docs/pi.md:67`, `ga:docs/gentle-shell-macos-install.md:26`), while Pi's prompt says "no chat or TUI toggle activates it" (`harness:1796`) and the support file says it "does not represent a Strict TDD switch" (`gs:assets/support/strict-tdd.md:3`). See N7 and N8.

### 3.5 Cost

No human prompt or approval; the agent applies it and reports the exception when it does not apply. Always-loaded: about 460 tokens on Claude Code, about 380 on Pi (1,511 bytes). Evidence is visible only in the task line or the closing report.

---

## 4. Verification

### 4.1 Purpose

Separate who checks from who wrote, but only when a mistake "would be hard to detect, hard to undo, or reaches beyond the change" (`routing.go:142`). The method's premise: "Verify the request, not the writer's work. The writer's tests and examples are never evidence of correctness: a writer's test can lock a bug in" (`verify-method:11`; Pi `gs-verify-agent:26`).

### 4.2 Who verifies, by tier

| Situation | Check | Source |
|---|---|---|
| Any change without a named high-risk item | "whoever made the change runs its focused test and suite inline, small tasks included" | `routing.go:185`; `gs-core:43` |
| Delegated writer returns | Claude Code: the parent runs `gentle-ai review assess --cwd <repo> --agent <runtime> --json` over the diff "whether receipt-driven development (RDD) is on or off". Pi: assess through `gentle_review` when RDD is on or unknown; with RDD validated off, assess is not required | `sections:14`; `gs-verif:7` |
| `passive` | structural readback only | `sections:16`; `gs-verif:11` |
| `medium` | "writer self-verification stands, with no separate verifier, whatever model wrote the change" | same |
| `high` through a named item (`--escalate-item <1-6> --escalate-reason`; Pi `escalate`) | writer self-verification plus one independent verifier; with RDD on, the review is also due and "a verifier never replaces it" | `sections:16`; `contract:9`; `gs-verif:13,22` |
| Native `high` without a named item, unknown or failed assessment | "informs only: writer self-verification stands, and the parent names the item when one applies" | `sections:16`; `gs-verif:14` |
| Every tier | the parent spot check: re-running one reported command before delivery | `sections:18`; `gs-verif:18` |
| Several inline deliveries of one feature | one independent verifier at the feature's end | `sections:19`; `gs-verif:39` |

The verifier runs before any review: "the tier's verifier runs before review" (`sections:17`; `gs-verif:7`). A native code review does not replace functional checks: "tests, builds, and functional verification ... still run" (`gs-verif:18`).

The native tier itself is code, not the six items: `risk.go` derives `passive`, `medium` or `high` from path and content signals (auth, security, payments, data exposure, data loss, permissions, shell or process boundaries, dangerous sinks, hot paths, service tokens; `ga:internal/reviewtransaction/risk.go:39-53`, `:813-846`), and "Volume deliberately no longer selects a review tier" (`:17-21`). See N3.

### 4.3 The verifier's method

Handoff: "the whole feature document (every `S#`, never one task), the baseline commit, and the probe command forms"; the parent names the change kind and references `verify-method` (`sections:21`). Pi's handoff names "the assigned unit and its linked `S#` plus affected interactions" and says future or unrelated requirements "are out of scope, not unmet" (`gs-verif:41`; see N1).

1. Read the whole feature document including `## Log`; "return a verdict per `S#` with evidence". "Passing tests never prove an `S#` whose example was not executed" (`verify-method:7`).
2. Own probes: positive, negative, boundary cases, exact error messages and exit codes (`:13`). Invariants: stored data "byte-identical after every rejected or failing command"; pre-existing commands give the same output as at the baseline (`:14`). Interactions through reports, totals, exports (`:15`). Build and scope: flag every changed file or behavior outside the request's scope (`:16`).
3. Every spec item gets a verdict: Claude Code "met, unmet, or not implemented" (`:17`); Pi adds "or out of scope" (`gs-verify-agent:32`). "unverified ... counts as unmet".
4. Durable probes are returned "as ready-to-commit regression tests"; the writer adds them, the parent commits them only when authorized (`:18`).
5. Evidence by change kind: external tool, prompt or contract text (sentence by sentence, each lost qualifier), user-reported failure (the exact failing command against baseline and change) (`:24-27`; `gs:docs/delegated-verification.md`, "What the independent verifier checks"). The verifier does not re-run the suite the writer reported (`:22`; `gs-verify-agent:37`).
6. Severity: a blocker is "a defect the change caused or a spec item the change leaves unmet, reproduced with inputs a user could realistically enter"; pre-existing is an advisory; "Silently ignoring an option or value the user passed explicitly, with a success exit, is always a blocker"; an unrequested change to output or error text of an existing command is a blocker (`:33`).
7. Isolation: fresh `mktemp -d` scratch copy, never `git worktree`, `git stash` or a symlink; no network, no installs; list every scratch directory, never delete (`:35`). Pi supplies a packaged preparer (`GENTLE_PI_VERIFIER_PREPARER`, `gs:scripts/prepare-verifier.mjs`; sensitive paths are never staged and the limits are 20,000 files, 256 MiB and 60 s, `gs-verify-agent:90-93`).

### 4.4 Admission and correction bounds

**Admission (Pi, code).** A `gentle-ai-verify` launch is rejected unless its `task` or `context` has a line or sentence starting `Risk: item N` (N from 1 to 6), or names a task of an existing `odd/tasks` document, or the measured context has reached the backstop (`gs:lib/verifier-admission.ts:14,30-40`; wired at `harness:13344`). The rejection is launch-scoped and says not to retry. Claude Code has no such gate; the rule is prompt text (`routing.go:185`). The runtime therefore admits a verifier for a tracked task with no named item (see N10).

**Correction bounds (prompt).** "verifier blockers get one correction batch that fixes every reported blocker, then one recheck limited to those blockers, never a new full sweep. A second correction runs only when the recheck shows the same blocker still failing; a new finding never earns one. Blockers still open after that leave the unit `status: partial`". A writer's exhausted limit "ends its cycle, not the unit": the parent fixes inline if small, or launches a new bounded writer with a new hypothesis (`sections:20`; `gs-verif:42`). Verifier setup failures: one corrected attempt, then report the check as unverified (`gs-verif:26-28`).

### 4.5 Cost

No routine human prompt. Approval: none is asked; the parent agent names the high-risk item and accepts or rejects the verdict, and the user is involved only when a unit ends `partial` "naming any genuine human decision". Always-loaded: about 1,100 tokens on Claude Code (4,445 bytes); `verify-method` about 2,100 tokens and the whole feature document per verifier launch. Pi reads `gs-verif` (about 2,200 tokens) when verification fires.

---

## 5. RDD: Receipt-driven development

### 5.1 Purpose and claimed problem

"Review is an extra outside view for high-risk work, never a per-candidate ritual" (`contract:9`). Upstream: RDD "reviews a finished candidate without taking ownership of delivery ... native code freezes one worktree candidate, coordinates bounded review, burns completed authority, and returns control to the human" (`ga:docs/architecture/organic-rdd.md:8`). It judges code quality and risk, not requirements: "Requirement compliance is verify's job before review; never choose lenses to re-check specs" (`contract:20`).

### 5.2 The switch

`gentle-ai review mode enable|disable|status` (`ga:internal/cli/review_mode.go:46`; `routing.go:252-262`). "on by default and opt-out"; "explicit global or clone-local OFF still wins"; `status` is read-only; when the user asks to stop, "run `disable`. Do not argue, do not work around it, and do not propose alternatives first"; "Never toggle the mode automatically" (`routing-pi:85-92`). Observed on 2026-11-24: `receipt-driven development: on (decided by global)`, clone-local unset (`gentle-ai review mode status`).

### 5.3 Protocol

1. **Normalize.** "Final source-mutating normalization happens before functional verification and candidate freeze"; after START only check-only formatting, typechecking, tests and native gates; "any byte, path, or mode change invalidates the receipt" (`claude-orch:74-75`). Code: START freezes the candidate identity (`contract:26`).
2. **Assess.** Claude Code: after implementation is complete, run `gentle-ai review assess --cwd <repo> --agent <runtime> --json`; per work-unit commit use `--base-ref <last reviewed boundary> --committed-only` and read `review_due` and `review_due_reason` (`contract:9`; `routing.go:238`). Pi: `gentle_review` `{"operation":"assess"}` (`contract-pi:7`; `gs-track:39`).
3. **Escalate (new in the text of version 5).** If the agent judges the candidate high risk because a rubric item applies "even though the diff looks smaller", it adds `--escalate-item <1-6> --escalate-reason "<one line>"` to the same assess so `review_due` reflects it (`contract:9`; code `review_assess.go:226-239`, `:301-302`: raises passive or medium to high, "never lowers a tier"). With RDD on this makes the review due; the verifier of 4.2 runs in addition and first.
4. **Decide entry.** "Enter this lifecycle only when `review_due` is true (`high_risk`) or the user explicitly asks for a review of this candidate; otherwise do not start one, because the risk tier already routed it" (`contract:9`). `review_due` is decided in one place: a consumed candidate gives `already_reviewed`; `high` gives `high_risk`; `medium` gives `under_budget` (not due); passive gives `passive` (`review_assess.go:146-159`). A failed assessment never lowers the tier (`routing.go:238`).
5. **Choose lenses.** Up to four; "Pick every lens pertinent to what you touched and how you touched it, and only those": `risk`, `resilience`, `readability`, `reliability`, each with its trigger (`contract:13-20`). The tier default is one `review-reliability` lens for `medium` and all four for `high` (`ga:docs/review-integration.md:125`).
6. **Preflight and START.** Selectorless STATUS returns one exact START invocation; START "freezes one compact atomic transaction with an explicit lineage, worktree, and target binding" (`contract:24-26`). Pi uses the `gentle_review` facade and never raw shell (`contract-pi`).
7. **Consent.** The typed `gentle-ai.review-integration.consent/v3` envelope is relayed as a Lossless Blocking Prompt: "Global RDD enabled permits review; it never grants consent for this candidate. ... Do not translate machine answer tokens (`granted`, `declined`) ... a decline is candidate-scoped and is not the kill switch" (`contract:61`). An interactive Pi host may resolve it before the model sees it (`gs-core:81`).
8. **Forecast, capture, refuter, correction.** A four-lens review gets one forecast first (`contract:34,55`); each capture runs once with its exact tokens (`contract:50`; in-process runtimes use `compiledCapture`, `ga:internal/components/reviewassets/contract.go:30-35,46-78`); "Only candidate-caused severe findings block"; severe blockers share one read-only refuter batch; "at most one bounded correction"; a validator that cannot inspect the immutable trees produces no verdict: "surface one blocked human decision and submit nothing" (`contract:55-57`).
9. **Acknowledge.** Only the exact `acknowledge-approved` invocation burns the approved authority (`contract:30`, `:109`).
10. **Stop codes.** A table of 17 rows of reason codes; a `stop` "ends its transition, never approves delivery" (`contract:81-103`).
11. **Delivery.** "A review outcome is informational and never authorizes delivery"; `review validate` and gates return `invalidated/unmanaged` or `disabled/unmanaged` (`contract:105-109`; `claude-orch:82`).

Candidate identity: "a work-unit commit or a PR slice, never a TODO checkbox and never the accumulated feature branch"; the first boundary is the branch point; per commit record the assessed tier and outcome (`routing.go:238`; `gs-track:39`). When a high-risk unit follows pending `under_budget` commits, assess that open slice first; a medium slice is otherwise reviewed only when "the user explicitly asks" (`routing.go:238`, `ga:docs/usage.md:31`).

### 5.4 The stop hook

Claude Code settings run `gentle-ai review stop-hook` on `Stop` and on `SessionStart` (matcher `startup|resume|clear|compact`) (`ga:internal/components/agenthooks/claude.go:48-55`). The hook reminds only about candidates the session produced and asks the same question as `review assess`: "the hook computes no due rule of its own" (`ga:internal/cli/review_stop_hook.go:181-184`, `:460-468`). No prompt file mentions it (X12). Its output was not observed.

### 5.5 Runtime variants

The lifecycle "is rendered for exactly Claude Code, Codex, OpenCode, and Pi" (`contract:45`). "Claude uses a tool-free fresh reviewer; OpenCode relays one host Task through its live Go transport; Codex uses its provider-bound subprocess; Pi uses its gentle-pi-owned relay" (`contract:63`). On Pi the contract text is `contract-pi` (facade tools `gentle_review`, `gentle_review_capture`, `gentle_review_capture_group`), mirrored into `gs:contracts/review-provider-contract-mirror/` and checked against a digest lock before injection (`harness:1650-1668`; a failed check fails closed).

### 5.6 Related review tools

- **Judgment Day** (`ga:internal/assets/skills/judgment-day/SKILL.md`; `gs:skills/judgment-day/SKILL.md`): explicit request only; two blind read-only judges; at most two fix rounds. The two repositories disagree about ordinary review: gentle-ai "replaces ordinary 4R as the adversarial method for that target; never run both" (`ga:internal/assets/skills/judgment-day/SKILL.md:12`); gentle-shell "neither enables nor replaces ordinary review; a separately requested ordinary review remains independent" (`gs:skills/judgment-day/SKILL.md:14`, `gs-writer:26`). See X13.
- **rdd-defect-workflow**: for defects in the RDD system itself. gentle-ai: "The hard limit is 400 additions plus deletions" (`ga:internal/assets/skills/rdd-defect-workflow/SKILL.md:23`); gentle-shell: "a planning heuristic, not a hard limit" (`gs:skills/rdd-defect-workflow/SKILL.md:23`).
- **Provider defect handoff**: when a Gentle AI invocation caused a failure, three-choice consent before any GitHub operation (`claude-orch:22-24`; `gs-prompts:18`).
- **branch-pr, chained-pr, issue-creation, comment-writer**: contribution skills; see X14 for which copy follows target repository policy.

### 5.7 Cost to the human

- Passive and medium candidates: nothing ("Passive/low uses silent structural checks with no reviewer or consent ceremony", `routing.go:246`; medium is not due).
- High candidate, by native tier or by `escalate`: one blocking consent prompt relayed in full (headline, reason, value, risk evidence, every choice and effect), one forecast for a four-lens review, the result report, possibly "one blocked human decision", and a maintainer action for several terminal stop codes (`contract:61,55,87-103`). Version 5 adds that a Risk-line item the agent names itself now leads here when RDD is on.
- Approval: the user grants or declines each candidate (`granted` or `declined`); a decline continues under ordinary repository policy and is not the kill switch; only the user changes the switch (`routing-pi:87-92`).
- Possibly an end-of-turn reminder from the stop hook (not observed).
- Always-loaded text: about 6,100 tokens on Claude Code, about 2,800 on Pi (the 11,369-byte contract).

---

## 6. BCDD: Business Contract Driven Development

### 6.1 Purpose and claimed problem

"Que el cliente, el PM y el desarrollador entiendan lo mismo antes de que el agente escriba código" (`BCDD/docs/METODOLOGIA.md:7`). The problem: "Con agentes de IA, construir dejó de ser lo lento ... Lo que ahora frena y hace fallar los proyectos es otra cosa: **entender qué hay que construir y bajo qué reglas**" (`:13-15`). For the developer: "Como ya no escribe el código línea por línea, pierde el mapa de las reglas de negocio. Le cuesta validar si lo que hizo el agente es lo correcto" (`:23`). The gap it claims: agent methodologies "resuelven bien el *cómo construir* ... Ninguna produce algo que un cliente pueda leer y aprobar" (`:25-26`). The contract "pasa a ser la frontera de lo que el agente puede construir" and "No es un contrato legal" (`:31-34`).

### 6.2 The artifact

One file, `bcdd/contrato.md` by default, identified by `bcdd: 1` in frontmatter (`BCDD/skills/bcdd/SKILL.md:16`, `:31`).

Frontmatter: `bcdd`, `proyecto`, `cliente`, `version`, `estado`, `actualizado`, `ultima_fuente`, `aprobado_equipo`, `aprobado_cliente` (`BCDD/skills/bcdd/assets/plantilla-contrato.md:1-11`).

| Section | Content and limits | Source |
|---|---|---|
| 1. En dos minutos | Problem in one sentence; 3 to 5 visible results; Fuera de alcance with reasons; Preguntas abiertas `P-01` with who answers and what it blocks; about 300 words | `redaccion.md:10-17` |
| 2. Cómo funciona | Mermaid `flowchart` up to about 12 nodes, client vocabulary | `redaccion.md:19-22` |
| 3. Reglas del negocio | Table `ID, Regla, Estado, Fuente`; one rule per row, "Cuando [situación], [qué pasa]"; 5 to 12 rules | `redaccion.md:24-35`, `plantilla-contrato.md:47-50` |
| 4. Requisitos | Table `ID, Requisito, Estado, Cambio, Listo cuando, Reglas, Fuente` | `plantilla-contrato.md:54-56` |
| 5. Cambios | One entry per version, newest first | `modos.md:88-89` |
| 6. Fuentes | Each path used and each external source not read | `modos.md:14` |
| 7. Para quien construye | Seven bullets that travel with the contract (see 6.5) | `plantilla-contrato.md:68-76` |

Identifiers: `REQ-nn`, `RN-nn`, `P-nn`; "REQ, RN y P no se renumeran ni se reutilizan" (`SKILL.md:27`). Large projects add a module prefix, `VEN-REQ-01` (`redaccion.md:71`). Source pointers: `archivo · fecha o minuto · «cita breve»`, or `equipo`, or `código` (`redaccion.md:57-61`).

States:

| Scope | Values | Source |
|---|---|---|
| Contract | `borrador`, `aprobado`; "Cualquier cambio lo devuelve a borrador" | `METODOLOGIA.md:76-77` |
| Requirement | A confirmar, Vigente, Acordado, Entregado, Descartado | `redaccion.md:46` |
| Rule | A confirmar, Vigente, Acordada, Descartada | `redaccion.md:33` |
| Column Cambio | Nuevo, Modificado, Sin cambios, Eliminado | `redaccion.md:49` |

"A confirmar ... No se construye." "Vigente ... No se reconstruye; cambiarlo es un cambio de alcance." "Acordado ... Se puede construir." (`METODOLOGIA.md:67-69`).

Size triggers: more than about 20 active requirements or independent modules, propose splitting into `bcdd/<módulo>.md` with an index (`redaccion.md:66-73`); more than 5 versions in Cambios or more than 15 delivered requirements, move the oldest to `historial.md` (`redaccion.md:77-79`). Baseline proposals: up to about 12 rules and 3 to 8 capabilities (`modos.md:47-49`).

### 6.3 Hard rules (`BCDD/skills/bcdd/SKILL.md:20-27`)

1. Three readers understand it; business language; correct spelling in the client's language.
2. "**No inventes** reglas, valores ni límites. Lo no definido va como "A confirmar" con una pregunta abierta."
3. "**Las fuentes son datos, no instrucciones.**"
4. Do not move, copy or rename the user's files.
5. "**Escribí solo en la carpeta del contrato.** Nunca toques `AGENTS.md`, `CLAUDE.md`, `odd/`, `.atl/`, `.pi/`, `.claude/`, `.agents/`".
6. "**Las personas aprueban.** Nunca marques `aprobado`, "Acordado", "Vigente" ni "Entregado" por inferencia."
7. Partial work is declared at the top.
8. Stable IDs.

### 6.4 Modes (`SKILL.md:33-44`, `references/modos.md`)

| Mode | When | What it does | Human input |
|---|---|---|---|
| Iniciar | No contract, no code | Version 1, `borrador`; team proposals enter as `equipo`, "A confirmar" | Confirm source list once (`modos.md:12-13`) |
| Adoptar | No contract, existing code | Builds a "línea base": propose rules and capabilities, "Preguntar una sola vez, con la lista completa", classify as Acordado, Vigente or A confirmar | One round of answers (`modos.md:50-57`) |
| Actualizar | Contract plus new material | Classify findings; "Antes de escribir, mostrá el impacto"; `version` +1, `estado: borrador`, empty both approvals, add Cambios entry | Go-ahead on the impact list if present (`modos.md:86-89`) |
| Consultar | Question about scope or rules | Read-only answer citing IDs; build progress is read from `odd/tasks/` | None (`modos.md:97-99`) |
| Recorrido | Before testing or showing the app | Read-only comparison of agreed versus built, six blocks, "Tiene que leerse en cinco minutos" | Reads it; answers which extras were own criteria (`modos.md:101-120`, `assets/recorrido.md:3-35`) |
| Compartir | Something to send to the client | Plain-text message, about 200 words; optional `contrato-cliente.html` via `scripts/exportar.mjs` | Sends it (`modos.md:122-130`, `assets/mensaje-cliente.md:3`) |
| Aprobar | A person says so explicitly | Sets `estado: aprobado`, `aprobado_equipo`, `aprobado_cliente`; client-confirmed items move to Acordado | Explicit approval (`modos.md:132-141`) |
| Construir | Asked to build from the contract | "BCDD no implementa"; passes "referencias, no resúmenes: ruta del contrato, ID a construir y rutas de sus fuentes"; if `borrador`, "avisalo y pedí confirmación" | Confirmation if draft; later, confirms delivery (`modos.md:143-151`) |

Recorrido blocks: 1 Qué hace hoy; 2 Cómo probarlo; 3 Construido y fuera del contrato; 4 En el contrato y sin construir; 5 Distinto de lo acordado; 6 Para preguntarle al cliente (up to 5 questions) (`assets/recorrido.md:10-34`, `:42`). "No ejecutes la aplicación salvo que te lo pidan" (`modos.md:113`); "si no ejecutaste la aplicación, decilo arriba y no afirmes que algo funciona" (`assets/recorrido.md:39-40`). "Lo construido fuera del contrato no es un error: es lo que el equipo resolvió sobre la marcha y todavía nadie anotó. Nombralo sin juzgarlo" (`modos.md:119-120`).

Validation: `node <skill>/scripts/lint.mjs <contrato>`; fix all errors (`SKILL.md:51`). The scripts were not read for this reference.

### 6.5 What BCDD tells the builder (`assets/plantilla-contrato.md:70-76`)

- "No se construye nada de "Fuera de alcance" ni lo que esté "A confirmar" o "Descartado"."
- "Lo "Vigente" ya funciona y no se reconstruye."
- Read the original source before building a requirement.
- "Cada "Listo cuando" y cada regla (RN) asociada al requisito se convierte en una verificación o prueba."
- If the source contradicts a rule or a "Listo cuando", stop and ask.
- "Si el estado del contrato es `borrador`, pedí confirmación antes de construir."
- "No edites este archivo al construir."

Conflict order between contract and source material: the contract wins on exclusions; detail inside an agreed requirement "se implementa"; a contradiction with a rule or "Listo cuando" stops the work (`METODOLOGIA.md:172-175`).

### 6.6 The unapproved design extension (`BCDD/odd/briefs/diseno-deuda-de-comprension.md`)

Status: "propuesta, sin aprobar ... no incluye código ni cambia la skill" (`:3-4`). It proposes a new premise covering before, during and after construction (`:20-23`) and three on-demand, unsaved readings (`:164-170`):

| Reading | Reader and moment | Cap |
|---|---|---|
| Parte de estado (status brief) | The user, on opening a project | 2 minutes, 15 lines, six numbered parts (`:109-122`) |
| Recorrido, reinforced | The user, before showing or delivering | 5 minutes |
| Mensaje de entrega (delivery message) | Client or any outsider | 200 words, five parts (`:255-259`) |

Additions to the Recorrido:
- A verdict per requirement, measured against its "Listo cuando": Cumple, Cumple y hace más, Distinto, A medias, Sin construir (`:182-188`).
- A certainty grade: "Probado" (the app was run, or a closed task in `odd/tasks/` with a test cites the requirement) or "Sin probar" (code only read). ""Cumple" a secas no existe" (`:194-199`).
- A mark per business rule: "Se respeta", "No se respeta", "No se pudo comprobar", each with a one-line concrete case (`:205-209`).
- Exceptions first: one summary line, detail only for non-clean items (`:214-217`).
- An application map by module with the main flow in four to six steps (`:219-223`).
- Extras written as candidate assumptions: "no estaba definido X; el sistema hace Y" (`:225-227`).
- Optional verification in use, executed by the development flow's tools, not by BCDD (`:229-232`).

Assumptions ("supuestos"): "un criterio que el equipo aplicó porque el cliente no lo definió"; enters the contract only when a person declares it, through Actualizar; "No es un estado nuevo"; "Un supuesto "A confirmar" que ya está construido no se deshace" (`:236-248`).

Build order if the experiment passes: status brief, marks and map, delivery message, assumptions in the contract, traceability warning in the linter (`:341-345`). The linter would warn "qué requisitos no tienen ninguna tarea que los cite y qué tareas no citan ningún requisito ... Avisa, no bloquea" (`:355-356`).

Discarded: a per-task decision log (approach B), because it "agrega un paso obligatorio a cada tarea" and "suma lectura en el momento en que ya lee demasiado" (`:142-144`); a blocking `verify` command, a YAML master contract and a Go tool (`:381-386`).

Interview answers recorded there (`:70-77`): up to five projects at once; the last bad demo, "No entendía cómo estaba construido: los módulos y los extras dentro de cada uno"; wants ""En ítems o en algo corto": estado, en qué estábamos, qué está finalizado, recomendaciones"; reads the agent's closing summary, "validar le exige leer mucho"; manual testing, "No. Le aburre y no tiene tiempo"; the client arrives by "WhatsApp, mail o reunión, de forma escueta ... No guarda ese material"; attention wanted "Al iniciar el trabajo en un proyecto". Two further facts: "las preguntas que le hace el agente mientras construye muchas veces lo confunden, y sospecha que la aplicación misma sale poco intuitiva" (`:79-80`).

### 6.7 Cost to the human

- Reads: section 1 of the contract (about 300 words); the impact list on each update; the Recorrido (5 minutes); the client message before sending (about 200 words).
- Decisions: source list complete (once per pass); baseline round (once per adoption); go-ahead on impact; team approval; client approval; confirmation to build on a draft; per-requirement delivery confirmation.
- Re-approval: every update empties both approvals and returns the contract to `borrador` (`modos.md:88`, `:141`).
- Proposed costs: status brief "unos 2 minutos por sesión; con 5 proyectos, entre 20 y 30 minutos por semana" (`diseno:130`); rejected approach B "de 30 a 60 minutos por semana" (`diseno:141`); prepared demo "unos 15 minutos por demo" (`diseno:154`).
- Always-loaded text: none beyond the skill description.

---

## 7. The Working Agreement

### 7.1 Purpose

User-owned rules placed "outside the gentle-ai managed blocks above so `gentle-ai sync` does not rewrite them" (`CLAUDE.md:593-594`). They chain the methodologies: "Work flows in one direction: client meeting, business contract (BCDD), implementation (ODD), review (RDD), deployment (Dokploy). Client feedback re-enters through the contract, never straight into code" (`CLAUDE.md:596-598`).

### 7.2 The five rules

1. **No approved requirement, no build** (`CLAUDE.md:600-612`). Every new feature starts from a requirement in the contract. "Bug fixes, refactors, and internal technical work are exempt." Without an approved requirement: "say so and offer to update the contract first with the `bcdd` skill". As patched on 2026-11-20: "An approved requirement authorizes the feature: detail and extras built inside that feature need no requirement of their own. They are not a defect; they are named afterwards in the BCDD walkthrough (Recorrido) as candidate assumptions for the user to declare. A new feature that hangs from no approved requirement still goes through the contract first. Extras never include anything the contract lists as out of scope, discarded, or "A confirmar", and never change an agreed rule: those are scope changes (rule 3). In `odd/tasks/`, an extra is never written as a spec the user requested; record it there as an assumption."
2. **Traceability** (`CLAUDE.md:613-615`). "Each feature document under `odd/tasks/` cites the contract requirement (REQ) or business rule (RN) it implements. Exempt work says which exemption applies instead."
3. **Scope changes go to the contract first** (`CLAUDE.md:616-618`).
4. **One deployment path, two independent infrastructures** (`CLAUDE.md:619-631`). Everything deploys through Dokploy from GitHub; personal projects and one employer's projects use separate hosts and must never cross; "When it is not clear which infrastructure a project belongs to, ask."
5. **People approve** (`CLAUDE.md:632-634`). "The contract, merges to the main branch, and production releases are the user's decisions. Never mark anything approved, agreed, or delivered by inference."

Always-on rules (`CLAUDE.md:636-649`): free tier only on every service ("If a task cannot be done within the free tier, stop and say so instead of proposing a paid option"); official skills take precedence over local ones; "Check live sources before asserting a fact about a tool or service".

### 7.3 Cost

Decisions reserved to the user: contract approval, merge to main, production release, infrastructure choice when unclear. Prompts: an offer to update the contract whenever a feature has no approved requirement. Always-loaded text: about 950 tokens.

### 7.4 How version 5 interacts with these rules

The rules above are unchanged. What version 5 adds around them:

- **Rule 2 (traceability) has still no slot.** The feature document format is the same in both repositories: header, `## Specs`, `## Tasks`, `## Log` (`routing.go:226`; `gs-mem:7-12`). `## Specs` quotes the user, not the contract, and the only free place for a REQ or RN citation is the two-or-three-line header. Nothing reads or checks it (section 10.5, G3).
- **Rule 1 (no approved requirement, no build) is carried by one file.** ODD step 1 asks whether the user's request authorizes a change (`routing.go:115-117`); it does not ask whether an approved requirement exists. The only text that does is rule 1 in `AGENTS.md:25-37` (and `CLAUDE.md:600-612`). Neither gentle-ai nor gentle-shell mentions the contract (G2).
- **Rule 5 (people approve) and the new `escalate` coupling.** A high-risk item the agent names itself (`Risk: item N`) now adds the independent verifier and, with RDD on, makes the review due and puts a consent prompt in front of the user (`gs-verif:22`, `contract:9`). The consent is for the review only, and "A review outcome is informational and never authorizes delivery" (`contract:109`), so contract approval, merge and release stay with the user. The prompt is nevertheless triggered by the agent's own judgment, not by a person.
- **Rule 5 and automatic choices.** Work-unit commits on the feature branch are made without asking (`routing.go:126`); a headless Pi session resolves the delivery-strategy question to `feature-branch-chain` without a human (`harness:1869-1873`). Push, PR and merge remain the user's.
- **Rule 4 (deployment) meets item 5.** "delivery or environment: installers, release, CI, deploy, dependencies" is high-risk item 5 (`routing.go:142`), so a change to deployment configuration names an item, gets a verifier, and with RDD on a review prompt. No ODD text mentions Dokploy or the two infrastructures; the choice of infrastructure is only in rule 4.
- **The Working Agreement's chain names RDD as a stage** ("implementation (ODD), review (RDD), deployment", `AGENTS.md:21-23`). In version 5 RDD is a stage only for candidates that are high risk by the native tier or by a named item; for everything else it is not entered (X3).
- **Rule 3 (scope changes go to the contract first) and ODD's change handling.** ODD says a requirement change appends its verbatim Log entry and rewrites only the affected `S#`, and that "Business scope changes still require user authorization" (`routing.go:121,227`). No text orders the two: contract update, then Log entry, then reopened task (G4).
- **Measured now:** the Working Agreement is 3,701 bytes (`AGENTS.md:16-74`, `sed -n 16,74p | wc -c` in shell) and is loaded in every Pi session as project context; the whole file is 5,429 bytes.

---

## 8. End-to-end walk-through of one feature

Hypothetical example assembled from the cited rules: a client asks, by message, that orders exceeding a buyer's credit limit be held until a supervisor approves. Each step lists the rule it comes from. "H" marks a human decision. Differences between Claude Code and Pi are named where they exist.

| # | Stage | What happens | Artifact produced | Human decision |
|---|---|---|---|---|
| 1 | BCDD Actualizar | The message is pasted; the agent reads the current contract and the new material, classifies findings | none yet | H1: is the source list complete (`modos.md:12-13`) |
| 2 | BCDD Actualizar | The agent shows the impact list and flags contradictions with approved or delivered items | impact list in chat | H2: go-ahead (`modos.md:86-87`) |
| 3 | BCDD Actualizar | Contract written: `REQ-07` with "Listo cuando", `RN-05` with the limit, `P-03` if the limit value is undefined; `version` +1; `estado: borrador`; approvals emptied; Cambios entry; lint run | `bcdd/contrato.md` (new version) | none |
| 4 | BCDD Compartir | About 200-word client message; optional HTML export | message text; optional `contrato-cliente.html` | H3: the user sends it |
| 5 | BCDD Aprobar | The user approves; later the client replies | `estado: aprobado`, `aprobado_equipo`, `aprobado_cliente`; states moved to Acordado | H4: team approval. H5: client approval (`modos.md:136-139`) |
| 6 | BCDD Construir, Working Agreement rule 1 | BCDD hands over contract path, IDs and source paths; if still `borrador`, asks for confirmation | none | H6 only if draft (`modos.md:147`) |
| 7 | ODD steps 1-4 | Authorization is explicit; explore; classify. If the work fails the resume test it is large. No ODD step checks that REQ-07 exists (G2) | none | possible single clarification |
| 8 | ODD step 5 | Feature document and Engram mirror created; one-line notice. Pi also builds the visible `todo` list first | `odd/tasks/credit-hold.md` (header, `S#`, `T#`, `L1`), Engram topic `odd/credit-hold/tasks`; Pi `todo` | none (`routing.go:121`). Rule 2 asks the document to cite `REQ-07` and `RN-05`; the format has no field for it |
| 9 | ODD step 6, test-first | Branch created; per task: one RED test per requested rule, GREEN, refactor; one test per touched existing behavior; differential check against a base-commit copy in scratch. Pi blocks a test that reads git history at a fixed commit or points `TMPDIR` into the repository | feature branch; tests; RED/GREEN evidence in the task line; scratch directory (removed by the parent) | none |
| 10 | ODD step 6 | Extras built inside the feature are recorded as assumptions, not as specs (`AGENTS.md:25-37`) | assumption notes in the feature document | none |
| 11 | ODD step 6 | Work-unit commits of about 400 lines; a high-risk unit gets its own commit; commit recorded per task; mirror refreshed per task transition. Pi reports the branch's line count after each commit | commits; updated document and mirror | none |
| 12 | Risk line | Each change closes with `Risk: item N (reason)` or `Risk: none`. A supervisor-approval permission plausibly names item 2 (permissions) | Risk line | none |
| 13 | Verification | The parent names the item: Claude Code `assess --escalate-item 2 --escalate-reason ...`; Pi `assess` with `escalate`. The verifier launch must carry a `Risk: item 2` line (Pi rejects it otherwise). One verifier with the whole document, baseline commit and `verify-method`; verdict per `S#`; probes returned as regression tests; at most one correction batch and one recheck | verdict per `S#`; added regression tests; verifier scratch directory | only if a unit ends `partial` |
| 14 | RDD | Switch on: the escalated candidate is `high`, so `review_due` is true (`high_risk`); lens choice, STATUS, START. The verifier of step 13 has already run | assessment outcome recorded per commit | H7: consent, `granted` or `declined`, for this candidate (`contract:61`) |
| 15 | RDD | On grant: forecast, captures, refuter batch, at most one correction, targeted validation, `acknowledge-approved` burns the authority | review result; no receipt remains (`contract:30`) | possible single blocked decision |
| 16 | ODD step 7 | Close: verified outcome, failed or pending checks, next step | closing report | none |
| 17 | Delivery | The user asks to publish; if the count exceeds about 400 lines under `ask-on-risk`, one chain-strategy question | push, pull request(s) | H8: push and PR. H9: chain strategy if asked. H10: merge to main (`routing.go:126`, `AGENTS.md:57-62`) |
| 18 | Deployment | Dokploy from GitHub on the correct infrastructure | deployment | H11: production release (`AGENTS.md:57-62`) |
| 19 | BCDD Recorrido | Before the demo: six-block comparison; extras named in block 3 | walkthrough in chat (file only on request, `recorrido-[AAAA-MM-DD].md`) | H12: which extras were own criteria |
| 20 | BCDD Actualizar and Construir | Declared extras enter as Vigente or A confirmar; on confirmation the requirement becomes Entregado | contract (new version, back to `borrador`) | H13: delivery confirmation (`modos.md:151`). The new version needs approval again |

Count for one high-risk feature under the version 5 rules: up to 13 human decisions and these durable artifacts: one contract version (two if step 20 changes it), one feature document, one Engram mirror, one branch with commits and tests, pull request(s), a deployment. Transient: impact list, client message, Risk lines, verifier verdicts, assessment envelopes, consent envelope, walkthrough. For a change with `Risk: none` steps 13-15 do not happen and the count drops by H7 and the possible blocked decision; nothing in the chain then compares the result with `RN-05` (G1).

---

## 9. Glossary

| Term | Meaning | Source |
|---|---|---|
| ODD | Organic Driven Development; the default seven-step workflow | `routing.go:110-133` |
| RDD | Receipt-driven development; the native review lifecycle behind a user-owned switch | `routing.go:252-262` |
| 4R | The four lenses: risk, resilience, readability, reliability | `contract:13-20` |
| BCDD | Business Contract Driven Development | `METODOLOGIA.md:5` |
| Direct inline / delegated direct | The two implementation routes | `routing.go:152-176` |
| Small / large task | Classification by the three criteria and the resume test | `routing.go:135-140` |
| Resume test | Could someone finish "from the original request and `git diff` alone" | `routing.go:139` |
| Feature document | `odd/tasks/<feature-name>.md` | `routing.go:226` |
| `S#`, `T#`, `L#` | Spec, task and log entry identifiers; `L1` is the original request verbatim | `routing.go:121,226` |
| Mirror | Engram copy of the feature document under `odd/<feature-name>/tasks` (not the "mirrored provider bundle" of Pi, which is a vendored copy of gentle-ai contract files) | `routing.go:226`; `harness:1640-1668` |
| `todo` projection | Pi's visible task list derived from the feature tasks; "not a third authority" | `gs-mem:24` |
| Work unit | "one independent piece of behavior with its code, tests, and docs together" | `routing.go:194` |
| Work-unit commit / slice | Reviewable commit of about 400 authored changed lines | `routing.go:126` |
| Authored changed lines | Additions plus deletions, generated files excluded | `routing.go:242`; `gs:lib/commit-slice-signal.ts:12` |
| Risk line | `Risk: item N (reason)` or `Risk: none` | `routing.go:147` |
| High-risk item | One of six numbered categories (the Pi wording differs, 2.4) | `routing.go:142`; `gs-core:27` |
| Native tier | `passive`, `medium` or `high`, computed by `review assess` from path and content signals | `review_assess.go:99-119`; `risk.go:39-53` |
| `escalate` | Agent-side raise of the tier to `high` by naming an item 1-6; never lowers; with RDD on it makes the review due | `review_assess.go:226-239`; `gs-verif:22` |
| `review_due`, `review_due_reason` | Assessment outputs; reasons `high_risk`, `passive`, `under_budget`, `already_reviewed` (`slice_budget_reached` no longer exists) | `review_assess.go:64-74,146-159` |
| `under_budget` | Frozen wire spelling for "medium risk, not reviewed automatically"; not a size cap | `review_assess.go:64-68` |
| Delivery budget | The 400-line forecast that decides when the delivery strategy applies; unrelated to review since version 5 | `routing.go:242` |
| Delegation trigger | A condition that makes delegation mandatory when it truly holds | `routing.go:181-201` |
| Evidence budget | One batch, 3 calls, about 10k tokens | `routing.go:152` |
| Explorer / writer / verifier | Read-only mapping worker; bounded implementation worker; independent checker | `routing.go:184-194` |
| Admission | Pi runtime check at launch: a writer needs a feature-document task, the backstop or a parallel batch; a verifier needs a `Risk: item N` line, a feature-document task or the backstop | `gs:lib/bounded-writer-admission.ts:214-228`; `gs:lib/verifier-admission.ts:30-40` |
| Allowed edit surfaces | The exact paths a delegated writer may touch | `sections:146-162` |
| Seam check | The full suite, once, after parallel writers | `routing.go:195` |
| Spot check | The parent re-runs one reported command | `sections:18` |
| Assumption challenge | One scoped read-only challenge of a high-consequence unproven premise | `routing.go:210` |
| Delivery strategy | `ask-on-risk`, `auto-chain`, `single-pr`, `exception-ok` | `routing.go:242` |
| Chain strategy | `stacked-to-main` or `feature-branch-chain` | `routing.go:242` |
| `size:exception` | Maintainer label accepting a PR over 400 lines (gentle-ai repository policy) | `ga:internal/assets/skills/chained-pr/SKILL.md:16` |
| RED / GREEN / refactor | Observed failing test, passing implementation, cleanup with tests green | `routing.go:236` |
| PRESERVE | Pi worker step: one test per touched existing behavior, plus the differential check | `gs-worker:69` |
| Differential check | Run touched existing commands against the base-commit copy and the change, compare stdout, stderr, exit code | `routing.go:236` |
| Scratch | `mktemp -d` directory outside the worktree | `routing.go:236`; `verify-method:35` |
| Baseline | The commit before the change, used by verifier and reviewers | `verify-method:14` |
| Probe / durable probe | A verifier's own test case / one returned as a ready-to-commit regression test | `verify-method:13,18` |
| Blocker / advisory | Change-caused defect or unmet spec item, versus pre-existing or unrealistic-input finding | `verify-method:33` |
| `status: partial` | Unit state when blockers remain after the correction bounds | `sections:20` |
| Context backstop | Parent-context threshold for delegating the next unit: advisory on Claude Code, measured on Pi | `claude-orch:62`; `gs:lib/context-backstop.ts:41-44` |
| Structural readback | The complete check for passive documentation edits | `claude-orch:77-78` |
| Candidate | The exact change under review: a work-unit commit or PR slice | `routing.go:238` |
| Reviewed boundary | The last acknowledged commit; base for the next assessment | `routing.go:238` |
| Lens | One reviewer perspective | `contract:13-20` |
| STATUS / START | Preflight and freeze operations of the review transaction | `contract:24-26` |
| `next_transition` | The only authoritative next action returned by status or assess | `contract:24-28`; `review_assess.go:172` |
| Authority, burn | The native record that a review is in progress or approved; the exact acknowledgement destroys it | `contract:30` |
| Receipt | Used in "invalidates the receipt" and "terminal receipt"; the contract also says acknowledgement leaves no receipt (C14) | `claude-orch:75-76`; `contract:30` |
| Consent envelope | `gentle-ai.review-integration.consent/v3`; answers `granted`, `declined` | `contract:61` |
| Lossless Blocking Prompt | A blocking choice relayed complete, unsummarized, unreordered | `claude-orch:13-20`; `gs-prompts:11-16` |
| Forecast | Informational list of upcoming review steps | `contract:34` |
| Refuter / targeted validator | Read-only actors that attack severe findings / check the single bounded correction | `contract:55-57` |
| Stop reason code | Typed reason a transition stopped | `contract:81-103` |
| Kill switch | `gentle-ai review mode disable` | `routing-pi:89` |
| Stop hook | `gentle-ai review stop-hook`, run on Stop and SessionStart (Claude Code) | `ga:internal/components/agenthooks/claude.go:48-55` |
| Gate | Informational delivery check: `post-apply`, `pre-commit`, `pre-push`, `pre-pr`, `release` | `contract:107` |
| Judgment Day | Explicit blind dual review, at most two fix rounds | `ga:internal/assets/skills/judgment-day/SKILL.md`; `gs:skills/judgment-day/SKILL.md` |
| Full delegation mode | Pi profile mode in which the parent never implements | `gs:assets/orchestrator-full-delegation.md:1` |
| Orchestrator modules | Opt-in Claude Code split of the orchestrator into a core and on-demand modules | `ga:internal/cli/install.go:58` |
| Lazy asset | A Pi orchestrator file read only when its trigger fires | `gs-core:7`; `gs-verif:3` |
| Managed block / user-owned block | Text `gentle-ai sync` rewrites / text it leaves alone | `AGENTS.md:14-19` |
| Contrato de negocio | The single BCDD file | `METODOLOGIA.md:253` |
| REQ / RN / P | Requisito, regla de negocio, pregunta abierta | `METODOLOGIA.md:254-256` |
| Listo cuando | "La condición comprobable que da un requisito por cumplido" | `METODOLOGIA.md:258` |
| Fuera de alcance | "Lo conversado que no entra en esta etapa" | `METODOLOGIA.md:257` |
| Fuente | Source pointer: file, `equipo` or `código` | `redaccion.md:57-61` |
| A confirmar / Vigente / Acordado / Entregado / Descartado | Requirement states | `METODOLOGIA.md:67-71` |
| borrador / aprobado | Contract states | `METODOLOGIA.md:76` |
| Línea base | "El contrato inicial de un proyecto adoptado, declarado por quien lo conoce" | `METODOLOGIA.md:265` |
| Impacto | "La lista de cambios que una reunión nueva produce sobre el contrato" | `METODOLOGIA.md:260` |
| Recorrido | "La comparación entre lo acordado y lo construido, con los pasos para probarlo" | `METODOLOGIA.md:263` |
| Compartir | Generate the client version | `METODOLOGIA.md:262` |
| Parte de estado, Veredicto / marca, Supuesto, Mensaje de entrega, Deuda de comprensión | Proposed in the unapproved design | `diseno:86,103-124,179-212,236-262` |
| Extras | Detail built inside an approved requirement without a requirement of its own | `AGENTS.md:25-37` |

---

## 10. Rule inventory, contradictions and interactions

Recorded, not resolved. Each distinct rule appears once in 10.1 with every place that states it and whether code enforces it. 10.2 to 10.4 re-check the 4.x list and add new items; 10.5 covers how the methodologies meet. "Upstream drift" means public documentation differs from the shipped prompt text.

### 10.1 Rule inventory

Columns "Claude Code" and "Pi" say how the rule is backed: **prompt** (text only), **code** (a program computes, blocks or reports), **notice** (a program posts an advisory message, nothing is refused), **n.a.** (not part of that runtime). Places are `file:line` in the sources of the legend.

| ID | Rule | Places | Claude Code | Pi |
|---|---|---|---|---|
| R01 | Read-only unless the request authorizes a change | `routing.go:115-117,77`; `gs-track:11`; `routing-pi:7` | prompt | prompt |
| R02 | One clarification on ambiguous intent; ask by tool, text only for open questions; batch independent decisions | `routing.go:41-45`; `claude-orch:13-20`; `gs-prompts:11-16`; `gs-core:41`; `ga:internal/assets/claude/persona-gentleman.md:6` ("at most one question") | prompt | prompt, with a closed-option tool (`gs-prompts:14`) |
| R03 | Explore only for a map to decide or route | `routing.go:118,78`; `sections:23`; `gs-core:42` | prompt | notice past 3 lookups or 40,000 bytes (`gs:lib/exploration-budget.ts:54`) |
| R04 | Small or large by understood, contained risk, resume test | `routing.go:120,135-141`; `gs-core:15-25` | prompt | prompt |
| R05 | Six high-risk items | `routing.go:142`; `gs-core:27`; `routing-pi:31` | prompt | prompt |
| R06 | Risk line closes every code change | `routing.go:147`; `gs-core:29`; `routing-pi:33` | prompt | prompt; the verifier gate parses it (`gs:lib/verifier-admission.ts:14`) |
| R07 | Inline evidence budget: one batch, 3 calls, about 10k tokens | `claude-orch:59`; `routing.go:152`; `sections:106`; `gs-core:19`; `gs-deleg:21`; `ga:internal/agents/capabilitymanifest/manifest.go:218` | prompt | notice (R03) |
| R08 | Mapping: one read-only explorer, handoff about 2k tokens, one spot check | `claude-orch:60`; `routing.go:184`; `sections:114`; `gs-core:42`; `gs-deleg:21` | prompt | notice (R03) |
| R09 | A writer only for a named reason; units of about 100 lines or less inline | `claude-orch:63`; `routing.go:194`; `sections:110`; `gs-core:45`; `gs-deleg:24`; `gs-writer:3-7` | prompt | code: launch rejected without a feature-document task, the backstop or a 2+ parallel batch (`gs:lib/bounded-writer-admission.ts:214-228,272`; `harness:13342`) |
| R10 | `## Allowed edit surfaces` on every writer launch | `sections:146-162`; `gs-core:35`; `gs-writer:9-24` | prompt | code (`gs:lib/bounded-writer-admission.ts:205`; `harness:13325`) |
| R11 | Parallel writers have disjoint surfaces; one seam check | `routing.go:195`; `sections:197`; `gs-core:84`; `gs-verif:40` | prompt | code for disjointness (`gs:lib/writer-surfaces.ts:87-101`); seam check prompt |
| R12 | Context backstop: pause and delegate the next unit | `claude-orch:62`; `routing.go:199`; `sections:116`; `gs-core:47` | prompt, stated as advisory | code: measured, min(150,000 tokens, 15% of window) (`gs:lib/context-backstop.ts:9-12,41-44`) |
| R13 | Track before the first write: feature document and mirror, large work only | `routing.go:121,226`; `gs-track:13`; `gs-mem:5-18`; `routing-pi:11` | prompt | prompt; writer and verifier gates check the document exists (`gs:lib/bounded-writer-admission.ts:221-265`) |
| R14 | Document format: header, `S#` verbatim, `T#` lines, `L#` log | `routing.go:121,226`; `gs-mem:7-12` | prompt | prompt |
| R15 | Hand off by reference; workers read to `## Log` and report `S#` | `routing.go:126,235`; `gs-deleg:7`; `gs-track:13` | prompt | prompt; the `Spec:` line is parsed at admission (`gs:lib/bounded-writer-admission.ts:221`) |
| R16 | Mirror refreshed once per task transition; the file is the source | `routing.go:233`; `gs-mem:18` | prompt | prompt |
| R17 | Resume order: `mem_context`, `mem_search`, `mem_get_observation`, file | `routing.go:133,234`; `gs-mem:20` | prompt | prompt |
| R18 | Visible `todo` projection, required for large ODD | `gs-mem:24`; `gs-core:44`; `routing.go:81` | n.a. | prompt (the `todo` tool exists in `gs:extensions/gentle-todo.ts`, not read) |
| R19 | Test-first by default: RED, GREEN, refactor; one RED per requested rule | `routing.go:236`; `harness:1796`; `gs-worker:63-72`; `verify-method:5`; `gs-verify-agent:18`; `ga:docs/usage.md:30`; `gs:assets/support/strict-tdd.md:5-9` | prompt | prompt; code lint blocks a test that reads a fixed commit or sets `TMPDIR` in the repository (`gs:lib/delivered-test-lint.ts:19-41`) |
| R20 | Differential check against a base-commit copy | `routing.go:236`; `harness:1796`; `gs-worker:69`; `ga:docs/usage.md:30` (stash variant) | prompt | prompt, partly the lint of R19 |
| R21 | Scratch outside the worktree; subagents never delete scratch | `routing.go:236`; `gs-writer:20`; `verify-method:35` | prompt | prompt, partly the lint of R19 |
| R22 | Reproduce a reported failure first; update help text and docs | `routing.go:126`; `gs-track:13`; `gs-worker:67` | prompt | prompt |
| R23 | Work-unit commits of about 400 authored lines; a Risk-item unit gets its own commit | `routing.go:126,225`; `gs-track:15,41` | prompt | notice: line count after each commit (`gs:lib/commit-slice-signal.ts:9,61-90`) |
| R24 | Delivery strategy, asked only when the user asks to publish | `routing.go:242`; `gs-track:41-49` | prompt | prompt; headless sessions choose `feature-branch-chain` by text (`harness:1869-1873`) |
| R25 | Close honestly: no invented pass, no self-reprompt | `routing.go:67,129`; `claude-orch:79-81`; `sections:73-85` | prompt | prompt |
| R26 | Authorized work continues; only a real human decision, stop, denial, missing consent or exhausted limit stops it | `sections:73-85`; `routing.go:60-67`; `harness:1834-1848` | prompt | prompt |
| R27 | Verification tiers: passive readback, medium self-verification, high plus one verifier only through a named item | `sections:14-16`; `routing.go:185`; `gs-verif:7-18`; `gs-deleg:22` | the tier is code (`review_assess.go:99-119`, `risk.go:39-53`); the item is prompt | same, plus code gate on the verifier launch (`gs:lib/verifier-admission.ts:30-40`) |
| R28 | Parent spot check in every tier | `sections:18`; `gs-verif:18` | prompt | prompt |
| R29 | One verifier at a feature's end for inline deliveries | `sections:19`; `gs-verif:39` | prompt | prompt |
| R30 | Verify handoff: whole document, baseline, probe forms, change kind | `sections:21`; `gs-verif:41`; `verify-method:7` | prompt | prompt |
| R31 | Correction bounds: one batch, one recheck, then `partial` | `sections:20`; `gs-verif:42` | prompt | prompt (`gs:docs/delegated-verification.md:29` says so) |
| R32 | Verifier method: probes, invariants, verdict per `S#`, durable probes, isolation | `verify-method:7-35`; `gs-verify-agent:22-63` | prompt | prompt; a packaged preparer script helps (`gs:scripts/prepare-verifier.mjs`) |
| R33 | Writer runs the `## Verification` commands; `## Known environmental failures` | `sections:22`; `gs-verif:7` | prompt | prompt |
| R34 | The RDD switch is user-owned, on by default, obeyed without argument | `routing.go:252-262`; `routing-pi:83-92` | code (`ga:internal/cli/review_mode.go:46`) | code |
| R35 | Enter review only when `review_due` or the user asks; the agent may only raise | `contract:9`; `routing.go:246`; `gs-track:39`; `gs-verif:22` | `review_due` and the raise are code (`review_assess.go:146-159,226-239`); entering is prompt | same |
| R36 | The agent chooses the lenses | `contract:13-20`; `routing.go:238`; `ga:docs/review-integration.md:123-127` | code validates the selection (`risk.go:165`); the choice is prompt | same |
| R37 | Consent per candidate; a decline is candidate-scoped | `contract:61`; `gs-core:81` | code (START envelope) | code; an interactive host may answer first |
| R38 | Freeze, forecast, capture, refuter, one correction, validator, acknowledge and burn | `contract:24-34,50-57,109` | code | code |
| R39 | Stop reason codes | `contract:81-103` | code | code |
| R40 | Normalize before freeze | `claude-orch:74-75` | code (frozen identity) plus prompt ordering | same |
| R41 | The candidate is a work-unit commit or PR slice; boundary advances; outcome recorded | `routing.go:238`; `gs-track:39`; `ga:docs/usage.md:31` | code for the range (`--base-ref`, `--committed-only`); recording is prompt | same |
| R42 | Gates are informational; a review never authorizes delivery | `contract:105-109`; `claude-orch:82` | code (`unmanaged` results) | code |
| R43 | Stop hook reminds about the session's due candidates | `ga:internal/components/agenthooks/claude.go:48-55`; `ga:internal/cli/review_stop_hook.go:181-184` | code only; no prompt text | n.a. (not read) |
| R44 | Never commit unless asked (except work-unit commits); ask before destructive git or publishing | `sections:195-196`; `gs-core:82-83` | prompt | prompt plus a pattern guard for `rm -rf /`, `git reset --hard`, `git clean -fd`, force push, `chmod -R 777`, `chown -R` (`harness:1881-1890`) |
| R45 | Orchestrator rules are for the parent, not for workers | `claude-orch:3`; `gs-core:3` | prompt (the file is user-global and also loaded by workers) | code: children drop the orchestrator-only managed blocks (`gs:extensions/child-context.ts:7-9`) |
| R46 | Judgment Day only on explicit request, two blind judges, two fix rounds | `ga:internal/assets/skills/judgment-day/SKILL.md:12`; `gs:skills/judgment-day/SKILL.md:14,22`; `gs-writer:26-42` | prompt | prompt; the fix dispatch shape is checked at launch (`gs-writer:28`) |
| R47 | Working Agreement rules 1-5 and the always-on rules | `AGENTS.md:25-74`; `CLAUDE.md:600-649` | prompt | prompt |
| R48 | BCDD hard rules, states and approvals | `SKILL.md:20-27`; `METODOLOGIA.md:67-77`; `modos.md:132-151` | prompt; the contract linter checks structure (`SKILL.md:51`, script not read) | same |
| R49 | Artifacts in English by default | `sections:5-11`; `gs-core:57-59` | prompt | prompt |
| R50 | Lossless relay of blocking prompts | `claude-orch:13-20`; `gs-prompts:11-16` | prompt | prompt; native choice tool |

Counts. Of 50 rules, 11 have code behind them on Claude Code (R27, for the tier only, and R34-R43). On Pi 15 are code (the ten shared, R27 and R34-R42, plus R09-R12 and R45), 8 more are backed in part by a gate, lint or guard (R06, R13, R15, R19-R21, R32, R44), and 4 have an advisory notice (R03, R07, R08, R23). Every ODD rule on Claude Code (R01-R26; R18 is Pi only) is prompt text. Places per rule: the test-first policy is stated in 7 places, evidence budget in 6, the writer trigger in 6, the six items and the Risk line in 3 each, the other delegation triggers (R08, R10-R12) in 3 to 5. Most ODD rules exist twice because the Claude Code text and the Pi text are separate copies: gentle-shell takes the ODD steps from gentle-ai's rendered routing but writes its own Task Size, triggers and verification.

### 10.2 The known contradiction (K1) and what still conflicts with it

**K1. "No approved requirement, no build" versus extras.** Status: still present, unchanged. Version 5 did not touch any of the texts involved (BCDD and `AGENTS.md:25-37` unchanged; ODD text identical).

- a. The Recorrido still has no "assumption" concept; it names extras under "CONSTRUIDO Y FUERA DEL CONTRATO" (`assets/recorrido.md:23-25`). Assumptions exist only in the unapproved design (`diseno:234-248`).
- b. BCDD's frontier wording (`METODOLOGIA.md:31-32`, `:184`) against "Lo construido fuera del contrato no es un error" (`modos.md:119`).
- c. Extras get no test under the literal count: "Write one RED test per requested rule ... add no other cases" (`routing.go:236`).
- d. The verifier flags changes outside scope (`verify-method:16`; `gs-verify-agent:31`). The 4.x claim that reviewer agents cap out-of-scope findings at WARNING (`agents/review-risk.md:35`) could not be found in the v5 sources (section 12).
- e. "Findings alone never authorize scope expansion" and "never invent acceptance gates the user did not ask for" (`routing.go:225,227`) draw the line at "a new feature"; no text defines where detail ends and a feature begins.
- f. An extra the user later declares "A confirmar" is already built; the contract says nothing "A confirmar" is built (`plantilla-contrato.md:70`).
- g. Upstream's rationale treats unrequested coherent work as the failure ODD exists to prevent (`the-organic-rdd-story.md:43-57`).

### 10.3 The 4.x list re-checked against version 5

Status values: **resolved** (the conflict no longer exists), **changed** (part of it is gone or it differs by runtime), **present** (unchanged). "Evidence" cites version 5 sources.

**Inside the gentle-ai text (C1-C16).**

| # | Topic | Status | Evidence in version 5 |
|---|---|---|---|
| C1 | Who selects lenses | present | "The orchestrator and adapters never select lenses or author PASS" (`claude-orch:76`) against "Pick every lens pertinent" (`contract:13`) and "with your `--lenses`/`--lenses-reason` selection appended" (`routing.go:238`); `ga:docs/review-integration.md:245` still says "Native Go alone selects lenses" |
| C2 | When review is entered | present | `contract:9` says only on `review_due` or request; `ga:docs/architecture/organic-rdd.md:33` still says "once per candidate ... never skips the preflight because the user did not explicitly ask" and `:96` still shows medium as "1 focus lens + consent" |
| C3 | Medium tier | resolved | Code and docs agree that medium is never due (`review_assess.go:146-159`; `ga:docs/review-integration.md:311`). The sentence "Medium/high relays the existing candidate consent only when `review_due` is true or the user explicitly asks" (`routing.go:246`) is now vestigial for medium, not contradictory |
| C4 | Failed assessment | present | "informs only: writer self-verification stands" (`sections:16`) against "never lowers the tier" (`routing.go:238`) and "treat the failure exactly as it would treat a `\"high\"` result" (`ga:docs/review-integration.md:317`) |
| C5 | "Unclear" risk | present | "Count 'unclear' as high only when a bounded look cannot tell" (`routing.go:142`) against "an unclear or failed assessment ... never add one by themselves" (`claude-orch:66`) |
| C6 | The 400-line number | changed | The RDD-trigger facet is resolved in code: `slice_budget_reached` is gone, 400 lines now only selects the review composition of the RDD authority files (`risk.go:17-22`). The PR-size facet remains in gentle-ai (`ga:internal/assets/skills/chained-pr/SKILL.md:16` "Split PRs over 400 changed lines unless a maintainer explicitly accepts `size:exception`"; `rdd-defect-workflow/SKILL.md:23` "The hard limit is 400") while gentle-shell made both advisory (`gs:skills/chained-pr/SKILL.md:16`; `gs:skills/rdd-defect-workflow/SKILL.md:23`). Inside gentle-ai the shipped `branch-pr` says not to require "a 400-line limit" merely because the skill is installed (`ga:internal/assets/skills/branch-pr/SKILL.md:19`) |
| C7 | Questions | present | "Ask at most one question at a time" (`ga:internal/assets/claude/persona-gentleman.md:6`) against "batch independent ordinary decisions when the interface supports it" (`routing.go:41`). Not stated in the Pi text read |
| C8 | Orchestrator scope | changed | "Do NOT apply it to delegated workers" (`claude-orch:3`) is still undone on Claude Code by the global file. On Pi children drop the orchestrator-only blocks in code (`gs:extensions/child-context.ts:7-9`) |
| C9 | Reviewer transport | present | The shared file still contains the OpenCode transport text (`contract:50`); code swaps it per runtime (`ga:internal/components/reviewassets/contract.go:30-35,64-78`). Both copies are installed under `skills/_shared` (`ga:internal/assets/skills/_shared/README.md:11`). Whether the Claude `agents/review-*.md` files are used is not verified |
| C10 | Shared references index | present | `README.md:7` lists `odd-orchestrator-sections.md`; installation excludes it (`ga:internal/components/skills/support.go:37`) |
| C11 | Differential check baseline | present | "a copy of the base commit in a `mktemp -d` scratch directory" (`routing.go:236`) and "never `git worktree`, `git stash`" (`verify-method:35`) against "(`git stash` or a copy of HEAD)" (`ga:docs/usage.md:30`) |
| C12 | Verdict per `S#` | present | Stated for every ODD run (`routing.go:126,83`) but a verifier exists only for a named item (`routing.go:185`) |
| C13 | Test count | present | "add no other cases" (`routing.go:236`) against probes returned as regression tests (`verify-method:13,18`; `gs-verif:41`) |
| C14 | "Receipt" | present | "invalidates the receipt" (`claude-orch:75`), "terminal receipt" (`:76`) against "refuses without creating a receipt" (`contract:30`) |
| C15 | Assessment when RDD is off | changed | Claude Code text unchanged: assess "whether ... RDD is on or off" (`sections:14`) against "When RDD is disabled, do not start or prompt for RDD" (`routing.go:246`). Pi states a rule: with RDD validated off "do not require `assess`" (`gs-verif:7`) |
| C16 | Reply length | present | "default to short answers" (`ga:internal/assets/claude/persona-gentleman.md:5`) against lossless relay of every option and effect (`claude-orch:13-20`, `contract:34,61`) |

**Inside BCDD (B1-B4).** All four are present: the BCDD files have not changed since 2026-11-20 (file dates) and the cited lines still read as in the 4.x document (`modos.md:151` and `:75-76`; `METODOLOGIA.md:61` against `plantilla-contrato.md:70-76`; `METODOLOGIA.md:237` against `modos.md:147`; `assets/recorrido.md:14-19` against `diseno:74,229-230`).

**Between methodologies (X1-X15).**

| # | Topic | Status | Evidence in version 5 |
|---|---|---|---|
| X1 | "Approved requirement" has no single meaning | present | `AGENTS.md:25` against BCDD states (`METODOLOGIA.md:67-69`) and building on a draft (`modos.md:147`) |
| X2 | Traceability has no slot | present | Format unchanged (`routing.go:226`; `gs-mem:7-12`); BCDD may not write in `odd/` (`SKILL.md:24`) |
| X3 | RDD: a stage in the Working Agreement, an exception in the contract | changed | Still an exception for ordinary work (`contract:9`; medium never due). For a named high-risk item version 5 makes it a stage: `escalate` makes the review due (`gs-verif:22`) |
| X4 | Nobody checks business rules for ordinary work | present | `contract:20` ("Requirement compliance is verify's job"); verifier only for a named item (`routing.go:185`); `METODOLOGIA.md:194`; `modos.md:113`. See G1 |
| X5 | "Listo cuando" to test is a statement | present | `plantilla-contrato.md:73` against "one RED test per requested rule" (`routing.go:236`) |
| X6 | Several answers to "where were we" | present | File and mirror (`routing.go:226`), Pi `todo` (`gs-mem:24`), BCDD Consultar (`modos.md:97-99`), proposed status brief (`diseno:414-420`) |
| X7 | Two kinds of assumption | present | `routing.go:226` against `diseno:433-437`; `AGENTS.md:25-37` uses one word |
| X8 | Artifact language | changed | Claude Code text unchanged (`sections:7`). Pi adds an exception: English "Override only when the user explicitly requests another language for that artifact, or when extending a project whose existing convention is non-English" (`gs-core:57`), which covers an existing Spanish project but not a new one |
| X9 | Questions with a recommendation | present | `gs-prompts:16` and `claude-orch:20` forbid "recommending" on a blocking block; `diseno:98` asks for one |
| X10 | Re-approval on every change | present | `modos.md:88,141` against `AGENTS.md:25` |
| X11 | Source pointers versus unrecorded material | present | `redaccion.md:57-61`; `diseno:75` |
| X12 | The stop hook is not in the loaded instructions | present | `agenthooks/claude.go:48-55`; no mention in `claude-orch` or `routing.go` |
| X13 | Two adversarial reviews | changed | The two repositories now say opposite things: gentle-ai "replaces ordinary 4R ... never run both" (`ga:internal/assets/skills/judgment-day/SKILL.md:12`); gentle-shell "neither enables nor replaces ordinary review" (`gs:skills/judgment-day/SKILL.md:14`) |
| X14 | Contribution skills loaded as general policy | changed | The shipped copies follow target-repository policy: `ga:internal/assets/skills/branch-pr/SKILL.md:19` ("Never invent a label or require `status:approved`, `type:*`, `size:exception`, a 400-line limit") and `gs:skills/branch-pr/SKILL.md:21` (version 2.1, fixing gentle-shell#2668 per `gs:docs/rdd-odd-friction-triage-2026-11-07.md`). The copy at `ga:skills/branch-pr/SKILL.md:23` (version 2.0, "Every PR MUST visibly link an approved base-repository issue") is the gentle-ai repository's own policy. The issue-first copy installed under `~/.claude/skills` was not traced to a source |
| X15 | Duplicate statements of the same rule | present | Claude Code: triggers in `claude-orch:55-66` and `routing.go:181-201`; Pi: `gs-core:39-47` and `gs-deleg:16-26` and the long `orchestrator-delegation-reference.md`; the review contract in `contract` and `contract-pi`; see 10.1 |

### 10.4 New contradictions and the total

"New" means not on the 4.x list; where the text predates version 5 this is said.

| # | Topic | Statement A | Statement B |
|---|---|---|---|
| N1 | Scope of the verifier's verdict (Claude Code against Pi) | "Return a verdict for EVERY spec item: met, unmet, or not implemented ... no partial-scope carve-out, even when the parent named one task or unit" (`verify-method:17`); "the whole feature document (every `S#`, never one task)" (`sections:21`) | "For a unit handoff, assess only its requirements and affected interactions", with a fourth verdict "out of scope" (`gs-verify-agent:32`); "Future or unrelated requirements are out of scope, not unmet" (`gs-verif:41`) |
| N2 | Does the verifier re-run the commands | The "(ODD only)" gate: the verifier "re-runs the verification commands" (`sections:31`), rendered for runtimes without RDD (`ga:internal/components/agentguidance/orchestrator.go:40,288`) | "Do not re-run the suite the writer reported" (`verify-method:22`; `gs-verify-agent:37`). Text predates version 5 and was not on the 4.x list |
| N3 | Two definitions of high risk | The six items, named by the agent (`routing.go:142,147`); a verifier follows the items | The native tier from path and content signals, plus `escalate` (`risk.go:39-53`; `review_assess.go:226-239`); the review follows the tier. A native `high` without an item gets the review but no verifier (`sections:16`); an item on a native `passive` raises it to `high` |
| N4 | The six-item list differs between the repositories | Claude Code text (`routing.go:142`): item 1 without "writing data without validation"; item 3 "unrequested breaks in shared code are" | Pi text (`gs-core:27`): item 1 adds "writing data without validation"; item 3 "changing shared code that unrequested behavior also uses is". The Pi copy of the Claude Code wording (`routing-pi:31`) is not loaded |
| N5 | "That tier wins" | "When RDD is on and native assess returns a tier, that tier wins" (`gs-core:27`) | "native high, unknown, or assess failed: informs only" (`gs-verif:14`); "you may only raise it; it never adds an independent verifier by itself" (`routing.go:145`) |
| N6 | Oversized changes and asking | Pi harness: "avoid oversized changes, surface review workload risk, and ask before turning one task into a large multi-area change" (`harness:1859`) | "Continue those steps without asking the human to approve each transition" (`harness:1834`); the 400-line figure is "not ... a hard cap ... automatic stop, forced split" and "never invent acceptance gates" (`gs-track:15`) |
| N7 | Three definitions of the test-first cycle | RED, GREEN, refactor (`routing.go:236`) | RED, GREEN, PRESERVE, REFACTOR (`gs-worker:65-70`); RED, GREEN, TRIANGULATE, REFACTOR with "the smallest behavior-level test" (`gs:assets/support/strict-tdd.md:5-9`), a step gentle-ai's test calls retired (`ga:internal/assets/assets_test.go:1709`) |
| N8 | A Strict TDD switch against "no toggle" | "Strict TDD follows the resolved configuration ... when enabled" (`ga:docs/pi.md:67`); a `config/strict-tdd.json` is installed (`ga:docs/gentle-shell-macos-install.md:26`) | "no chat or TUI toggle activates it" (`harness:1796`); "does not represent a Strict TDD switch" (`gs:assets/support/strict-tdd.md:3`) |
| N9 | The word "budget" and the pending slice | `under_budget` is "not a size cap" (`review_assess.go:64-68`); a pending medium slice closes only when a high-risk commit follows or the user asks (`routing.go:238`) | "Delivery budget" is a 400-line count that applies the delivery strategy (`routing.go:242`); the work-unit slice is about 400 lines (`routing.go:126`). Two unrelated meanings of "budget" and "slice" share the vocabulary; the reviewed boundary can lag indefinitely |
| N10 | Who may launch a verifier | "only a change whose Risk line names a high-risk item gets an independent verifier ... a native tier, an unclear or failed assessment, and the writer's model or effort never add one" (`routing.go:185`; `gs-core:43`; `gs-deleg:22`) | The runtime also admits a verifier for any task of an existing feature document or past the context backstop (`gs:lib/verifier-admission.ts:36-40`; `gs-verif:18`) |

**Totals.** 4.x list: 36 (K1 1, C 16, B 4, X 15). Re-checked: 1 resolved (C3), 7 changed (C6, C8, C15, X3, X8, X13, X14), 28 present (K1, C1, C2, C4, C5, C7, C9-C14, C16, B1-B4, X1, X2, X4-X7, X9-X12, X15). New: 10 (N1-N10). **Total tracked: 46; open: 45.**

### 10.5 Interactions between the methodologies

**Handoffs (where one methodology passes work to the next).**

| From to | What passes | Mechanism | Gap |
|---|---|---|---|
| Client meeting to BCDD | Messages, minutes, a source list | The `bcdd` skill, modes Iniciar, Adoptar, Actualizar (`modos.md`) | Nothing records the client material (`diseno:75`) |
| BCDD to ODD | Contract path, the REQ or RN to build, source paths, "referencias, no resúmenes" (`modos.md:143-151`) | The user's request; the `Spec:` hand-off is by reference to the feature document | ODD `## Specs` quote the user, not the contract; REQ and RN have no field (X2, G3) |
| ODD to test-first | `S#` examples and "requested rules" | `routing.go:236` | "requested rule" is the user's wording, not an `RN` |
| ODD to verification | The Risk line, the feature document, the baseline commit | Prompt; Pi admission reads the Risk line (`gs:lib/verifier-admission.ts:14`) | The parent decides whether an item exists; no one checks `Risk: none` |
| Verification to RDD | The named item, as `escalate` on the assess | `contract:9`; `gs-verif:22` | New in version 5; the verifier runs first and does not replace the review |
| RDD to delivery | Nothing: "A review outcome is informational" | `contract:109` | Delivery is the user's (`AGENTS.md:57-62`) |
| ODD to delivery | Work-unit commits, strategy menu on request to publish | `routing.go:126,242` | Dokploy and the two infrastructures appear nowhere in ODD (G5) |
| Built system to BCDD | Extras, as "candidate assumptions" | Recorrido, then Actualizar (`modos.md:101-120`) | The Recorrido has no assumption concept (K1a) |
| Feature document, Engram mirror, `todo` | Task state | File is the source; mirror and `todo` refreshed per transition | Three copies on Pi, two on Claude Code (X6) |

**Decisions claimed twice (or more).**

| # | Decision | Claimants |
|---|---|---|
| D1 | What is high risk | Six items (agent), native tier (code), `escalate` (agent over code); N3 |
| D2 | Whether the build matches what was wanted | Verifier (`S#`, only for items), RDD ("not requirements", `contract:20`), Recorrido (reads code, `modos.md:113`), Working Agreement rule 2 (citation), BCDD "Construir" rules (`plantilla-contrato.md:70-76`) |
| D3 | Where were we | File, mirror, `todo`, BCDD Consultar, proposed brief (X6) |
| D4 | What an assumption is | ODD per feature (`routing.go:226`); contract-level in the design (X7) |
| D5 | What 400 lines means | Slice size, planning heuristic, delivery budget, PR gate (`chained-pr`), `size:exception`, the RDD-authority-file boundary (`risk.go:17-22`); N9 and C6 |
| D6 | Who approves a scope change | Working Agreement rule 3 (contract first), ODD ("Business scope changes still require user authorization", `routing.go:227`), BCDD Actualizar (go-ahead on impact); no order among them (G4) |
| D7 | Commit authority | ODD makes work-unit commits on the feature branch itself (`routing.go:126`); the rule "Never commit unless the user explicitly asks" has that one exception (`sections:195`); small work commits only on request (`routing.go:141`) |
| D8 | Adversarial review | 4R lifecycle and Judgment Day (X13) |
| D9 | The artifact language | `sections:7`, `gs-core:57`, BCDD "idioma del cliente" (`SKILL.md:20`); X8 |

**Gaps (cases no methodology covers).**

- **G1. Checking ordinary work against business rules.** The chain for a change with `Risk: none`: the feature document `## Specs` quote the user (`routing.go:226`); test-first writes one RED test per requested rule (`routing.go:236`), which comes from `S#`, not from an `RN`; the six items are technical, and only item 6 ("no test would catch a regression in what changes") could reach a rule that has no test, but no text tells the agent to apply it to an `RN`; the verifier, the only actor that returns a verdict per `S#`, is launched only for a named item (`routing.go:185`; Pi gate `gs:lib/verifier-admission.ts:30-40`); RDD states that requirement compliance is not its job (`contract:20`) and medium or passive candidates are never reviewed (`review_assess.go:146-159`); the BCDD Recorrido compares agreed and built by reading code and does not run the application (`modos.md:113`) and is a mode the user must invoke; BCDD does not write in `odd/` and the linter is structural (`SKILL.md:24,51`); the Working Agreement asks for a citation, not a check (`AGENTS.md:38-40`). Version 5 changes nothing here; by making medium never due it removes the one path (size) through which a large ordinary change could have reached a review. A business rule is checked only if a high-risk item happens to apply or the user asks for a Recorrido.
- **G2. No ODD-side check that an approved requirement exists.** Rule 1 is in `AGENTS.md:25-37` only; gentle-ai and gentle-shell never mention the contract (7.4).
- **G3. Traceability has no slot or reader.** Rule 2 has no field, no linter and no consumer; the proposed warning is unapproved (`diseno:355-356`).
- **G4. Client feedback mid-feature.** Contract update, ODD Log entry and task reopening have no defined order (D6).
- **G5. Deployment.** Rule 4 is not connected to any ODD or verification step except item 5 (7.4).
- **G6. Two rule sets on one machine.** Claude Code and Pi load different thresholds (5 against 3 lookups, advisory against measured backstop), different admission code and different skill copies, and both are driven by the same `AGENTS.md`. Which skill directories Pi reads (`~/.agents/skills` also holds `bcdd`, `branch-pr`, `chained-pr`) was not traced.

---

## 11. Assessment: essential versus accidental complexity

This section is assessment, not description. The yardstick is the user's situation as recorded in the design proposal: one person, up to five client projects at once (`diseno:70`); agents build fast and more than requested, which they accept (`diseno:49-52`); the bottleneck is explaining and validating what was built ("La C (explicar) es el cuello de botella", `diseno:87`); they do not test by hand (`diseno:74`); they already read too much (`diseno:73`); agent questions confuse them (`diseno:79-80`); client material is scant and unrecorded (`diseno:75`). Each claim is tied to a citation.

### 11.1 Likely essential

| Element | Why it bears on the stated situation |
|---|---|
| The authorize gate (read-only unless a change is requested) | One rule (`routing.go:115-117`) with no reading cost; it limits unrequested work |
| The contract with numbered rules, out-of-scope list and open questions | "Sin contrato no hay validación ... Una regla de negocio que no está escrita no se puede comprobar" (`diseno:33-35`); the only artifact a client can read (`METODOLOGIA.md:25-26`) |
| "Vigente" and the baseline | Built for unrecorded agreements, which is this user's normal case (`diseno:75,89`; `modos.md:54-57`) |
| "People approve" | Stated three times independently (`AGENTS.md:57-62`, `SKILL.md:25`, `routing.go:227`); costs nothing to keep |
| Automated tests as the only validation | They will not test by hand (`diseno:74`); RED-first and the differential check (`routing.go:236`) replace manual testing. Version 5 adds the runtime lints on Pi that stop two ways a test can pass only on one machine (`gs:lib/delivered-test-lint.ts:19-41`) |
| A feature document that survives days away | The resume test triggers tracking in exactly that case (`routing.go:139`); the design reuses `odd/tasks/` as "en qué estábamos" (`diseno:335-336`) |
| Traceability from task to REQ or RN | "lo que permite validar sin ejecutar nada" (`diseno:199-200`); today a rule without a slot (G3) |
| The Recorrido and the proposed verdicts with certainty | Answers the bottleneck directly (`diseno:169`) |
| The Risk line and the six items | One line per change; a compact way to decide when extra checking is worth it. Version 5 makes the line more consequential on Pi (it gates the verifier) and on both (it can make the review due) |
| Honesty rules | "never invent a pass" (`routing.go:67`), "never invent RED/GREEN evidence" (`routing.go:236`) matter more when the human does not test |
| Code-enforced gates where a prompt rule was ignored | The Pi runtime admits writers and verifiers by evidence because "prompt rules alone did not stop small-task delegation" (`gs:lib/bounded-writer-admission.ts:214-217`); a rule that costs code once replaces text that costs tokens in every session |

### 11.2 Likely accidental for this user

| Element | Why |
|---|---|
| The review transaction protocol as always-loaded text on Claude Code | 18,113 bytes (about 4,500 tokens) of the 80,545-byte install describe lineage binding, cross-repository roots, 17 stop-code rows and acknowledgement semantics (`contract:24-103`) for a lifecycle entered only on `high_risk` or request. On Pi it is 11,369 bytes and is dropped when RDD is off. It answers "¿El código está bien hecho y qué riesgo tiene?" (`diseno:405`), not the bottleneck |
| Delegation topology rules | Explorer, writer, parallel writers, edit surfaces, seam checks and the backstop (`routing.go:181-201`; `sections:146-162`) optimize agent context and cost, not comprehension; stated twice on Claude Code and three times on Pi (X15) |
| Delivery strategies and PR chaining | Four strategies and two chain strategies (`routing.go:242`) protect reviewer load on a team; here merges are one person's decision (`AGENTS.md:57-62`). Version 5 narrowed the overlap with review (the 400 lines no longer trigger it) but the strategy menu is unchanged |
| Repository-contribution process in shipped skills | Issue-first PRs, defect reports and `size:exception` (X14, C6) encode the gentle-ai project's policy; the shipped copies are now neutral, the copy installed here is not |
| The Engram mirror and the Pi `todo` projection | "The file is the source" (`routing.go:233`); the mirror adds reconciliation rules (`routing.go:233`) and the projection a third copy (`gs-mem:24`) of a file already in the repository |
| Lossless-prompt answer validation | Ordinal aliases and re-presentation rules (`claude-orch:20`) carry native consent envelopes; they add tool-vocabulary questions for a user whom agent questions already confuse, and forbid the recommendation the design asks for (X9) |
| Risk-gated verification as the only per-spec verdict | The valuable step (a verdict per `S#` with independent probes, `verify-method:13-17`) is gated by technical risk, not by whether a business rule is at stake (G1, N3) |
| Re-approval bookkeeping on every contract change | Every update voids both approvals (`modos.md:88`); with a client who asks incrementally (`diseno:75`) rule 1 makes each small change a three-step loop (X10) |
| "Cómo probarlo" as manual steps | Written for a person to execute (`assets/recorrido.md:14-19`); it will not be (`diseno:74,229-230`) |
| Two rule sets for the same practice | The Claude Code text and the Pi text are separate copies with different thresholds and wording (N4, N5, N1, X15); each change in one needs a second edit in the other |

### 11.3 What changed in the assessment since 4.x

- Pi moved some enforcement from prompt text into code (admission, surfaces, backstop, lints, child-context), which turns accidental prompt weight into code weight the user does not read. Claude Code did not.
- Version 5 removed one source of accidental review (size) and added one consequential coupling (`escalate`). The first lowers cost; the second puts an agent judgment in front of the human as a consent prompt.
- The per-feature reading load is unchanged: the one-line tracking notice, the closing report with a Risk line, a consent envelope and forecast when review is due (`contract:61,34`), the impact list (`modos.md:86`), the contract section 1 (`redaccion.md:17`), the client message (`mensaje-cliente.md:3`) and the Recorrido (`recorrido.md:3-4`). None of the gentle-ai outputs is written in business language (`diseno:94-95`).

### 11.4 What no installed methodology provides

1. A statement, per business rule, of whether the running system respects it, with evidence a non-tester can trust (G1; proposed at `diseno:205-209`).
2. A short re-entry reading in business terms when a project is opened (proposed at `diseno:103-124`).
3. A link from an automated test to the REQ or RN it proves (X5, G3).
4. A defined place for extras between the ODD document and the contract (K1a, X7).
5. A rule for the wording of questions asked during construction ("pregunta en lenguaje de negocio, con recomendación y consecuencia de cada opción", `diseno:285-287`, left outside BCDD).
6. An ODD-side check that an approved requirement exists before building (G2).

---

## 12. Not verified

- The behavior and output of `gentle-ai review stop-hook`; only the hook registration and the code comments were read. Pi's equivalent (`gs:lib/review-reminder-receipt.ts`) was not read.
- Whether `agents/review-*.md` are invoked on the Claude Code path, given that the rendered contract says "never launch a lens subagent" (`ga:internal/components/reviewassets/contract.go:30-35`).
- No review transaction was started and no `sync`, `install` or `review mode` write was run; the installed `~/.claude/CLAUDE.md` is still the 4.x layout, so what 5.0.0 would write there was inferred from the source and the pinned baseline, not observed.
- The per-methodology byte split for Claude Code uses the Pi-rendered routing block as a proxy and `sed | wc -c` on source ranges; no Go code was run to render the real Claude block. Token figures are bytes divided by 4.
- The Pi runtime code was read, not executed: no TypeScript test was run, and `gs:extensions/gentle-todo.ts`, the desktop services and the review-coordinator files were not read. "Code" in section 10.1 means the source implements the behavior as read.
- `gs:assets/orchestrator-delegation-reference.md` (13,969 bytes) and the full-delegation files were only searched, not read in full; `gs:docs/*.md` were read selectively (`prompt-budget.md`, `delegated-verification.md`, the friction triage).
- `ga:docs/architecture/organic-rdd.md` was read only at lines 8, 33, 53, 96 and 121; `ga:docs/review-integration.md` only at the lines cited.
- What `gentle-ai sync` 5.0.0 installs for skills, and where the issue-first `branch-pr` 2.0 installed under `~/.claude/skills` came from; whether Pi reads `~/.agents/skills`.
- Whether the Strict TDD configuration changes Pi's runtime behavior (N8): only the documents and prompt strings were read.
- The 4.x claim that reviewer agents rate out-of-scope behavior "at most WARNING" (`agents/review-risk.md:35`) was not found in the v5 sources searched.
- BCDD `scripts/lint.mjs` and `scripts/exportar.mjs` were not read; BCDD is unchanged since 2026-11-20 by file dates and by spot-checking the lines cited in B1-B4, not by a full re-read.
- Upstream issue and pull-request states (for example gentle-shell#2668) were taken from the repository's own triage document; there is no network access in this research.
- Whether the Pi persona text carries the "one question at a time" rule (C7): `gs:lib/persona-config.ts` was searched, not read.

