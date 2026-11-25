# gentle-ai: prior-art reference (v5.0.0)

Research date: 2026-11-24. Subject: `gentle-ai` **5.0.0** (tag `v5.0.0`, commit `4716b3c`, 2026-11-22) and the installed 5.0.0 binary. Compared with tag `v4.6.0` (commit `08317b9`). The previous (4.x) document studied `main` two days after 4.6.0; this one reads release tags only, so differences from the 4.x text are either real changes or corrections of that document (both are labelled below).

Path convention: every path is relative to the `gentle-ai` repository root at `v5.0.0` and is written `path:line`. A path prefixed `4.6.0:` is in the v4.6.0 tree. Sizes are bytes measured with `wc -c` / `python` on the sources or on this machine; tokens are bytes divided by four (an estimate, not a tokenizer count).

## Changes since the 4.x document (4.6.0 to 5.0.0)

Scope of the real change. `diff -r` of the two tags reports 1,014 files that differ in bytes, but 885 of them differ only by the Go module path (`.../gentle-ai/v4` to `.../v5`). Ignoring that line (`diff -I 'gentle-ai/v[45]'`) leaves 129 files: 54 tests, 10 docs, 65 other (mostly `internal/cli/review*.go`, `internal/reviewtransaction/`, `internal/shellinstaller/`). The embedded asset tree has the same 128 files in both tags (670,060 bytes in 4.6.0, 670,674 in 5.0.0, measured on all non-`_test.go` files under `internal/assets`). Version 5.0.0 is a "remove legacy and de-duplicate" release, not a feature release. The release intent is documented in `odd/tasks/rdd-simplification.md` (a task plan whose tasks still read "commit: pending"; only part of it is in the tag).

| Kind | Change | Evidence |
| --- | --- | --- |
| Renamed | Go module `github.com/gentleman-programming/gentle-ai/v4` becomes `.../v5`; `go install ...@v5.0.0` | `go.mod:1`; `README.md:285-289` |
| Removed | Legacy v1 commands `review-start` and `review-step` (their handlers `RunReviewStart`, `RunReviewStep` and their help lines). Still present: `review-resume`, `review-bundle-export`, `review-bundle-import`, `review-validate` | `4.6.0:internal/cli/review.go:175,429`; `internal/app/app.go:143-148`; `internal/app/help.go:51-60` |
| Removed | 781 lines of legacy-authority repair code: `classified_authority_replay.go`, `legacy_alias_repair.go`, `legacy_fix_scope_quarantine.go`, `legacy_quarantine.go` in `internal/reviewtransaction/`; two CI test selectors for the classified repair | `diff` of `git ls-files`; `.github/workflows/ci.yml:338` |
| Removed | Legacy v1 is no longer announced by the v2 capabilities advertisement: `compatibility.modes` is `["compact-v2"]`, no `legacy_window`, feature `legacy_v1_target_scoped_read_only` dropped. Schema `capabilities-v2.6` edited in place (3,664 to 4,544 bytes), no version bump | `internal/cli/review_capabilities.go:135-146,345-358`; `docs/review-integration.md:137` |
| Removed | Due reason `slice_budget_reached`: a medium candidate is never due automatically, whatever its size. `under_budget` stays only as the frozen wire spelling for "medium risk, not reviewed automatically" | `internal/cli/review_assess.go:61-76,146-160` |
| Changed | One decision for "review due": `reviewAssessDue`. The Stop hook no longer recomputes it; it reads `review assess` run in-process over the selectors of the offered START | `internal/cli/review_assess.go:146`; `internal/cli/review_stop_hook.go:178-185,457-470` |
| Added | Agent escalation text in both review contracts: if the agent judges a candidate high risk (rubric item 1-6) it adds `--escalate-item/--escalate-reason` (Pi: `input.escalate`) to the same assess; "a verifier never replaces this review for a high or escalated candidate". Contracts grew 16,948 to 17,241 bytes (`review-ledger-contract.md`) and 11,048 to 11,369 (`-pi.md`) | `internal/assets/skills/_shared/review-ledger-contract.md:9`; `...-pi.md:7` |
| Added | STATUS contract v9 gains the typed collect `intended_untracked_selection_required` (issue #6156), schema 11,896 to 16,148 bytes | `contracts/review-integration/v2/schemas/status-v9.schema.json` |
| Changed | `review abandon` widened: authorization binding keeps its eight frozen lines and gains extra lines for cascaded recovery successors or unverifiable discarded work. 526 changed lines | `internal/reviewtransaction/compact_abandon.go`; `internal/cli/review_abandon.go:12-16` |
| Added | Hermes config directory resolution (`HERMES_HOME`, `%LOCALAPPDATA%\hermes` on native Windows, else `~/.hermes`), also used by the skill-registry scan root | `internal/system/hermes_paths.go`; `internal/skillregistry/registry.go:80`; `internal/agents/hermes/adapter.go:165-168` |
| Added | Gentle Shell installer hardening in the Go binary: install lock, download retry and redirect limits, busy-binary handling on Windows, Linux preflight, Homebrew hint (10 new files in `internal/shellinstaller/`) | `internal/shellinstaller/user_install_lock*.go`, `user_download_resilience.go`, `user_install_flow_unix.go` |
| Changed | Update checker: exact stable-tag source-install hint on Windows, beta-ancestry check against `main` | `internal/update/check.go:135-148`; `internal/update/github.go:96-141` |
| Resized | Routing text: `routing.go` 46,674 to 46,661 bytes; rendered Pi routing fixture 30,805 to 30,792 | `internal/components/agentguidance/routing.go`; `testdata/routing-pi.md` |
| Resized | Rendered Claude Code managed blocks on this machine (measured now): orchestrator 49,171 bytes (4.x doc: 48,878), agent-routing 31,370 (4.x doc: 31,383), managed total 89,701 (4.x doc: 89,429). The +293 in the orchestrator equals the growth of `review-ledger-contract.md`, which is spliced into it | section 3.2 |
| Unchanged | Contract bundle version `CONTRACT_SEMVER` is still `1.6.0`, although the Pi review contract and Pi routing texts inside the bundle changed bytes (see section 6.3) | `contracts/review-provider-contract/CONTRACT_SEMVER` in both tags |
| Unchanged | Embedded asset file list (128 files); 12 per-agent `orchestrator.md` (same sizes); 18 adapters; component list; `sync`, `filemerge`, `backup`, `managedownership` code (no byte difference) | `diff -rq` |
| Corrected (4.x error) | The 4.x text said Go reads review-role models from `~/.pi/gentle-ai/models.json` and passes `--model/--thinking`. No Go file mentions `models.json`, in 4.6.0 or 5.0.0; `docs/review-integration.md:241` says the Pi model routing moved to gentle-pi's host relay | `grep -rn models.json internal --include=*.go` returns nothing |
| Corrected (4.x error) | The 4.x text listed `gentle-ai-bench` and `systemic-issue-triage` as shipped default skills. They are "contributor skills": selectable, but in no default preset | `internal/components/skills/presets.go:12-18,59-64` |
| Corrected (4.x gap) | The 4.x text did not know which agents receive the long Engram protocol. Now known: all except Claude Code with Engram >= 1.4.0 (section 3.1) | `internal/components/engram/protocol.go:17-60` |
| Re-measured | Size and count figures, hooks, local state, block sizes: all re-measured for this document. Not re-fetched: stars, forks, contributors, commit count (no network access used); the 4.x values would be stale anyway | section 1 |

Section order differs from the 4.x document because the emphasis changed: harness (2), rules (3), skills (4), hooks (5), Pi (6), other components and costs (7), reusable ideas (8), not verified (9). The 4.x architecture, managed-block, sync, backup, scope and agent-matrix subsections are kept, folded into sections 2 and 3.

## Summary

1. gentle-ai is a Go CLI/TUI that configures coding agents the user already has. It ships no agent. It writes instructions, skills, sub-agents, MCP entries, hooks and plugins into each agent's own files and, separately, **is** the runtime of one workflow: native code review ("RDD", `gentle-ai review ...`).
2. Only the review engine is enforced by code at run time. The rest of the workflow ("ODD": authorize, explore, classify, track, implement, close) is **text** that the binary writes into prompts. The binary never checks that an agent follows it; the text itself says its context backstop is "advisory guidance, not mechanically observed or enforced" (`internal/assets/skills/_shared/odd-orchestrator-sections.md:116`). What the binary does for the text is pin it with tests (drift ratchets, hash fixtures, leak markers).
3. Rule text is authored in three places: embedded assets (`internal/assets`, 128 files, 670,674 bytes; 108 of them are Markdown, 603,734 bytes), Go string literals (`routing.go`, 46,661 bytes; reviewer prompts in `lens.go`; CodeGraph guidance in `communitytool/codegraph_guidance.go`) and JSON schemas (`contracts/`). It is assembled per agent at write time, so no single file equals what an agent receives.
4. On Claude Code the managed blocks in `~/.claude/CLAUDE.md` are 89,701 bytes (about 22,400 tokens) in 5 blocks, plus a 7,128-byte output style, loaded into every session and, as observed in the 4.x work, also into sub-agents. Agents that do not run the review lifecycle receive a smaller, ODD-only rendering (VS Code Copilot instructions here: 75,402 bytes in total).
5. Hooks are few and Claude Code / Codex / OpenCode only: Claude Code gets five hook entries (two run the Go binary at every turn end). Pi gets none from the binary.
6. For Pi the binary installs four npm packages, removes its own old prompt blocks, writes two small config files, and exposes a versioned data bundle (review contract, routing text, schemas) that the separate `gentle-pi` package vendors. The prompt for Pi belongs to `gentle-pi`.
7. 5.0.0 removes legacy review commands and repair code, collapses the "review due" decision into one function, and keeps the provider-contract version at 1.6.0.

## How to read this document

| Label | Meaning |
| --- | --- |
| **Verified (repo)** | Read in the tag checkouts; cited as `path:line`. |
| **Verified (CLI)** | Output of a read-only command of the installed 5.0.0 binary (`--help`, `version`). |
| **Verified (local)** | Measured on this machine (`C:/Users/QuBit/`). Contents of credentials, `opencode.json`, backups and review records were not read, only sizes and counts. |
| **Inferred** | A conclusion from the above, not directly observed. |
| **Opinion** | A judgement. |

Nothing was built or executed except `gentle-ai --help` / `version`. No gentle-ai session was started and `sync` was not run.

## 1. Identity, license and maturity

| Item | Value | Evidence |
| --- | --- | --- |
| Repository / module | `github.com/Gentleman-Programming/gentle-ai`; module `.../gentle-ai/v5`, `go 1.25.10` | `go.mod:1-3` |
| Installed binary | `gentle-ai 5.0.0` | Verified (CLI) `gentle-ai --version` |
| License | MIT, "Copyright (c) 2025 Gentleman Programming"; names and logos under a separate trademark policy | `LICENSE`, `TRADEMARKS.md` |
| Size at 5.0.0 | 2,871 tracked files; 2,135 `.go` (1,329 `_test.go`); 529,759 Go lines, of which 197,846 non-test | `git ls-files`, `wc -l` |
| Size at 4.6.0 | 2,838 tracked; 2,103 `.go` (1,304 tests); 528,029 Go lines, 198,070 non-test | same, on the 4.6.0 tree |
| Largest packages (non-test lines) | `internal/cli` 37,268; `internal/reviewtransaction` 35,801; `internal/components` 27,116; `internal/shellinstaller` 20,993; `internal/tui` 15,628; `internal/agents` 6,016 | `find ... -not -name '*_test.go' | wc -l` |
| Agent adapters | 18 directories in `internal/agents/` | `ls internal/agents` |
| Embedded assets | 128 files, 670,674 bytes | `internal/assets/assets.go:3` embeds 15 directories |
| Test share | 62% of Go lines are tests (about 332,000 of 529,759) | derived |
| Release signing / provenance | `internal/releasepolicy`, `internal/releaseprovenance`, `.goreleaser.yaml`, `.github/workflows/promote-stable-rc.yml` (promotes an immutable RC to a stable tag) | repo |

Reuse implications (verified text, not legal advice): MIT allows copying code and text with the notice kept. `TRADEMARKS.md` requires forks to use distinct names and to say only that they are "based on or compatible with". `AI_POLICY.md`, `CONTRIBUTING.md`, `PRD.md`: not read.

Not re-measured this time: stars, forks, contributors, commit and release counts (4.x values: 9,441 stars, about 5,139 commits, 299 releases at 4.6.0). v4.0.0 retired the SDD workflow and its `sdd-*` skills (`docs/components.md:24`); 5.0.0 continues removing legacy.

## 2. Harness: what the Go binary enforces

Three kinds of "harness", ordered by how strongly they are enforced.

| Layer | What it is | Enforced how |
| --- | --- | --- |
| A. Review runtime | Candidate freeze, risk tier, lenses, admission, correction, burn, kill switch | Go code, with locks, schemas and typed refusals. Section 2.1-2.4 |
| B. Installer | Managed blocks, ownership ledger, snapshots, rollback, scopes, state | Go code at write time. Section 2.5-2.8 |
| C. Workflow text | ODD protocol, orchestrator rules, skills | Not enforced at run time. Pinned by tests so the text does not drift. Section 2.9 |

### 2.1 Review engine: size and layout

Verified (repo). The engine is about 59,000 non-test lines (35,801 + 22,390 + 832).

| Package | Non-test lines / files | Role |
| --- | --- | --- |
| `internal/reviewtransaction` | 35,801 / 99 `.go` (+144 test files) | Candidate snapshot and identity, risk, lens selection, transaction state, store, locks, burn, repair, recovery |
| `internal/cli/review*.go` | 22,390 / 54 (+212 test files) | The `review` command surface, STATUS/START/capture/ack, assess, stop hook, transport, provenance |
| `internal/reviewerprovider` | 832 | Closed runtime list, role contracts, adapters for Claude and Codex |
| `internal/consentenvelope` | small | Typed consent envelope `gentle-ai.review-integration.consent/v3` |
| `internal/providercontractbundle` (+`cmd`) | `bundle.go` and tests | Data-only release bundle for runtimes without a prompt (section 6.3) |
| `contracts/review-integration/{v1,v2}`, `contracts/telemetry` | 32 files in `v2/schemas/` | Machine-readable wire contracts (STATUS up to v9, capabilities v2.6) |

Commands (Verified (CLI) `gentle-ai --help`, and `internal/cli` dispatch): `review mode enable|disable|status`, `assess`, `status --contract gentle-ai.review-integration/v2 --next-transition`, `start`, `capabilities`, `capture-result`, `capture-refuter`, `capture-correction-plan`, `capture-validation`, `capture-unachievable`, `lens-context`, `inspect-candidate`, `acknowledge-approved`, `repair --preflight`, `invalidate`, `abandon`, `recover`, `reclaim`, `store-reset`, `inspect-authority`, `reopen-results`, `validate --gate`, `schema`, `stop-hook`, `opencode-transport`. Installed `capabilities` schema in this document's sources: `capabilities/v2.6`, contract `gentle-ai.review-integration/v2`.

### 2.2 Review lifecycle as code

1. **Assess** (`internal/cli/review_assess.go`). Classifies a candidate as `passive`, `medium` or `high` without creating authority, and returns `review_due`. `reviewAssessDue` (`:146`) is the only place the decision is made: consumed candidate gives `already_reviewed`; `high` gives due (`high_risk`); `medium` gives not due (`under_budget`, "size is a reviewer prompt budget, not risk"); anything else `passive`. The agent may raise but never lower the tier with `--escalate-item <1-6> --escalate-reason` (reason at most 500 bytes, one line).
2. **Risk classification** (`internal/reviewtransaction/risk.go`). Evidence-only: "Volume deliberately no longer selects a review tier: a five-line authorization edit outranks a five-thousand-line mechanical rename" (`:13-20`). Signals include `auth`, `security`, `payments`, `data_exposure`, `data_loss`, `permissions`, `shell_process`, `dangerous_sink`, `agent_escalation` (`:46-60`). `LargeChangeLines = 400` (`:22`) applies only to the RDD authority files themselves.
3. **Lens policy** (`risk.go:136-165`, `transaction.go:1252-1300`). Tier to lens count: passive 0, medium 1, high 4 (risk, resilience, readability, reliability). An agent may name 1-4 lenses on medium or high, in canonical order, with a reason.
4. **Status / start**. A selectorless `review status ... --next-transition` preflights the current worktree and returns the one exact START to run. START freezes the candidate (trees, manifest, subject hash) bound to lineage, worktree and target, and may first return the typed consent envelope the agent must relay unchanged. Every later call is the previous call's `next_transition`.
5. **Lens context and capture**. Reviewers read only provider-bound immutable trees through `review inspect-candidate`; their prompt starts with `GENTLE_AI_REVIEW_BINDING` plus one-line JSON; the result must echo `subject_hash` and report completed inspection of the full manifest.
6. **Refuter**. Severe (BLOCKER/CRITICAL) findings with candidate causality go to one refuter batch per transaction. Codex can run one reproducing command in a fresh scratch copy with network off; other runtimes cannot, and the receipt says `probe unavailable on <runtime>` (`docs/review-integration.md:221-241`).
7. **Correction**. At most one bounded correction (`MaxCompactCorrectionAttempts = 1`, `compact.go:23`; correction at most 200 changed lines, `risk.go:23`; budget policy `floor_two`, `compact.go:32`), then targeted validation.
8. **Approve and burn**. A successful final capture records `approved` with one exact `review.acknowledge-approved` transition; only that call burns the authority (`compact_burn.go`, `compact_terminal_consumption.go`). Approval never authorizes commit, push, PR or release.

### 2.3 Budgets and bounds in code

| Bound | Value | Where |
| --- | --- | --- |
| Native frozen-candidate evidence ceiling | 4 MiB | `internal/reviewtransaction/frozen_candidate_context.go:21` |
| Per-runtime reviewer context budget | 200 KiB (`200 << 10`), same for every registered runtime and, fail-closed, for unknown ones | `internal/reviewerprovider/capture_runtimes.go:12,24-31` |
| Effective lens budget | the smaller of the two above; evidence is refused with `lens_context_budget_exceeded`, never truncated; the request context counts against it | `internal/cli/review_lens_context.go:49-70` |
| Provider result limit | 4 MiB per role | `internal/reviewerprovider/contract.go:169-189` |
| Lens context assembly timeout | 120 s | `review_lens_context.go:26` |
| Role capture timeout | 600 s | `internal/cli/review_provider_role_capture.go:34` |
| Maintenance lock wait | 2 s | `internal/reviewtransaction/store_lock.go:25` |
| Stop-hook payload cap | 1 MiB | `internal/cli/review_stop_hook.go:33` |
| Escalation / lens reason | 500 bytes, one line | `docs/review-integration.md:112-131` |
| Process-boundary scan | 8 MiB per content readback | `risk.go:25-29` |
| Correction | 1 attempt, at most 200 changed lines | `compact.go:23`, `risk.go:23` |
| Backup retention | 5 unpinned snapshots | `internal/backup/retention.go:15` |

### 2.4 Admission and guards in the review runtime

- **Closed runtime list.** Only `claude-code`, `codex`, `opencode`, `pi` may act as review runtimes (`internal/reviewerprovider/runtimes.go:11`); the same four are the only agents that receive RDD content (`internal/model/rdd.go:12`) and the only ones whose capability manifest advertises the review transport (`internal/agents/capabilitymanifest/manifest.go:147-190`). A parity test fails if the lists drift (`rdd.go` comment).
- **Transport per runtime.** Claude Code and Codex run the reviewer in process (`review capture-* --agent --execute`, `CapturesInProcess`, `capture_runtimes.go:50`); OpenCode uses a managed plugin that spawns `gentle-ai review opencode-transport`; Pi uses a host relay that must declare `gentle-pi.review-relay/v1` through the environment variable `GENTLE_PI_REVIEW_RELAY_CONTRACT`, otherwise Pi "stays fail-closed at admission" (`internal/cli/review_transport_capability.go:70-72`).
- **Admission of results.** Provider-bound immutable trees only; unknown fields refused; BLOCKER/CRITICAL need proof of introduced or worsened behavior (prompt text in `internal/components/reviewassets/lens.go:58-100`; schema in `internal/reviewtransaction/reviewer_envelope.go`; admission in `artifact_admission.go`, `compact_reviewer_capture.go`).
- **Repository context handles.** `rctx2_` digests for most runtimes; `rctx3_` for OpenCode, sealed with AES-256-GCM under a 32-byte per-user key `~/.gentle-ai/review-context.key` (`repository_context_seal.go:34`; `docs/review-integration.md:56`). A relay refuses the wrong prefix and names the STATUS that reissues the task.
- **Kill switch.** `review mode` global (`state.json` `rdd_mode`) and clone-local (`<git-common-dir>/gentle-ai/review-mode/...`). On by default; any explicit off wins; a repository can disable for one clone but never require. The gate runs in every mutating verb, after request validation and when the repository root resolves, so a refusal provably wrote nothing; reads, `validate`, `abandon` stay available (`internal/cli/review_kill_switch.go:9-40`).
- **Asset provenance.** Reviewer assets are version-bound: the binary compares `assets.ManagedDigest()` (SHA-256 over every embedded path and byte, NUL-delimited, `internal/assets/managed_digest.go:25-60`) with the digest recorded in `state.json`; mismatch refuses review operations with "managed reviewer assets are outdated; run `gentle-ai sync`" (`review_asset_provenance.go:11`). Local state digest: `sha256:df43293b...` after a sync on 2026-11-24.
- **Storage safety.** Per-repository `LOCK` and maintenance lock; `secure_open*`, `rar_path_safety*`, `publish_immutable_*` (platform-specific safe open and atomic publish); unsupported filesystems refused (`rar_unsupported_filesystem.go`); cross-repository reviews only after the user authorizes the second repository, with Go resolving its root (`docs/review-integration.md:35-47`).
- **Recovery verbs** (all in the binary): `repair --preflight`, `invalidate`, `abandon`, `recover`, `reclaim`, `store-reset`, `reopen-results`, `inspect-authority`. 5.0.0 removed the legacy-alias and quarantine repair code (section "Changes").
- **Refusal ratchet.** `.refusal-ratchet-baseline.txt` lists 950 operator-facing refusal strings by file (`:1-950`); the `refusal:by-design` comments in code mark ones that are intentional. (Inferred: a test fails when a new refusal appears unannotated; the test was not read.)

### 2.5 Installer: managed blocks

Verified in `internal/components/filemerge/section.go`.

- Markers are HTML comments `<!-- gentle-ai:ID -->` / `<!-- /gentle-ai:ID -->` (`:23,271`).
- `InjectMarkdownSection` (`:280`): replaces only the text between markers; appends if absent; removes the block when content is empty; removes duplicate copies and orphan markers (issue #301).
- "Content outside markers is never touched" (`:274`). One exception: `StripLegacyPersonaBlock` (`:48`) removes free text before the first marker when it holds three persona fingerprints. Inferred: a user section with all three strings would be stripped.
- Component order matters because of that exception: persona first (`internal/cli/sync.go:284-296`).

Other write mechanisms (unchanged since 4.6.0):

| Target | Mechanism | Evidence |
| --- | --- | --- |
| JSON settings | Deep merge of an overlay, `__replace__` sentinel to replace a subtree | `filemerge/json_merge.go:1100-1106` |
| JSONC (Claude settings, OpenCode) | Hook writers rewrite only the `hooks` value, preserving comments | `docs/review-integration.md:33` |
| TOML, YAML | Dedicated mergers | `filemerge/toml.go`, `yaml.go` |
| Whole owned files (sub-agents, modules) | SHA-256 ownership ledger `{"version":1,"files":{name: sha256}}`; a differing file is "preserved, not updated" | `internal/managedownership/ledger.go:17-30`; `docs/rollback.md:140` |
| Every write | temp file, fsync, rename, read-back; no-op when bytes equal | `filemerge/writer.go:92-102` |

Local ledger: `C:/Users/QuBit/.claude/agents/.gentle-ai-native-agent-ownership.json`, `version: 1`, 8 files (Verified (local)).

Adapter abstraction (`internal/agents/interface.go:16`): components ask an adapter where (`SystemPromptFile`, `SkillsDir`, `SettingsPath`, `MCPConfigPath`, ...), how (`SystemPromptStrategy`, `MCPStrategy`), and whether (`Supports*`). Strategies (`internal/model/types.go:163-199`): prompt: markdown sections (Claude Code), whole-file replace (OpenCode `AGENTS.md`), append, instructions file (VS Code), Jinja modules (Kimi), steering file (Kiro); MCP: separate files, merge into settings, dedicated `mcp.json`, TOML (Codex), YAML (Hermes).

### 2.6 Installer: sync, snapshots, rollback, scopes

- **sync** (`internal/cli/sync.go`). Agents: those in `state.json` `installed_agents`, or `--agent`. Components, in this order: persona, engram, context7, gga, skills (`:284-296`); permissions and theme only with `--include-permissions` / `--include-theme`; no `--component`. Prepare stage includes `prepare:backup-snapshot` (`:526`). Always installed besides components: routing guidance, hooks, review assets, CodeGraph guidance. Sync injects only; it installs no binaries.
- **Snapshots** (`internal/backup`). Before every install, sync, upgrade: `~/.gentle-ai/backups/<UTC>/` with `manifest.json` + `snapshot.tar.gz`; identical snapshots deduplicated; 5 unpinned kept (`retention.go:15`); entries record `existed`, so restore deletes files the run created. Local: 5 snapshot directories, 1,718,536 bytes in total (Verified (local)). The snapshot includes `~/.claude.json`, which can hold credentials; treat archives as sensitive (inferred from the 4.x manifest listing).
- **Rollback.** A failed step restores the pre-run snapshot; the restore does not detect edits made in between and takes no lock (`docs/rollback.md:91-98`); uninstall has no automatic rollback (`:113`).
- **Scopes**. `--scope global|workspace` (env `GENTLE_AI_INSTALL_SCOPE`). Workspace "never mutates global state, telemetry, backups, plugins, or routing guidance". Inferred: for Claude Code the orchestrator and routing blocks exist only at global scope.
- **Isolation variables**: `GENTLE_AI_HOME` (state dir), `GENTLE_AI_PI_CONFIG_DIR` (gentle-pi config folder, must be absolute, `internal/agents/pi/config_dir.go:11-46`), `GENTLE_AI_ENGRAM_BIN`.

### 2.7 State on disk (Verified (local), sizes only)

| Path | Content | Size now |
| --- | --- | --- |
| `~/.gentle-ai/state.json` (+`.lock`) | `installed_agents` (claude-code, opencode, vscode-copilot, pi), `installed_binary_version` 5.0.0, `managed_asset_digest`, `components`, `community_tools` (codegraph), `preset` full-gentleman, `rdd_mode` on, `last_synced_at` | about 1 KB |
| `~/.gentle-ai/backups/` | 5 snapshots | 1,718,536 B |
| `~/.gentle-ai/review-stop-hook/v1/` | one JSON per session | 2,840 files, 442,280 B; the oldest file is dated 2026-09-16; no pruning code found in `review_stop_hook.go` (its only path builders are `:327` and `review_start_target_evidence.go:156`) |
| `~/.gentle-ai/review-contexts/v1/` | repository-context handles | 86 files, 56,937 B |
| `<git-common-dir>/gentle-ai/` | per-repository authority (`review-transactions/`, `candidate-views/`, locks, clone-local mode) | not measured |

### 2.8 Telemetry

Anonymous, opt-out, on by default (`docs/telemetry.md`; `gentle-ai telemetry status` was not re-run). Runtime aggregates come from hooks: `telemetry runtime claude|codex|opencode --json` reads a hook payload (3 s stdin budget, `internal/cli/telemetry_runtime.go:23`), for Claude a transcript tail of at most 512 KiB (`internal/telemetry/runtime_claude.go:16`), then a 3 s HTTP send. The OpenCode plugin vetoes on `DO_NOT_TRACK`, `GENTLE_AI_TELEMETRY=0`, `CI`, `GITHUB_ACTIONS` (`internal/assets/opencode/plugins-v2/telemetry-runtime.ts:10-14`).

### 2.9 Layer C: how the binary pins text it does not enforce

Verified (repo), tests in `internal/assets/` and `internal/components/agentguidance/`:

- **Drift ratchet.** The twelve orchestrators are hand-maintained; named sections have a maximum number of distinct variants (Delegation Rules 11, State and Conventions 10, Skill Resolution Feedback 8, Agent Teams Orchestrator 6, Lossless Blocking Prompts 6, Language Domain Contract 2) and fail on new drift (`orchestrator_drift_ratchet_test.go:12-30`).
- **Required and stale phrases.** Every orchestrator must contain the evidence-budget clauses ("at most 3 calls", "approximately 10k tokens", "approximately 150k", "advisory") and must not contain retired triggers such as "20 tool calls" (`orchestrator_evidence_budget_test.go:35-52`).
- **Hash fixture.** `routing-sha256.json` pins the rendered routing text per agent (one hash per agent id; most ids share the same hash), `orchestrator-module-baseline.json` pins the module split, `routing-pi.md` pins the Pi block (`internal/components/agentguidance/testdata/`).
- **Render-time leak guard** (runtime, not test). For a runtime without RDD the renderer fails if the text still holds review words ("RDD", "receipt", "gentle-ai review", ...) (`internal/components/agentguidance/orchestrator.go:57-68,262-287`), and fails on any unresolved `{{GENTLE_AI_...}}` placeholder (`:252`). It also refuses to render an RDD runtime without its review contract (`ErrMissingReviewContract`, `:74-110`).
- **Skill lint.** Frontmatter rules (section 4.1), `retired_workflow_ratchet_test.go` (no retired workflow references), `skill_text_parity_test.go`, `language_contract_test.go`.
- **Adapter guard.** `internal/agents/adapter_forbidden_construction_guard_test.go` fails if an adapter package builds review CLI flags, revision identifiers or lineage identifiers itself: adapters must carry opaque provider output.

## 3. Rules: where the text is authored, assembled and written

### 3.1 Authoring locations and sizes

| Rule text | Authored in | Bytes (source) | Delivered to the agent as |
| --- | --- | --- | --- |
| ODD protocol: Authorize, Explore, Resolve uncertainty, Classify, Track, Implement, Close; Task Size; high-risk list; test-first; delivery | **Go string literals** `internal/components/agentguidance/routing.go` (RDD and non-RDD branches; Pi gets `piODDSteps`, `:76`) | 46,661 (file) | marker block `agent-routing`; Claude Code rendered: 31,370 |
| Orchestrator (delegation, verification gate, lossless prompts, skill resolution, native checking, review execution contract) | `internal/assets/<agent>/orchestrator.md` (12 variants: 11,809 to 19,359; total 187,642) + shared sections `skills/_shared/odd-orchestrator-sections.md` (27,650) + review contract `review-ledger-contract.md` (17,241) / `-pi.md` (11,369) + Go text for concurrent reviewer groups (`reviewassets/contract.go`) | see left | marker block `orchestrator`; Claude Code rendered: 49,171 |
| Engram protocol | `internal/assets/engram/protocol.md` (16,030) with four sections: `full` 11,944, `slim` 2,565, `passive-capture` 494 (Codex), `compact` 816 (Codex) | 16,030 | marker block `engram-protocol` (Claude Code here: slim, 2,635 with markers; OpenCode and VS Code here: full, 12,014) |
| Persona | `generic/persona-gentleman.md` 5,227, `persona-neutral.md` 5,319; Claude variants 2,122 / 1,953; Hermes 7,077 / 6,884; Kiro 4,762; Kimi 1,936 / 1,981; OpenCode 5,227 | per agent | marker block `persona` (Claude: 2,176; OpenCode: 5,281) |
| Output style (Claude, Kimi) | `claude/output-style-gentleman.md` 7,128; `-neutral.md` 5,446 | 7,128 | `~/.claude/output-styles/gentleman.md` + settings overlay |
| CodeGraph guidance | Go: `internal/components/communitytool/codegraph_guidance.go:33` | n/a | marker block `codegraph-guidance` (4,349) |
| Remote authorization | `generic/remote-authorization-contract.md` | 1,272 | nested block `remote-authorization` inside `agent-routing` (`remote_authorization.go:13-15`) |
| Reviewer sub-agent prompts | **Go** `reviewassets/lens.go:44-100` composes the body; embedded `claude/agents/review-*.md` (6.1 to 6.4 KB each) supply only frontmatter (`reviewassets/render.go:7-24`) | n/a | `~/.claude/agents/review-*.md` (installed 11.2 KB each; refuter 7,436) |
| Judgment Day agents | `claude/agents/jd-*.md` | 2,136 (fix) / 5,690 / 5,690 (judges) | `~/.claude/agents/jd-*.md` (installed 8,514 / 9,089 / 9,089) |
| Wire contracts | `contracts/review-integration/{v1,v2}`, `contracts/telemetry` JSON schemas | 32 files in v2 | consumed by the binary and by hosts |
| Skills | `internal/assets/skills/*` | 90,603 (skills) + 87,672 (`_shared`) | section 4 |

Agent selection for the orchestrator asset (`orchestrator.go:121-151`): runtime-specific files for Claude Code, Gemini CLI, Codex, Antigravity, Windsurf, Cursor, Kimi, Qwen, Kiro, Hermes; OpenCode and Kilo share `opencode/orchestrator.md`; every other agent (VS Code Copilot, OpenClaw, Trae, Copilot CLI, Conductor) gets `generic/orchestrator.md`, which has `model-capable` / `model-small` sections chosen by a capability flag (`selectGenericOrchestrator`, `:153-188`). Gemini and Qwen files have the same size (15,249) but differ in bytes.

Long Engram protocol: slim only for Claude Code and only when the installed `engram` is at least 1.4.0 (`engramProtocolVersionFloor`, `internal/components/engram/protocol.go:21-24,118-125`); everyone else gets the 11,944-byte `full` section. The slim form is safe because the Engram MCP server and a SessionStart hook deliver the protocol redundantly (stated in the block).

### 3.2 Assembly pipeline

Verified (repo): `internal/components/agentguidance/orchestrator.go:197-259` (`renderOrchestrator`).

1. Pick the per-agent asset (`:121`); for the generic one select `capable` or `small`.
2. Expand `{{GENTLE_AI_ODD_SECTION:<name>}}` from the shared sections file; sections have an `(ODD only)` variant used when the agent has no RDD (`:290-322`).
3. Replace OpenCode consent and Kilo delegation phrases (`:421-460`).
4. For RDD agents (Claude Code, Codex, OpenCode, Pi) replace the `#### Review Execution Contract` body with `reviewassets.ReviewExecutionContractFor(agent)` (`contract.go:37-46`: shared contract, transport block replaced by in-process text for compiled runtimes, plus the concurrent-group text); for others delete that section and run `stripReceiptDrivenDevelopment` with the leak check.
5. Substitute `{{GENTLE_AI_RUNTIME_AGENT_ID}}`; fail on any remaining `{{GENTLE_AI_`.
6. `RenderRouting(agent)` (`routing.go:100`) generates the `agent-routing` block from the capability manifest; `InjectRemoteAuthorization` nests its block.
7. Write by strategy (`internal/components/agentguidance/inject.go:245-460`): Claude Code and similar via `InjectMarkdownSection`; Kimi via Jinja modules; OpenCode and Kilo carry the orchestrator inside the agent settings prompt (`DeliversThroughOrchestratorPrompt`, `inject.go:310`; `injectOrchestratorPrompt`, `:416`); a target the agent does not load is refused (`ErrUnloadableGuidance`, `:42`); Antigravity is split to fit 24,000 bytes per file and 54,000 bytes always on (`internal/components/antigravityrules/render.go:22,29`). Claude Code's modular pilot (`--claude-orchestrator-modules`) and Codex's default layout split the orchestrator into a core plus on-demand modules (`orchestrator_module*.go`, `docs/rollback.md:105`).
8. Idempotency and provenance: bytes-equal writes are no-ops; the embedded digest is recorded in `state.json` (section 2.4).

The marker ids are: `persona`, `engram-protocol`, `codegraph-guidance`, `orchestrator`, `agent-routing` (with nested `remote-authorization`). The orchestrator marker was `sdd-orchestrator` in v3.7.0; upgrades convert it in place (`orchestrator.go:28,483`).

### 3.3 What reaches each agent, measured here (Verified (local))

| Agent | File | Total bytes | Blocks (bytes with markers) |
| --- | --- | --- | --- |
| Claude Code | `~/.claude/CLAUDE.md` | 93,497 (649 lines) | codegraph-guidance 4,349; persona 2,176; engram-protocol 2,635; orchestrator 49,171; agent-routing 31,370; managed sum **89,701** (about 22,400 tokens); the rest is user text |
| Claude Code | `~/.claude/output-styles/gentleman.md` | 7,128 | active through `outputStyle: Gentleman` |
| OpenCode | `~/.config/opencode/AGENTS.md` | 25,436 | persona 5,281; engram-protocol 12,014; codegraph-guidance 4,349 (the orchestrator lives in `opencode.json`, which was not read: size unknown) |
| VS Code Copilot | `<VS Code User>/prompts/gentle-ai.instructions.md` | 75,402 | engram-protocol 12,014; orchestrator 30,665; agent-routing 27,361 (no review contract: ODD only) |
| Pi | none written by the binary | 0 | section 6 |

Rendered orchestrator, Claude Code (49,171): 11,809 from `claude/orchestrator.md` plus shared sections plus 17,241 of review contract plus the rest. The VS Code orchestrator is 18,506 bytes smaller because it carries no review lifecycle.

### 3.4 Costs of the rule text

- About 22,400 tokens of managed Claude Code instructions per session, plus about 1,800 for the output style. In the 4.x work the block was also observed inside sub-agents, because the orchestrator block opens with "Bind this to the Claude Code orchestrator rule only. Do NOT apply it to delegated workers" but sits in the global `CLAUDE.md` (inferred to persist in 5.0.0; the file layout is unchanged).
- A large part of the orchestrator is the review execution contract (17,241 bytes) loaded in sessions that never review.
- 12 hand-maintained orchestrator variants (187,642 bytes), kept aligned by ratchet tests rather than by one source (section 2.9).
- Size limits are real constraints for the project itself: Antigravity splitting, Codex module layout, Claude modular pilot.

## 4. Skills

### 4.1 Format

Verified (repo): `internal/assets/skills_frontmatter_test.go:14-60`. A skill is a directory `skills/<name>/SKILL.md` (optional `references/`). Frontmatter must: be delimited by `---`; have `name` equal to the directory; have `description` as a quoted single-line scalar (no `>` or `|`), at most 160 characters, containing `Trigger:`; only keys `name, description, license, metadata, version, user-invocable, disable-model-invocation`. Example: `judgment-day` (`name`, `description: "Trigger: judgment day, dual review, ... Run explicit blind dual review with at most two scoped fix/re-judgment rounds."`, `license: Apache-2.0`, `metadata.author`, `metadata.version "1.7"`). Skills may carry `<!-- section:model-capable -->` / `model-small` sections; install keeps the one matching the selected capability (`internal/components/skills/inject.go:207-209`). The style guide ships inside `skill-creator` and `skill-improver` (3,372 bytes each, duplicated).

`_shared/` is not a skill (no `SKILL.md`): ordinary references read by path (`internal/assets/skills/_shared/README.md`): `odd-orchestrator-sections.md` 27,650; `review-ledger-contract.md` 17,241; `review-ledger-contract-pi.md` 11,369; `provider-defect-report.md` 9,372 (keeps skill frontmatter so gentle-pi ships the same text); `verify-method.md` 8,466; `persistence-contract.md` 3,329; `skill-resolver.md` 3,178; `engram-convention.md` 2,846; `research-lifecycle.md` 2,931; `README.md` 1,290. Install deploys all of them to every compatibility skill root and removes only an obsolete `_shared/SKILL.md`.

### 4.2 Inventory (embedded; bytes of `SKILL.md`)

branch-pr 4,778; chained-pr 3,178 (+3,258 reference); cognitive-doc-design 2,378; comment-writer 2,449; gentle-ai-bench 3,181; go-testing 2,200 (+2,045); hermes-ephemeral-delegation 4,573 (+1,352); issue-creation 14,567 (+8,758); judgment-day 3,715 (+3,027); rdd-defect-workflow 3,705; skill-creator 4,038 (+3,372); skill-improver 3,086 (+3,372); skill-registry 2,577; systemic-issue-triage 7,029; work-unit-commits 3,965. The repository root also has a separate `skills/` directory (11 contributor skills for working on gentle-ai itself: `gentle-ai-collab-perfect`, `issue-root-resolution`, `rdd-advisory-transport`, ...) that is not embedded.

### 4.3 What is installed

Verified (repo): `internal/components/skills/presets.go:8-64`, `internal/catalog/skills.go`.

- Default install (presets other than `minimal`/`custom`): `judgment-day` plus 7 foundation skills (`go-testing`, `skill-creator`, `skill-improver`, `skill-registry`, `chained-pr`, `cognitive-doc-design`, `work-unit-commits`). `minimal`: `judgment-day` only. `custom`: none.
- Contributor skills (`gentle-ai-bench`, `branch-pr`, `issue-creation`, `comment-writer`, `rdd-defect-workflow`, `systemic-issue-triage`): selectable in the TUI or `--skills`, in no default preset.
- `hermes-ephemeral-delegation` is embedded but in no catalog or preset; only the Hermes orchestrator names it (`assets/hermes/orchestrator.md:23`). Inferred: it is not installed by this binary.
- `sdd-*` ids remain in the catalog and model for compatibility but `IsSDDSkill` makes them never install (`inject.go:19-21`); the registry also excludes them silently (`internal/skillregistry/registry.go:17-35`).
- Target: `adapter.SkillsDir(home)` per agent (Claude Code `~/.claude/skills/`; Pi: empty, so none; gentle-pi ships its own). Local: all 15 skills and the 9 `_shared` files are present in `~/.claude/skills/` (the user selected them; `_shared/review-ledger-contract.md` here is 17,165 bytes vs 17,241 embedded, differing on lines 9 and 24; inferred: the agent-id placeholder is substituted, not investigated).

### 4.4 Registry and resolution

Verified (repo): `internal/skillregistry/registry.go`, `docs/skill-registry.md`, `_shared/skill-resolver.md`.

- `gentle-ai skill-registry refresh|list` scans project roots first (`skills/`, `.opencode/skills`, `.claude/skills`, ..., `.atl/skills`: 16 roots, `:90-115`) then 22 user roots (`:56-87`; the comment says to keep them in sync with gentle-pi's registry extension). Project wins over user; first candidate wins within a scope; one category level per root. Writes `.atl/skill-registry.md` and `.atl/.skill-registry.cache.json` (sha256 of the registry) only when the rendered bytes change (`:117-150`). Excludes `_shared`, `skill-registry` and `sdd-*` silently (a user skill with those names would be dropped).
- Resolution protocol: before every sub-agent launch that touches artifacts, the orchestrator reads the registry (Pi: its session view; others: the disk index; stale Engram copies must not be used), picks at most five matching skills, and passes **exact `SKILL.md` paths**, not summaries, under `## Skills to load before work`. The sub-agent must read them and report `skill_resolution`: `paths-injected`, `fallback-registry`, `fallback-path` or `none`; anything else makes the orchestrator re-read the registry before the next delegation.
- Refresh is wired to hooks (section 5) and to the OpenCode plugin.

## 5. Hooks

Verified (repo) and Verified (local) `~/.claude/settings.json`. "Cost" is what each hook does per firing; **latency was not measured**.

| Agent | Event (matcher) | Command | Timeout | Installed by | What it does / cost per firing |
| --- | --- | --- | --- | --- | --- |
| Claude Code | `SessionStart` (`startup\|resume\|clear\|compact`) | `gentle-ai review stop-hook --agent claude-code` | 30 s | `agenthooks/claude.go:53` | Reads the hook JSON (cap 1 MiB), records the session's baseline candidate in `~/.gentle-ai/review-stop-hook/v1/<session>.json`, prints nothing. One process start and one file write |
| Claude Code | `Stop` | same | 60 s | `claude.go:52` | If review mode is on and the repository holds a candidate the session did not start with, prints one JSON `decision/reason` reminding the agent to run the selectorless STATUS; once per candidate. Runs git and an in-process `assess` over the offered selectors; never starts a review; only `--agent claude-code` is accepted (`review_stop_hook.go:99,112`) |
| Claude Code | `Stop`, `SubagentStop` | `gentle-ai telemetry runtime claude --json` | 5 s, async | `claude.go:54-55` | Reads hook payload and a transcript tail (at most 512 KiB), sends aggregates (model, effort, tokens, durations) over HTTPS with a 3 s budget unless telemetry is off |
| Claude Code | `UserPromptSubmit` | `gentle-ai skill-registry refresh --quiet --no-gitignore --cwd <project>` (Windows: wrapped in `powershell -NoProfile -Command`; POSIX: `... || true`) | none set | `agenthooks/skill_registry.go:23-30,89` | One shell, one binary start per prompt; scans 38 directories, writes only if bytes change |
| Codex | `SubagentStop`, `Stop` (`hooks.json`) | `gentle-ai telemetry runtime codex --json` | 4 s, async | `agenthooks/codex_telemetry.go:15-60` | as the Claude telemetry hook |
| Codex | `SessionStart` (`startup\|resume\|clear\|compact`) | `gentle-ai skill-registry refresh --quiet --no-gitignore --cwd "$PWD" \|\| true` | 30 s, status message "Refreshing skill registry" | `skill_registry.go:85,140-146` | one refresh per session start |
| Antigravity | `SessionStart` in the Engram plugin's `hooks.json` | prints static Engram guidance | 10 s | `internal/components/engram/inject.go:243-251` | static text, once per session (earlier versions ran it before every model call) |
| OpenCode | plugin `opencode-review-transport` (v1: `experimental.chat.system.transform`, `session.created/deleted`, `tool.execute.before/after`; v2: `session.deleted`) | spawns `gentle-ai review opencode-transport` | n/a | `components/opencoderuntimeplugins/inventory.go:14-25` | carries review provider tasks; thin wire adapter, "Go owns binding, materialization, admission, and capture" (`plugins-v2/opencode-review-transport.ts:2`) |
| OpenCode, Kilo | plugin `skill-registry` | `execFile gentle-ai skill-registry refresh ...` | 30 s | same | refresh on session setup |
| OpenCode | plugin `telemetry-runtime` (v1 `message.updated`; v2 `session.step.*`) | `execFile gentle-ai telemetry runtime opencode --json` | 4 s kill; at most 256 pending, 32 in flight, 10 min TTL | same | as above, with the env vetoes |
| OpenCode, Kilo | plugin `model-variants` | writes a model-variant catalog | n/a | same | local file writes |
| Pi | none from the binary | | | | `gentle-pi` hooks run in-process inside Pi (not studied here) |
| Others (Cursor, Gemini, Windsurf, Kimi, Qwen, Kiro, VS Code, OpenClaw, Hermes, Trae, Copilot CLI, Conductor) | none found | | | | `grep` for hook writers in `internal` finds only the files above |

Plugin sizes (embedded): v1 set 31,178 bytes (`model-variants` 2,913; `opencode-review-transport` 17,834; `skill-registry` 7,303; `telemetry-runtime` 3,128); v2 set 22,856 bytes (2,963; 13,404; 1,443; 5,046). The v1/v2 directory is chosen by the detected OpenCode major; released plugin digests are listed so older managed copies are recognized (`opencoderuntimeplugins/released_digests.go`).

Per-turn cost on this machine (inferred from the table): at the end of every Claude Code turn two Go processes run (review stop hook, telemetry), plus one per sub-agent stop, and on every prompt one PowerShell plus one Go process. The review hook and the registry hook are required for reminders and delegation respectively; the telemetry hook is optional. Installed hooks keep other users' hooks: writers only add entries not already present (`claudeHookListContains`) and, on Windows, prune only the retired POSIX registry command (`skill_registry.go:39-70`).

## 6. What the binary does for Pi, and the contract with the Pi package

### 6.1 What it writes

Verified (repo), `docs/pi.md`, `internal/agents/pi/adapter.go`, `internal/agents/pi/config_dir.go`.

- `gentle-ai install --agent pi` runs `pi install` for `npm:gentle-pi`, `npm:gentle-engram`, `npm:pi-web-access`, `npm:pi-btw` (`adapter.go:66-71`); it does not install Pi. `--pi-exclude-package` can skip any except `gentle-engram`. Retired packages are pruned from settings (`@juicesharp/rpiv-todo`, `pi-subagents-j0k3r`, `@juicesharp/rpiv-ask-user-question`, `adapter.go:60-64`; also `pi-mcp-adapter`, `docs/pi.md:40`). A settings pin older than `gentle-pi` 2.5.0 keeps the retired subagents package, because 2.5.0 is where the first-party subagent tools ship (`adapter.go:51-55,806-815`). Engram duplicates in Pi settings are normalized (identical kept once; a bare string removed when a pinned declaration exists).
- **No system prompt.** `RetirePiSystemPromptBlocks` removes only complete legacy managed sections (`persona`, `engram-protocol`, `sdd-orchestrator`, `strict-tdd-mode`, `agent-routing`, `trigger-rules`, `codegraph-guidance`) from `APPEND_SYSTEM.md` and refuses symlinks and non-regular files (`internal/components/agentguidance/pi_cleanup.go:14-40`). `SkillsDir`, `OutputStyleDir`, `CommandsDir`, `SubAgentsDir` return `""` (`adapter.go:388,408,414,420`); `SystemPromptFile` exists only for that cleanup. (Corrects the 4.x text, which listed the system prompt file among the empty ones.)
- Config files in gentle-pi's folder (`~/.pi/gentle-ai/` or `$GENTLE_AI_PI_CONFIG_DIR`): `persona.json` (`internal/components/persona/inject.go:29-36`) and `background-subagents.json` (`internal/cli/pi_background.go:153-164`).
- Pi `settings.json` package entries; CodeGraph entry in Pi's `mcp.json` and managed overlays for Pi child agents; Pi MCP diagnostics (`pi:mcp` warning when `-builtin:mcp` disables MCP).
- Engram on Pi is native tools from `gentle-engram`, never an `engram` MCP entry (`docs/pi.md:40`).
- Snapshot of Pi's global settings before install, restore limited to the resolved agent dir (`PI_CODING_AGENT_DIR`).

### 6.2 Direction of dependency

Two-way. Gentle Shell pins a gentle-ai version and runs `gentle-ai install --agent pi --scope global` to provision its own home `~/.gentle-shell/agent` on first run and whenever the pin changes (`docs/pi.md:71`). In turn gentle-pi calls the binary for review (`gentle-ai review ...`), telemetry and skill-registry, and relays reviewers. `docs/pi.md:8`: gentle-pi owns "runtime prompts, persona, model assignments, delegation, and ODD behavior"; installing gentle-ai alone does not give behavior parity.

### 6.3 The contract: the provider bundle

Verified (repo): `internal/providercontractbundle/bundle.go`, `cmd` in `internal/providercontractbundlecmd/main.go`, `.goreleaser.yaml:7,44-78`.

- **What it is.** A data-only release archive `gentle-ai-review-provider-contract-<semver>.tar.gz`, built by `go run ./internal/providercontractbundlecmd generate` and checked by `verify`; schema `gentle-ai.review-provider-contract-bundle/v1` (`bundle.go:32`). Limits: archive 8 MiB, file 4 MiB, bundle 16 MiB, manifest 64 KiB (`:34-40`).
- **Version.** `contracts/review-provider-contract/CONTRACT_SEMVER` = **1.6.0** in both 4.6.0 and 5.0.0. The manifest field `contract_semver` must match; fields were introduced by version (`runtimes` 1.1.0, `orchestration` 1.2.0, `routing` 1.4.0, `bundle.go:50-70`).
- **Contents** (manifest-listed): `README.md`; `manifest.json` (schema, `contract_semver`, `transport_capability` = `gentle-ai.provider-transport/v1`, `runtimes` = the four closed runtime ids, file references with hashes); 3 role pairs of `schemas/<role>.schema.json` and `vectors/<role>.json` (roles in `reviewerprovider/contract.go`; fixed count 8 files + 1 orchestration + 1 routing = 10 max, `bundle.go:42-47`); `orchestration/pi.md` (the exact review execution contract Gentle AI would have spliced into the prompt: `ReviewExecutionContractFor(pi)`, i.e. `review-ledger-contract-pi.md`, 11,369 bytes source) and `routing/pi.md` (`RenderRouting(pi)`, 30,792 bytes fixture). `orchestrationRuntimeIdentities` and `routingRuntimeIdentities` are closed lists containing only `pi` (`:165,217`).
- **Why it exists.** Pi has no prompt written by the binary, so this bundle is "that runtime's sole channel" for the review contract and for the ODD routing text; gentle-pi mirrors and injects it (`docs/review-integration.md:207`, bundle comments `bundle.go:160-165,213-217`). The routing text contains Pi-specific ODD steps (`piODDSteps`, the visible `todo` list, `gentle_odd_phase`, Engram resume order) so that gentle-pi consumes it instead of hand-adapting the canon (`routing.go:67-95`; plan in `odd/tasks/pi-routing-canon-bundle.md`, which says gentle-pi "vendors [the bundle] under a SHA lock").
- **Facade names in the Pi contract**: the Pi contract text tells the agent to use the tools `gentle_review` (operations `assess`, `inspect`, `status`, `answer-consent`), `gentle_review_capture`, `gentle_review_capture_group`, never raw `gentle-ai review` commands except `review mode` (`bundle.go:242-258`, validated by `validPiFacadeLifecycle`). These tools are provided by gentle-pi (their implementation was not read).
- **Admission handshake.** Pi's relay launcher must declare `gentle-pi.review-relay/v1` in `GENTLE_PI_REVIEW_RELAY_CONTRACT`; without it the binary refuses Pi review at admission (`review_transport_capability.go:60-72`). Go still owns prompt materialization, admission, budgets, receipts and gates; the host launches a fresh print-mode `pi` in an empty scratch dir with discovery surfaces off and returns raw bytes through the exact capture operation.
- **Other coupled surfaces**: STATUS v9 and `capabilities/v2.6` JSON (`contracts/review-integration/v2/schemas/`), the CLI verbs, `gentle-ai skill-registry` and `telemetry runtime send`, the two config files, and the pinned gentle-ai version.
- **Observation (Verified (repo)).** Between 4.6.0 and 5.0.0 the bytes of `orchestration/pi.md` source (+321) and the routing fixture (-13) changed while `CONTRACT_SEMVER` stayed `1.6.0`. No rule that forces a bump was found (`grep -rn CONTRACT_SEMVER docs` only hits task notes; CI reads the file but compares nothing about content). Whether gentle-pi's SHA lock is the intended guard was not verified.

### 6.4 Not owned by the binary on Pi

Prompts, persona, models, delegation, ODD behavior, skills, hooks and the `gentle_review*` tools belong to `gentle-pi`. Pi-local files seen here (`~/.pi/gentle-ai/models.json`, `profiles.json`, `agent-status/`, `~/.pi/agent/gentle-ai/`) have no writer in the Go source studied; Go never reads `models.json`.

## 7. Other components, extension points and costs

### 7.1 Components and agents

Components (`internal/model/types.go:93-102`, `internal/catalog/components.go`): `engram`, `skills`, `context7`, `persona`, `permissions`, `gga`, `theme`, `claude-theme`, `opencode-gentle-logo`; `sdd` kept only as a retired id. Presets: `full-gentleman`, `ecosystem-only`, `minimal`, `custom`. CodeGraph is an opt-in community tool (`state.json` `community_tools`). Permissions: deny list for sensitive paths seeded only when the key is absent; opt in with `--include-permissions`. Context7 added when absent; GGA is a separate provider-switcher binary.

18 adapters: Claude Code, OpenCode, Kilo Code, VS Code Copilot, Codex, Cursor, Gemini CLI, Antigravity, Kimi, Qwen, Kiro, Windsurf, Trae, OpenClaw, Hermes, GitHub Copilot CLI, Conductor (catalog only), Pi. Review lifecycle only on Claude Code, Codex, OpenCode, Pi.

### 7.2 Extension points

| Point | How |
| --- | --- |
| Add an agent | Implement `Adapter` and register it; components need no change if strategies fit |
| Add a skill | Any `SKILL.md` directory in a scanned root is indexed by refresh |
| User text | Anything outside markers survives sync (local `CLAUDE.md`: user content outside the five blocks) |
| Opt-outs | `--persona custom`; `review mode disable`; telemetry disable; per-component install |
| Machine contracts | JSON schemas under `contracts/` |
| Not offered | no plugin API for third-party components; `sync` cannot select components beyond two opt-ins |

### 7.3 Costs and weaknesses (5.0.0 view)

- Rule text size and variants: section 3.4.
- Process starts on turn end and prompt (section 5).
- State growth: stop-hook records accumulate (2,840 files, 7 weeks) with no pruning code found.
- Rollback and restore are not concurrency-safe; backups can contain credentials.
- Telemetry is opt-out.
- Features exist for subsets of agents (stop hook: Claude only; review: four agents; permissions: Claude and OpenCode/Kilo; themes: Claude and OpenCode).
- Scale: 197,846 non-test lines of Go to write text files and run the review protocol (opinion on proportion).
- Docs on `main` still point to "v4.0.0 docs" as the latest release in their banner (`docs/pi.md:4`), even at the 5.0.0 tag.

## 8. Reusable ideas and what to avoid

Facts and trade-offs only; no design for qbit-ai.

### 8.1 Reusable (what exists and what it costs)

| Idea | Fact | Trade-off |
| --- | --- | --- |
| Marker-delimited managed blocks | Replace only between markers; repair orphans and duplicates; user text untouched (`section.go:280`) | One legacy-strip heuristic can touch user text before the first marker; blocks are only as small as the text you put in them |
| Hash ledger for owned files | Never overwrite bytes you did not write; report instead (`managedownership`) | A user edit freezes updates for that file until resolved by hand |
| Snapshot before write, atomic writes, equal-bytes no-op | `existed=false` makes undo of created files work; sync is idempotent | Snapshots may hold credential files; restore has no lock |
| Embedded asset digest recorded in state | Lets runtime refuse work when written assets and binary disagree (`review_asset_provenance.go`) | Every asset change invalidates installs until sync |
| One decision function plus consumers that only read it | 5.0.0's `reviewAssessDue` replaced three recomputations | Needs a wire contract (STATUS/assess) to hold |
| Tests that pin text (drift ratchet, hash fixtures, leak markers) | Keep 12 hand-written variants and rendered blocks from drifting (`orchestrator_drift_ratchet_test.go`, `routing-sha256.json`) | The pins protect consistency, not that agents follow the text |
| Render-time failure instead of shipping a broken prompt | Unresolved placeholder or review words in a non-review prompt abort the render | Needs the same section/marker discipline everywhere |
| Review as a typed state machine where the agent only relays tokens | Candidate frozen; budgets in bytes; one correction; exact acknowledge burns authority (`docs/review-integration.md`) | 59,000 lines of Go; instructions for relaying tokens verbatim are a large share of the prompt |
| User-owned kill switch where any off wins | Reads keep working while off; refusal provably wrote nothing | Needs the gate placed in every mutating verb |
| Skills as exact paths, registry as an index | Delegators pass `SKILL.md` paths; sub-agents report `skill_resolution` | Needs a refresh hook or plugin; name collisions are dropped silently |
| Skill lint | Name equals directory; single-line trigger description at most 160 characters | Descriptions are the only routing signal |
| Data-only provider bundle with a closed runtime list, hashes and a version | Lets a prompt-less host (Pi) receive contract text and schemas with verification (`bundle.go`) | Version and content can diverge (1.6.0 unchanged across a content change); needs a vendoring step on the consumer |
| Redundant delivery to allow slimming | Slim Engram block only when the MCP server instructions carry the rest | Correct only while the redundant channel exists |
| Evidence-only risk classification | Size does not select a tier; escalation can only raise it | Heuristic signals (paths, sinks) need upkeep |

### 8.2 What to avoid, or at least know about

- **Always-loaded monolith.** 89,701 managed bytes on Claude Code, repeated in sub-agents, including a review contract (17,241) many sessions never use.
- **Prose that depends on the harness.** The ODD text names Engram tool names, `gentle-ai review` verbs and `odd/tasks/` paths; the review text is only meaningful with the binary present.
- **Text rules without a mechanism.** Budgets such as "approximately 150k" and "at most 3 calls" are labelled advisory and are tested only for presence in the text.
- **Per-agent duplication.** 12 orchestrators (187,642 bytes), 6 prompt strategies, 5 MCP strategies, adapters for 18 agents, kept aligned by ratchets.
- **Per-turn process hooks.** Two Go processes at every Claude turn end, one shell plus one process per prompt; latency unmeasured.
- **Two packages with mutual version pinning for Pi** (binary pins nothing, Gentle Shell pins the binary, binary exposes a bundle the package vendors).
- **Unpruned state**, opt-out telemetry, heuristics that touch user text, legacy compatibility commands still shipped (`review-resume`, `review-bundle-*`, `review-validate`), maintainer-oriented skills shipped in the same catalog.
- **Rule text written in Go string literals** (`routing.go`): hard to review as prose, and any edit changes the pinned hashes.
- **Documentation drift.** Banners point to a previous release; the 4.x research itself contained two factual errors (corrected above) that came from reading `main` instead of a tag.

## 9. Not verified

- Hook latency and the cost of the review stop hook per turn; `skill-registry refresh` time. No hook was executed.
- Tokenizer counts (bytes/4 only); the size of the OpenCode orchestrator inside `opencode.json` (file not read, may hold credentials); installed prompt sizes for Codex, Gemini, Cursor, Antigravity and others.
- Whether stop-hook records, review-context files and per-repository authority are pruned by some path other than the ones searched; the contents of backup archives and review records.
- Whether any CI or test requires a `CONTRACT_SEMVER` bump when bundle content changes; whether gentle-pi's SHA lock covers it. The `gentle-pi` / Gentle Shell source and the `gentle_review*` tool implementations were not read (the sibling documents cover gentle-shell).
- The text of tests beyond the cited files (for example that the refusal ratchet test fails on new unannotated refusals; that `routing-sha256.json` matches the current render; tests were not run).
- `gentle-ai telemetry status` and `sync --dry-run` were not re-run (instructed to avoid sync); the 4.x dry-run counts are not repeated.
- Why local `_shared/review-ledger-contract.md` differs from the embedded file by 76 bytes (placeholder substitution is the likely cause).
- Stars, forks, contributors, commit and release counts at 5.0.0; `AI_POLICY.md`, `CONTRIBUTING.md`, `PRD*.md`, and most of `docs/usage.md`, `docs/telemetry.md`.
- Behavior of `docs/components.md` claims on permissions, Context7 migration and GGA (carried unchanged from the 4.x reading; the docs files are byte-identical in both tags).
