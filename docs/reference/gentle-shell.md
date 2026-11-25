# gentle-shell / gentle-pi 5.0.0 — prior-art reference

Researched 2026-11-24 against shallow clones of the public repository `Gentleman-Programming/gentle-shell` at tag **v5.0.0** (commit `be74d44`) and, for comparison, tag **v4.9.0** (commit `ce64a9a`). The 4.x version of this document is kept unchanged at `docs/reference/v4/gentle-shell.md`. Nothing was installed, built, or executed: no Pi session, no `gentle-shell` session, no test run. Every number below comes from reading files or from `wc`/`grep`/`diff` on the clones.

Conventions:

- **Citations** are `gentle-shell/<path>:<line>` against v5.0.0; `4.9.0:<path>:<line>` is the older tag. Pi API names (`before_agent_start`, `tool_call`, …) are described in `docs/reference/pi.md`.
- **Tags:** **[V]** verified in source or by a command on the clones; **[I]** inferred; **[U]** could not be confirmed.
- **Token estimates** are bytes ÷ 4 and are estimates, not tokenizer counts.
- No credentials, session data, or local-machine state were read. The 4.x document's observations about files on one machine (stale agent copies, duplicate installs) are not repeated here because no machine was inspected for this version.

## Changes since the 4.x document (4.9.0 → 5.0.0)

Method: `diff -rq` between the two clones, then `diff` of every changed file that matters here; sizes by `wc -c` / `wc -l`.

### Added

| What | Detail | Evidence |
| --- | --- | --- |
| Version bump | package `gentle-pi` 4.9.0 → **5.0.0** | `gentle-shell/package.json:3` [V] |
| Gentle AI pin | package-local Gentle AI **v4.6.0 → v5.0.0**; Go module path `/v4` → `/v5`; binary now at `<package>/.gentle-ai/v5.0.0/gentle-ai(.exe)`; Darwin/Linux use signed archives, Windows still builds from the exact tag with a local Go toolchain (upstream publishes no signed Windows archive) | `gentle-shell/scripts/gentle-ai-installer.mjs:41,47-53,115-121`; `gentle-shell/lib/gentle-ai-binary.ts:36-48` [V] |
| Pi pin | bundled-install Pi **1.5.2 → 1.6.0**; lockfile resolves Pi 1.6.0 (was 1.5.2); Vim-adapter audited list gains 1.6.0; **minimum Pi stays 1.2.0** | `gentle-shell/scripts/installer-preflight.mjs:34`; `gentle-shell/pnpm-lock.yaml:142`; `gentle-shell/lib/gentle-shell-launcher.ts:561` [V] |
| Shared sensitive-path list | The list moved out of `extensions/gentle-ai.ts` into `lib/sensitive-paths.ts` (+ generated `runtime/sensitive-paths.mjs`) and **gained `auth.json`** (10 patterns, was 9). The verifier-scratch helper `scripts/prepare-verifier.mjs` now reads the same list, so a sensitive tracked file is never staged into verifier scratch; naming one directly in `include` ends preparation with `setup-failed` | `gentle-shell/lib/sensitive-paths.ts:4-16`; `4.9.0:extensions/gentle-ai.ts:2193-2203`; `gentle-shell/scripts/prepare-verifier.mjs:8`; `gentle-shell/assets/agents/gentle-ai-verify.md` [V] |
| Escalation forwarded to native review | `escalate {item 1-6, reason}` is passed to native `assess` (`--escalate-item/--escalate-reason`), so an escalated candidate becomes `reviewDue`; with RDD on a verifier never replaces the native review | `gentle-shell/docs/delegated-verification.md:95`; `gentle-shell/docs/review-coordinator.md:54`; `gentle-shell/assets/orchestrator.md:43`; `gentle-shell/assets/orchestrator-verification.md:22` [V] |
| Codex turn continuation | one recovery continuation when a Codex-API turn stops with `endTurn === false` and no tool results | `gentle-shell/lib/codex-turn-continuation.ts:3-40`; hooked at `gentle-shell/extensions/gentle-ai.ts:13223` [V] |
| Child UI skip | `startup-banner`, `gentle-music`, `gentle-star-prompt`, `gentle-tps` register nothing in a child session (new `lib/child-session.ts`) | `gentle-shell/lib/child-session.ts:4-6`; `gentle-shell/docs/gentle-shell.md:373` [V] |
| Unknown frontmatter keys reported | an agent file key outside `name, description, model, thinking/effort/thinking_level, subagent_mode/mode, tools` is ignored and reported as a discovery notice | `gentle-shell/lib/agents-config.ts:193-199,250` [V] |
| Compaction-aware context gauge | `ctx` gauge and context warning use Pi's auto-compaction threshold (window − reserve, default reserve 16,384) instead of a fixed 90%; falls back to 90% when compaction is off or unknown | `gentle-shell/lib/compaction-threshold.ts:1-40`; `gentle-shell/lib/context-threshold.ts` [V] |
| Desktop RPC surface | new methods `list_agent_definitions`, `get_status`, `get_background_subagents`, `set_background_subagents`, `get_profile_binding`, `clear_profile_binding`, `get_auth_status`, `reload_credentials`; new event `profile_binding_changed`; 9 new `lib/desktop-*` modules; shared `lib/persona-config.ts`, `lib/banner-config.ts` | `gentle-shell/docs/desktop-rpc.md:65-66` (diff of that line) [V] |
| Tower `--json` | `gentle-shell tower --json` prints one JSON line (`gentle-shell.tower/v1`) | `gentle-shell/lib/gentle-shell-launcher.ts:186-218` [V] |
| Review contract text | mirrored `orchestration/pi.md` 11,048 → **11,369 B**; `routing/pi.md` 30,805 → **30,792 B**; mirror bundle version still `1.6.0` (re-signed with v5.0.0) | `wc -c` on `contracts/review-provider-contract-mirror/v1.6.0/bundle/{orchestration,routing}/pi.md` [V] |

### Removed

| What | Detail | Evidence |
| --- | --- | --- |
| **Blocking RDD pre-delivery gate** | `lib/review-delivery-preflight.ts` (85 lines), its call site, the delivery parser in `lib/destructive-command-guard.ts` (550 → 374 lines), the committed-range selector in `lib/review-continuation-registry.ts`, and `docs/review-delivery-preflight.md`. No `git push` / `gh pr create` / `gh pr merge` is denied by RDD any more. The task file records the rationale: the gate shipped in 4.8.0, 12 follow-up patch commits, 9 issues in 5 days | `gentle-shell/odd/tasks/rdd-delete-delivery-preflight.md:1-17`; `4.9.0:extensions/gentle-ai.ts:13414` [V] |
| Replacement: warning | a `bash` command containing `git push` / `gh pr create|merge`, with RDD effectively on and an unreviewed due candidate, shows one notice "RDD: this repository has an unreviewed candidate; review it before delivery." Never blocks | `gentle-shell/extensions/gentle-ai.ts:1050-1062,13392` [V] |
| Legacy review recovery | `lib/review-legacy-detector.ts` (81 lines) and `lib/native-review-authority-quarantine.ts` (2-line stub); the `quarantine-legacy` and `reconcile-authority` maintenance commands are no longer invoked from Pi, only `review abandon` | `4.9.0:lib/review-legacy-detector.ts`; `gentle-shell/docs/native-authority-architecture.md:95` diff [V] |
| Retry without the non-blocking-findings flag | minimum supported provider is now Gentle AI v4.6.0, which always understands the flag | `gentle-shell/docs/review-coordinator.md:29` diff [V] |

### Renamed

None found. No file in `extensions/`, `skills/`, `assets/agents/`, or `themes/` changed its name between the tags (`diff -rq` lists only added and removed files, above) [V].

### Resized (measured with `wc -c` / `wc -l`)

| Item | 4.9.0 | 5.0.0 | Δ |
| --- | ---: | ---: | ---: |
| `assets/orchestrator.md` (always-on core, raw) | 9,160 B | 9,159 B | −1 |
| Lazy `assets/orchestrator-*.md` (11 files, sum) | 74,888 B | 74,948 B | +60 |
| `orchestrator-delegation.md` | 6,559 | 6,643 | +84 |
| `orchestrator-tracking.md` | 10,302 | 10,297 | −5 |
| `orchestrator-verification.md` | 8,899 | 8,880 | −19 |
| `assets/agents/*.md` (10 files, sum) | 58,017 B | 58,754 B | +737 |
| `gentle-ai-verify.md` | 15,090 | 15,623 | +533 |
| `jd-fix-agent.md` | 2,578 | 2,782 | +204 |
| `skills/judgment-day/SKILL.md` | 5,813 | 6,454 | +641 |
| `skills/{provider-defect-report,skill-creator,skill-improver,skill-registry}/SKILL.md` | — | — | +6, +14, +14, +12 |
| `extensions/gentle-ai.ts` | 13,957 lines | 14,023 | +66 |
| `extensions/gentle-agents.ts` | 3,691 | 3,728 | +37 |
| `extensions/gentle-shell.ts` | 3,857 | 3,865 | +8 |
| `lib/*.ts` files | 293 | 305 | +12 (15 added, 3 removed) |
| Source lines (`lib extensions bin scripts runtime`, `.ts/.mjs/.js`) | 146,554 | 147,432 | +878 |
| Test files / lines | 709 / 242,813 | 726 / 244,762 | +17 / +1,949 |
| `tests/*.test.ts` files | 600 | 617 | +17 |
| `docs/*.md` | 39 | 38 | −1 |
| `odd/tasks/` entries | 230 | 236 | +6 |

Unchanged between the tags (byte-identical per `diff -rq`): `lib/agent-assets.ts`, `lib/agents-runner.ts`, `lib/child-context-files.ts`, `lib/bounded-writer-admission.ts`, `lib/verifier-admission.ts`, `lib/context-backstop.ts`, `lib/exploration-budget.ts`, the model-fallback modules, all themes, `prompts/skill-creation.md`, and the per-mode prompt budgets in `tests/orchestrator-prompt-diet-contract.test.ts`. The 4.x sections on subagents, managed assets, and the prompt split therefore still describe the code; only line numbers moved.

### Facts the 4.x document got wrong or omitted

- It gave the prompt-budget ceilings from `docs/prompt-budget.md` (16,600 B and "core 9,114 B"). The tests enforce **9,347 B** for the rendered core and **16,859 B** for core + three tool declarations (section 4.5). The doc is stale in both tags [V].
- It said a conflicting gentle-pi declaration triggers take-over. Source: take-over happens when a *path* declaration resolves to a different directory, or when `--package-root` is given; any *npm* declaration is accepted as-is (section 7.3) [V].
- It did not describe model fallback, cooldowns, or the settled-run fallback of the main session. These exist in both tags (section 5.6) [V].

## Summary

1. **What:** `gentle-pi` is an MIT-licensed **Pi package** (35 extension entries, 16 skill folders, 3 themes, 1 prompt template) plus a launcher, `gentle-shell`, that starts the unmodified Pi CLI with that package loaded. Not a fork of Pi.
2. **Repository:** `github.com/Gentleman-Programming/gentle-shell`, TypeScript, about 147k lines of source and 245k lines of tests (726 test-tree files), releases roughly weekly.
3. **Pi relationship:** Pi is an optional peer dependency (`>=1.2.0`); the lockfile and the bundled installer pin Pi 1.6.0.
4. **Layering:** almost everything runs through Pi's extension API: 162 `pi.on(...)` registrations over 32 distinct events in `extensions/`, plus 11 more in `lib/`. The harness's real rules are code in `tool_call` / `before_agent_start` / `agent_before_settle`, not prompt text.
5. **System prompt:** appended, never replaced, from `before_agent_start`: a persona + harness block from `extensions/gentle-ai.ts`, the ODD steps extracted at runtime from a hash-locked provider bundle, a 9,159 B core (`assets/orchestrator.md`), and 11 lazy files (74,948 B) the model reads by absolute path. Byte budgets are enforced by tests.
6. **Subagents:** Markdown agents run as child `pi --mode rpc` processes. Launch admission (edit surfaces, `Spec:` line, `Risk: item N`, overlapping-surface claims) is enforced in code. A failed model can switch automatically along a per-profile fallback chain; a finished task with a recorded session file can be continued by hand (section 5.6).
7. **gentle-ai and Engram:** a package-local Go binary (`gentle-ai` v5.0.0) owns review (RDD) state; Engram memory is a separate Pi package (`gentle-engram`). RDD no longer blocks delivery; it warns.
8. **Main costs:** very large surface, dependence on unexported Pi internals, an install-time native binary (a local Go build on Windows), a large always-on prompt, and a 617-file / ~10k-test suite where most files spawn processes.

## 1. Identity, license, size, maturity

| Item | Value | Evidence |
| --- | --- | --- |
| npm package | `gentle-pi` **5.0.0**, binary `gentle-shell` → `bin/gentle-shell.mjs` | `gentle-shell/package.json:2-9` [V] |
| Repository | `github.com/Gentleman-Programming/gentle-shell` | `gentle-shell/package.json:23-26` [V] |
| License | MIT | `gentle-shell/package.json:5` [V]; the `LICENSE` copyright line and trademark policy were not re-read for this version (4.x reading: Pi's author named; names and logos reserved) [U for 5.0.0] |
| Runtime | Node `^22.19.0 \|\| >=23.6.0`, TypeScript run through Node type stripping (no build step for extensions); `packageManager` pnpm 11.1.1 | `gentle-shell/package.json:110-113` [V] |
| Size | 1,864 tracked files in the clone; source 147,432 lines in `lib extensions bin scripts runtime`; tests 726 files, 244,762 lines; `docs/` 38 files; 236 `odd/tasks/` entries | `find`, `cat | wc -l` [V] |
| Largest files | `extensions/gentle-ai.ts` 14,023 lines; `extensions/gentle-shell.ts` 3,865; `extensions/gentle-agents.ts` 3,728; `lib/agents-runner.ts` 1,549 | `wc -l` [V] |
| Dependency | one runtime dependency: `@heyhuynhgiabuu/pi-pretty` 0.6.27 | `gentle-shell/package.json:83-85` [V] |
| Shipped surfaces beyond the harness | voice input, music, sounds, a design canvas, a web "Tower", a Herdr-based desktop app (`herdr/`, 1.2 MB on disk), an RPC host for the desktop app | `package.json` `files`; `du -sk` [V] |

### Relationship to Pi

- **Package, plus wrapper launcher.** `package.json` carries a `pi` manifest (`extensions`, `themes`, `prompts`, `skills` directories) [V: `gentle-shell/package.json:68-81`]. Plain `pi` with `npm:gentle-pi` in `settings.json` `packages` loads the same code without the launcher.
- **Pi version:** `peerDependencies` `@earendil-works/pi-coding-agent >=1.2.0`, optional; `MIN_PI_VERSION = "1.2.0"` (`gentle-shell/lib/gentle-shell-launcher.ts:561`); the lockfile and the bundled installer pin 1.6.0 [V].
- **Which Pi runs:** `resolvePiRuntime` (`gentle-shell/lib/gentle-shell-launcher.ts:537-548`): `GENTLE_SHELL_PI` if set, else the Pi adjacent to the package (bundled CLI), else `pi` on `PATH` [V].

## 2. How it layers on Pi

| Pi mechanism | Use | Evidence |
| --- | --- | --- |
| Extensions | 34 top-level `.ts` entries + `extensions/history/` in `extensions/` (section 3) | `ls extensions` [V] |
| System prompt | No `SYSTEM.md`. Text is appended through `event.systemPromptOptions.appendSystemPrompt` in `before_agent_start`, because one provider bridge (`pi-claude-bridge`) drops a handler-returned replacement prompt | `gentle-shell/lib/append-system-prompt.ts:1-22`; `gentle-shell/extensions/gentle-ai.ts:13151` [V] |
| Context files (`AGENTS.md`) | Not written by gentle-pi. It filters what Pi loaded, in memory (section 4.4) | `gentle-shell/lib/child-context-files.ts:13-19,170-181` [V] |
| `APPEND_SYSTEM.md` | Not used; a comment records the review contract left Pi's generated composition on 2026-08-01 | `gentle-shell/extensions/gentle-ai.ts:1633-1641` [V] |
| Skills | 16 skill folders shipped (section 6); a `skill-registry` extension adds an "Effective session skills" block and a project index | `gentle-shell/extensions/skill-registry.ts:991-1009` [V] |
| Prompt templates | one: `prompts/skill-creation.md` (703 B) | [V] |
| Themes | `Gentle`, `Gentleman-Cute`, `Gentleman-Sexy` | `gentle-shell/themes/` [V] |
| Providers | one extension registers an extra provider (`nan-provider`) | `gentle-shell/extensions/nan-provider.ts:1-6` [V] |
| Built-in tools | `quiet-tools` re-registers Pi's built-in tools with quieter renderers; `codemode-renderer` overrides a codemode renderer | `gentle-shell/extensions/quiet-tools.ts:860-870`; `gentle-shell/lib/codemode-renderer.ts:207` [V] |
| Subagents | own implementation (`extensions/gentle-agents.ts`, `lib/agents-*.ts`), not Pi's | section 5 [V] |
| MCP | Pi's own MCP; `gentle-shell mcp …` is forwarded to Pi | launcher help text `gentle-shell/lib/gentle-shell-launcher.ts:1372-1472` [V] |

## 3. Harness: extensions, events, tools, enforced rules

### 3.1 Extension inventory

Pi loads every file in `extensions/` and the `history/` directory. "Children" = delegated subagent processes (`GENTLE_PI_AGENTS_CHILD=1`); many entries return immediately in a child. Hook lists are the `pi.on("…")` calls found in that file by `grep`; handler bodies of the two big files were read selectively, the small ones from their headers [V for hook lists; descriptions marked [I] where I did not read the body].

| Extension | Lines | Events hooked | What it does there | Registers |
| --- | ---: | --- | --- | --- |
| `gentle-ai.ts` | 14,023 | `session_start`, `before_agent_start`, `tool_call`, `tool_result`, `agent_end`, `agent_before_settle`, `agent_settled`, `input`, `context_with_system`, `session_before_fork`, `session_before_tree`, `session_tree`, `session_shutdown`, `tool_execution_start/end` | the harness: prompt injection, every permission/admission guard, review relay, profiles (section 3.2-3.4) | `gentle_odd_phase`, `gentle_review`, `gentle_review_scope`, `gentle_review_capture`, `gentle_review_capture_group`, `gentle_review_run`; 13 commands (`/gentle:profiles`, `:persona`, `:rdd`, `:review-mode`, `:telemetry`, `:background-subagents`, `:status`, `:status-timing`, `:doctor`, `:dev-binary`, `:review-session-permission`, `:install-delegation`, `:install-review`) |
| `gentle-agents.ts` | 3,728 | `before_agent_start`, `agent_start/end`, `agent_settled`, `message_start`, `turn_end`, `input`, `tool_call`, `session_start/shutdown/tree`, `session_before_switch/fork/tree`, `session_compact`, `session_compact_failed`, `model_select`, `resources_discover` | subagent runner, completion delivery, background-job notices, orchestrator model fallback; in a child only IPC messaging and a missing-tools check | `subagent_run/continue/status/result/list_agents/list_tasks/reply/cancel/send_message`, `subagent_parent_message` (child side), `orchestrator_session_id/list/consult/send_message`; `/gentle:agents`, `/gentle:jobs` |
| `gentle-shell.ts` | 3,865 | `session_start`, `message_end`, `after_provider_response`, `session_tree`, `input`, `session_shutdown`, `agent_start/end`, `agent_settled`, `tool_execution_start` | terminal UI: shell bar, panels, usage, customization | `session_worktree_register`; `/gentle:customize`, `:vim`, `:animations`, `:panel`, `:usage`, `:images`, `:changes`, `:commands`, `:double-esc-cancel` |
| `child-safety.ts` | 28 | `tool_call` | in a child only: blocks execution-surface escalation and recognized destructive shell commands | — |
| `child-context.ts` | 49 | `session_start`, `before_agent_start` | in a child only: filters orchestrator-only managed blocks, drops the skills catalog for the three generic agents, supplies `codegraph` when requested | — |
| `skill-registry.ts` | 1,033 | `session_start`, `before_agent_start`, `session_shutdown` | maintains `.atl/skill-registry.md`; appends an "Effective session skills" block | `/skill-registry:refresh` |
| `gentle-todo.ts` | 461 | `session_start`, `before_agent_start`, `turn_end`, `context_with_system`, `tool_execution_end`, `agent_end`, `session_shutdown` | todo list state and reminders; publishes progress | `todo` |
| `codegraph-tools.ts` | 437 | — | registers one read-only CodeGraph tool | `codegraph` |
| `ask-user-choice.ts`, `ask-user-question.ts` | 359, 384 | `before_agent_start` (choice) | blocking questions to the human; `docs/yolo-mode.md` says `ask_user` tools are never automatically answered in Super Yolo | `ask_user_choice`, `ask_user_question` |
| `gentle-guide.ts`, `gentle-design.ts` | 177, 224 | `before_agent_start`, `session_shutdown` | on-demand guide and design-canvas tools; parent only | `gentle_guide`; `gentle_design`, `gentle_design_comments`; `/gentle:guide`, `/gentle:design` |
| `session-scratch.ts` | 384 | `session_start`, `session_shutdown`, `tool_call`, `tool_result` | per-session scratch directory and capture of bash-created clones; observes, never blocks | `/gentle:scratch` |
| `quiet-tools.ts` | 916 | `session_start`, `tool_execution_start/end` | quieter tool cards and elapsed timing | built-in tool re-registrations |
| `gentle-fast.ts` | 61 | `session_start`, `session_tree`, `model_select`, `before_provider_request` | applies an OpenAI service tier chosen by profile | — |
| `runtime-metrics.ts` | 121 | `session_start/shutdown`, `turn_start/end`, `agent_end`, `session_before_compact`, `session_before_tree`, `before_provider_request`, `message_end` | optional usage metrics, gated by `runtimeMetricsEnvAllows` | — |
| `history/` | 1,424 (index) | `before_agent_start`, `session_shutdown`, `tool_call` | opt-in prompt-history capture (JSONL), selector overlay | `/history` |
| `gentle-notifications.ts`, `gentle-music.ts`, `gentle-star-prompt.ts`, `gentle-tps.ts`, `gentle-voice.ts` | 112, 366, 337, 50, 11 | various | sounds, music, a star prompt, tokens/s, dictation; skipped in children (5.0.0) | `/gentle:music`, `/gentle:voice` |
| `startup-banner.ts`, `gentle-program-identity.ts`, `resume-hint.ts`, `gentle-stats.ts`, `pi-pretty.ts` | 1,169, 61, 60, 130, 126 | `session_start/shutdown` mostly | banner, terminal identity, resume hint, stats panel, tool-output rendering | `/gentle:stats` |
| `gentle-tower.ts` | 305 | `session_start`, `turn_end`, `session_shutdown` | writes one read-only JSON snapshot per top-level session for the web Tower | `/gentle:tower` |
| `gentle-desktop-feed.ts`, `gentle-desktop-rpc.ts`, `gentle-herdr-*.ts` (4), `gentle-agent-status.ts` | 778, 325, 100-275, 99 | many | desktop-app and Herdr integration | `/gentle:desktop` (`lib/desktop-rpc.ts:2`) |
| `nan-provider.ts` | 6 | — | registers a model provider | provider |

`lib/yolo-session-policy.ts` registers `/gentle:mode` and `/gentle:yolo` (`gentle-shell/lib/yolo-session-policy.ts:359,377`); `lib/voice-command.ts:562` registers the voice command; `lib/background-jobs-tools.ts:99-179` registers `bash_background`, `monitor`, `job_stop`, `job_list`; `lib/codex-turn-continuation.ts` adds three more event hooks to the `agent_before_settle` path [V].

Event counts (162 registrations in `extensions/`): `session_shutdown` 26, `session_start` 24, `before_agent_start` 10, `agent_start` 10, `session_tree` 9, `agent_settled` 9, `tool_execution_end` 7, `agent_end` 7, `turn_end` 6, `tool_call` 6, and 22 other events with 1-4 registrations. These counts are identical in 4.9.0 [V by `grep -rhoE 'pi\.on\("…'`].

Extensions in children: a child process loads the same package (through the launcher's injection signal) or a curated list `./child-context.ts`, `./child-safety.ts`, `./nan-provider.ts` when no signal exists (`gentle-shell/extensions/gentle-agents.ts:227`). Most primary-only code is gated on `GENTLE_PI_AGENTS_CHILD !== "1"` inside the handler [V].

### 3.2 The `tool_call` pipeline in the primary session

`gentle-shell/extensions/gentle-ai.ts:13296-13398` runs, in this order, for every tool call. The first handler result that blocks wins:

1. **Nested review call** — `gentle_review*` called from codemode (carries `parentToolCallId`) is blocked: it stalled the session (`:13297-13299`).
2. Bookkeeping: exploration budget counts the call; a verifier-launch attempt is counted before any admission can reject it (`:13302-13305`).
3. **Permission mode read** — one early `yolo.mode()` settles normal / auto / yolo / super-yolo (`:13307-13309`).
4. **Sensitive-path guard** (all modes, children included) — `evaluateSensitivePathTool` (`:2588`), list in `lib/sensitive-paths.ts:4-16`: `.ssh`, `.credentials`, `library/keychains`, `.aws/credentials`, `.config/gh/hosts.y(a)ml`, `secrets/`, `.env*`, `.envrc`/`.netrc`, `auth.json`, `*.pem|key|p12|pfx`. Path tools guarded: `read write edit grep find ls` (`:2289`). Shell tools are guarded from their command words (`findSensitiveCommandPath`, `:2584`). The comment at `:2283-2288` says a decoded or variable-built read is a separate, unsolved problem [V].
5. **Execution-surface guard** — a tool input with `openProjectPaneIfMissing` not literally `false` is blocked in every mode (`gentle-shell/lib/execution-surface-guard.ts:11-20`) [V].
6. **Delivered-test lint** — `write`/`edit` of a test file whose new text reads git history at a literal commit id, or sets `TMPDIR` inside the working directory, is blocked. Content written through `bash` is not seen (`gentle-shell/lib/delivered-test-lint.ts:8-12,69`) [V].
7. **`subagent_run` admission** (`:13322-13356`): Judgment-Day fix dispatch shape; **bounded-writer edit surfaces**; for the primary only, **undocumented writer** and **unrisked verifier** (section 3.3) [V].
8. **Auto/YOLO mode-config guard** `auto.guard` (a model must not rewrite permission config) and the **Auto classifier** `auto.check`; a classifier exception blocks (`:13357-13363`) [V].
9. **Shell commands** (`bash`, `bash_background`, `monitor`: `SHELL_COMMAND_TOOLS`, `lib/background-jobs.ts:27`): child destructive-command block; then the epoch check that blocks if the permission mode changed during admission (`:13370-13380`); then `evaluateBashPolicies` → `confirmCommand` (section 3.3); then the non-blocking delivery warning; then the conflict-marker check (`:13381-13398`) [V].

### 3.3 Rules enforced in code

| Rule | What the code does | Location |
| --- | --- | --- |
| Writer needs edit surfaces | `gentle-ai-worker`, `worker`, `jd-fix-agent` launches are blocked unless the task or context has a `## Allowed edit surfaces` section of narrow repository-relative paths/globs, one per line (never `.`, root, or absolute); rejection text tells the model to derive them, not to ask the human | `gentle-shell/lib/bounded-writer-admission.ts:10-16,163-219` [V] |
| Writer needs a feature document | primary-session generic writer launch admitted only if (a) a line `Spec: odd/tasks/<feature>.md … T<n>` names an existing regular file under `<root>/odd/tasks` (symlinks resolved), or (b) measured parent context reached the backstop, or (c) 2+ writers with disjoint surfaces are launched alone in one message; full-delegation mode skips the check | `gentle-shell/lib/bounded-writer-admission.ts:221-300` [V] |
| Verifier needs a risk | `gentle-ai-verify` launch admitted only with a line starting a sentence `Risk: item N` (N 1-6), a feature-document `Spec:` line, or the backstop | `gentle-shell/lib/verifier-admission.ts:15-41` [V] |
| Continuations keep the surfaces | a writer follow-up without its own `## Allowed edit surfaces` inherits the original launch's; Judgment-Day fix batches do not | `gentle-shell/lib/bounded-writer-admission.ts:303-313` [V] |
| Overlapping writers rejected | a writer claims its surfaces in its worktree root while queued or running; an overlapping claim is rejected at `run()` | `gentle-shell/lib/agents-runner.ts:161-165,609-612` [V] |
| Context backstop | `min(150,000 tokens, 15% of the window)`, env-overridable (`GENTLE_PI_CONTEXT_BACKSTOP_TOKENS`, `_FRACTION`, `_MEASURE_MS`); unknown usage never counts as reached. At or past it: one notice appended to a tool result (sampled every 5 s) and the writer/verifier admissions above open | `gentle-shell/lib/context-backstop.ts:10-48`; `gentle-shell/extensions/gentle-ai.ts:13270-13294` [V] |
| Exploration budget | in one request, more than 3 tracked discovery lookups or more than 40,000 UTF-8 text bytes injects a steering message ("needs one configured explorer"); advisory, never blocks | `gentle-shell/lib/exploration-budget.ts:5-15,54-56`; `gentle-shell/extensions/gentle-ai.ts:13279-13283` [V] |
| Verifier settle reminder | a primary run whose final message declares `Risk: item N` but never attempted a verifier launch gets one visible reminder and one continuation per user prompt | `gentle-shell/extensions/gentle-ai.ts:13210-13238` [V] |
| Guarded shell commands | `gitPush`, `gitRebase`, `gitBranchDeleteForce`, `npmPublish`, `piRemove` are `confirm` by default; configured in `runtime-guardrails.json` (global, then project `.pi/gentle-ai/`, project overrides); an unparsable file means the safe config; with `autonomousMode` the defaults become push allow, rebase confirm, force branch delete confirm, `npm publish` **block**, `pi remove` confirm | `gentle-shell/extensions/gentle-ai.ts:1920-1958,2198-2250` [V] |
| Hard denies (config cannot lift) | recursive remove of `/`, `/*`, `.`, `..`, `~`, `$HOME`; `git reset --hard`; `git clean` with force; `git push` with force; plus regexes for the same removal targets, `git clean -fd`, force push, `chmod -R 777`, `chown -R`. Hard denies win over any configured `allow` and apply in Super Yolo | `gentle-shell/lib/destructive-command-guard.ts:325-330,354-363`; `gentle-shell/extensions/gentle-ai.ts:1881-1889,2079-2104` [V] |
| Data-loss confirmation | recognized destructive commands always confirm: SQL destroys through `psql`/`mysql`/`mariadb`/`sqlite3`, any recursive remove, `find -delete`, and Git `branch -D`, `reset`, `clean`, `restore`, `rebase`, forced `checkout`, `stash drop/clear` (not waivable by Auto); YOLO can waive only `gitPush`/`gitRebase` configuration; Super Yolo skips every confirmation but keeps the hard denies and the sensitive-path guard | `gentle-shell/extensions/gentle-ai.ts:2093-2096,2723,2805-2816,2901-2930`; `gentle-shell/docs/permission-modes.md:56` [V] |
| Child destructive block | in a child, any recognized destructive command is blocked ("children cannot authorize data loss") | `gentle-shell/extensions/child-safety.ts:7-13`; `gentle-shell/extensions/gentle-ai.ts:13366-13369` [V] |
| Conflict markers | a `git commit` (or sequencer `--continue`) that would add a full conflict-marker set is blocked; fails open on any error or after 5 s | `gentle-shell/lib/delivery-conflict-markers.ts:12-16,337-345` [V] |
| Unreviewed-delivery warning | notice only (section "Changes") | `gentle-shell/extensions/gentle-ai.ts:1050-1062` [V] |
| No sleeping while work runs | standalone `sleep` in `bash` is blocked while a subagent task or background job is active | `gentle-shell/extensions/gentle-agents.ts:1523-1536` [V] |
| Retired SDD children | a child launched with legacy SDD env vars blocks every tool | `gentle-shell/extensions/gentle-agents.ts:758-763` [V] |
| Foreign repository launch | `repository_root` outside the parent's clone needs interactive session-scoped consent, a TUI, and a canonical independent Git root | `gentle-shell/extensions/gentle-agents.ts:2688-2711` [V] |
| Stall watchdog / report cap / concurrency | silent child → `timed_out` after 4 min (30 min while a tool call is in flight); delivered reports capped at 16,384 B; at most 5 concurrent tasks | `gentle-shell/lib/agents-config.ts:117-119,306-309`; `gentle-shell/lib/agents-runner.ts:917-931`; `gentle-shell/lib/agents-report-cap.ts:9` [V] |
| Review nudge | after a primary run that wrote files, with RDD on and native `assess.review_due` not false, a follow-up message asks to start review | `gentle-shell/extensions/gentle-ai.ts:13164-13208` [V] |
| Nothing is a sandbox | the destructive guard is "recognizable executable forms only … not a shell/SQL interpreter or a sandbox" | `gentle-shell/lib/destructive-command-guard.ts:1-2` [V] |

### 3.4 Other hooks worth knowing

- `session_start` (`gentle-shell/extensions/gentle-ai.ts:12876-12941`): freezes the session's profile, resets Auto/YOLO state, then **only in a parent session** runs `startParentSession`: `installPackageAssets(cwd, true, ["delegation","review"])`, saved model-config sweep, native review STATUS negotiation (best effort, in the background), home-directory-repository warning [V].
- `context_with_system` (`:12268`): keeps a "reply-language anchor" so replies after English subagent output follow the human's language; placed in the message list, not the system prompt [V].
- `input` (`:12287`): records the human's last text for that anchor; resets the verifier-settle reminder [V].
- `tool_result` (`:13270`): context-backstop and exploration notices; after a `bash` commit, appends the authored changed-line count for delivery slicing (`commitSliceToolResult`) [V].
- Telemetry: for a primary session, one detached `gentle-ai telemetry trigger --json` per process, failures swallowed (`:13043-13062`). Default state of enrollment was not confirmed [U].

## 4. System prompt

### 4.1 Assembly

`before_agent_start` (`gentle-shell/extensions/gentle-ai.ts:13032-13162`) is the only injection point. For a **primary** session (not a child, not a named agent):

1. Resolve the RDD status line from the native binary, with a bounded deadline, keeping the last known line or rendering "unknown" (`:13072-13108`).
2. `buildGentlePrompt(persona, cwd, activeTools, rddStatusLine, hostMode, delegationMode)` (`:1803`) concatenates: identity + persona (`gentleman` or `neutral`, read from `persona.json`) → "Authorized work continuity" → **the seven ODD steps** → harness principles (test-first principle, exhaustion route, review-mode rule) → `getOrchestratorPrompt()` (the rendered `assets/orchestrator.md`) → a headless-delivery note when no human can answer [V].
3. If a native review binary exists and RDD is not `off`: the review contract fragment is appended (`readMirroredReviewContractFragment`, `:1671`): the mirrored provider bundle's `orchestration/pi.md` (11,369 B), after SHA-256 verification against `provider-contract.lock.json`; a missing or tampered file means no fragment and one warning [V].
4. `filterChildSessionContextFiles` removes orchestrator-only managed blocks from the loaded context files (section 4.4) [V].
5. `appendSystemPromptOnce(options, text)` appends the harness then the review fragment; calling it twice with the same text is a no-op (`gentle-shell/lib/append-system-prompt.ts:13-22`) [V].
6. Mode lines for YOLO / Auto are updated in the same options object (`:13153-13155`) [V].

A child or named agent gets none of this: its prompt is Pi's default plus `--append-system-prompt <agent body>` (section 5.3). **The ODD steps are not in `assets/orchestrator.md`:** `extractOddProtocolLines` reads them from the hash-locked bundle's `routing/pi.md` (heading "ODD protocol (MANDATORY…)", seven numbered steps plus "Phase reporting" and "Resume" lines) and throws if the shape differs, so a changed bundle fails closed (`:1679-1721`) [V]. The step text itself includes the `Spec: odd/tasks/<feature>.md, T2, S3-S4` handoff form the writer admission checks (bundle `routing/pi.md:5-16`) [V].

### 4.2 Core versus lazy

The core is always loaded; the model reads the lazy files with `read`, by absolute path under `{{GENTLE_PI_ASSETS_ROOT}}`. A pointer table lives in the core (`gentle-shell/assets/orchestrator.md:43-73`).

| File | Bytes | Tokens (÷4) | Loaded |
| --- | ---: | ---: | --- |
| `assets/orchestrator.md` (core) | 9,159 | ~2,290 | always, primary only |
| `orchestrator-delegation-reference.md` | 13,969 | ~3,490 | lazy: action table, routing ladder, canonical workflows, background block |
| `orchestrator-tracking.md` | 10,297 | ~2,570 | lazy: large-task tracking, commits, slices |
| `orchestrator-verification.md` | 8,880 | ~2,220 | lazy: verification rule, runtime admission, gates |
| `orchestrator-memory.md` | 8,013 | ~2,000 | lazy: ODD continuity, Engram mirror |
| `orchestrator-full-delegation-card.md` | 7,458 | ~1,860 | lazy, only in full-delegation mode (replaces the reference) |
| `orchestrator-delegation.md` | 6,643 | ~1,660 | lazy: handoff shapes, language boundary exceptions |
| `orchestrator-prompts.md` | 5,659 | ~1,410 | lazy: blocking-prompt relays, provider defects |
| `orchestrator-writer.md` | 5,423 | ~1,360 | lazy: writer rule |
| `orchestrator-skills.md` | 4,361 | ~1,090 | lazy: skill registry protocol, discovery |
| `orchestrator-full-delegation.md` | 3,497 | ~870 | **spliced into the core** in full-delegation mode, not read lazily |
| `orchestrator-quota-recovery.md` | 748 | ~190 | lazy, pointed to from the harness block (`gentle-ai.ts:1844`) |
| **Lazy sum (11 files)** | **74,948** | **~18,740** | |

Sizes by `wc -c` [V]. The core has these sections: Core Role, Task Size, Delegation Rules, Mechanisms (7 numbered triggers), Language Boundary, Memory Contract, Skill Registry Protocol, Intent-Driven Skill Discovery, Gentle AI RDD ownership, Safety (86 lines) [V].

### 4.3 Per-run rendering

`getOrchestratorPrompt` (`:1595`) memoizes by `policy : capability : singleShot : rddStatusLine : delegationMode` for the process lifetime; `renderOrchestratorPrompt` (`:1618`) does: `applyDelegationMode` → `projectForRddState` → substitute `{{GENTLE_PI_ASSETS_ROOT}}` and `{{GENTLE_PI_BACKGROUND_POLICY}}` (which becomes the background-policy line plus the RDD status line) → trim [V].

- **Workflow mode** (`organic` default, or `full-delegation`, chosen per profile): in full delegation the span from "You are a COORDINATOR…" to the background-policy placeholder is *replaced* by `orchestrator-full-delegation.md` (the high-risk paragraph is copied from the organic text); four pointer sentences in the shared tail are rewritten to name the card. A missing or reshaped variant returns the organic text unchanged, never a half-spliced prompt (`:1493-1520`) [V].
- **RDD off** removes six RDD-only sentences and the review fragment, so a validated "off" costs fewer bytes (`:1564-1575`) [V].
- Persona changes only the identity block; test-first and exhaustion sentences differ per mode (`:1805-1815`) [V].

### 4.4 Context filter

`filterChildSessionContextFiles` removes managed blocks `orchestrator`, `sdd-orchestrator`, `sdd-model-assignments`, `agent-routing`, plus `engram-protocol` (gentle-engram injects its own memory protocol), from the *in-memory* context files Pi loaded. A marker counts only alone on its line outside fenced code; unbalanced or ambiguous markers leave the file unfiltered; files on disk are untouched. The primary applies it whenever its own orchestrator prompt was injected; children apply it from `child-context.ts` (`gentle-shell/lib/child-context-files.ts:13-19,22-24,170-181`; `gentle-shell/extensions/gentle-ai.ts:13146`). The source comment says unfiltered orchestrator blocks cost about 37k prefix tokens per child [V]. User-owned text outside those markers is delivered unchanged (section 7.2).

### 4.5 Byte budgets enforced by tests

| Budget | Ceiling | Test |
| --- | ---: | --- |
| Rendered orchestrator core (`getOrchestratorPrompt()` with the worst-case RDD line), short and long assets root | 9,347 B | `gentle-shell/tests/orchestrator-budget.test.ts:48,140-165` |
| Rendered core + declarations of `orchestrator_session_id`, `orchestrator_list`, `subagent_run` | 16,859 B | `gentle-shell/tests/orchestrator-prompt-budget.test.ts:51-65` |
| Fixed assembled system text (Pi's own `buildSystemPrompt` + harness + review fragment) | 40,000 B | `gentle-shell/tests/orchestrator-prompt-budget.test.ts:71-110` |
| Whole primary prompt per mode (organic gentleman / neutral; full-delegation gentleman / neutral) | 24,251 / 24,503; 22,210 / 22,462 B | `gentle-shell/tests/orchestrator-prompt-diet-contract.test.ts:204-211` |

All four are [V] by reading the assertions; none was executed. `gentle-shell/docs/prompt-budget.md` still states 16,600 B and a 9,114 B core and is stale against the tests; its other facts (fixture description, "tools behind codemode" paragraph: declarations 34,521 B → 27,321 B / 30,484 B with codemode) were not re-measured [V text, U numbers]. The full-assembly test resolves Pi's unexported `core/system-prompt.js` and fails if it moves (`prompt-budget.md` fixture paragraph) [V].

Each budget bump in the test comments names a user decision with a date (for example 16,700 → 16,859 B for a temp-directory exemption, 2026-11-16), so the budget is a tracked allowance, not a derived limit [V].

## 5. Subagent system

### 5.1 Declaration

- **Format:** Markdown with YAML frontmatter: `name`, `description`, `tools` (list or comma string), optional `model`, `thinking` (aliases `effort`, `thinking_level`), `mode` (alias `subagent_mode`: `task` or `background`). The body is the child's appended system prompt. Other keys are ignored and reported (5.0.0) (`gentle-shell/lib/agents-config.ts:193-199,246-250`) [V].
- **Discovery roots:** `<agent home>/agents`, `<agent home>/subagents`, `<cwd>/.pi/agents`, `<cwd>/.pi/subagents` [V by the 4.x reading; the file changed only by the 5.0.0 notice code].
- **Shipped agents** (`assets/agents/`, bytes by `wc -c`): `gentle-ai-explore` 2,827 (read-only mapper, tools `read grep find codegraph`); `gentle-ai-worker` 16,805 (bounded writer, tools include `edit write bash mem_save`); `gentle-ai-verify` 15,623 (read-only verifier); `jd-judge-a` 3,184, `jd-judge-b` 3,261, `jd-fix-agent` 2,782 (Judgment Day); `review-risk` 3,962, `review-resilience` 3,484, `review-readability` 3,313, `review-reliability` 3,513 (four review lenses). Total 58,754 B [V].
- **Model routing:** `<agent home>/subagents.json` `model_profiles` and named profiles in the config home (`profiles.json`); `/gentle:profiles` edits them, including each profile's workflow mode and fallback chains. The `review-*` names are also routing keys the in-process reviewer reads (`gentle-shell/docs/review-integration.md`, "Reviewer completion selection") [V].

### 5.2 Launch

`subagent_run` (`gentle-shell/extensions/gentle-agents.ts:3396-3452`): parameters `agent`, `task` (self-contained), `label`, `context` (appended under `## Context`), `work` (peer-visible descriptor), `workspace_root` or `repository_root` (mutually exclusive), `mode` (`task` blocks; `background` returns a task id and the completion arrives as a session message that starts a turn). Default mode: the agent's own `mode`, else the configured default, else the background policy (default **off**: project file, then global, then env) [V]. Order of work: admission (section 3.3) → agent lookup → profile resolution (session binding / frozen / pin / declaration, layer recorded as `modelSource`) → `TaskRequest` → `AgentRunner.run()` queue (max 5 concurrent).

### 5.3 Process and context given to a child

`childArguments` (`gentle-shell/lib/agents-runner.ts:377-405`): `pi --mode rpc --session-dir <dir>` + package injection (`--extension <path>` per path, `--no-extensions` after a takeover) + optional `--session <resume path>` + `--model <provider/id[:thinking]>` + `--tools <list>` + `--append-system-prompt <agent body>` (a file path when the body exceeds 1,000 bytes, `MAX_INLINE_INSTRUCTIONS_BYTES`, `:265`). The first RPC prompt is `task` + `\n\n## Context\n` + `context` (`promptText`, `:548-550`). Environment: `GENTLE_PI_AGENTS_CHILD=1`, an owned-IPC marker, `GENTLE_PI_AGENTS_REQUESTED_TOOLS`, and the parent's environment otherwise; cwd is the target worktree [V].

What a child therefore has: the parent's context files minus the orchestrator-only blocks (section 4.4); the agent body; exactly the requested tools; **no skills catalog** for the three package generic agents (`gentle-ai-worker`, `-explore`, `-verify`, identified by name and global `agents/` location); the exact `SKILL.md` paths the parent wrote under `## Skills to load before work`; the task text. It does **not** have the orchestrator prompt, the ODD steps, or the review contract (`isPrimarySession` is false: `gentle-ai.ts:13035`) [V]. A child may query the parent (`subagent_parent_message`; the parent replies with `subagent_reply`, a late reply arrives as a steering message) and the parent can steer a running child (`subagent_send_message`) [V].

### 5.4 Reporting back

Delivered reports are capped at `report_max_bytes` (default 16,384 B): head plus the last 2,048 B and a pointer to `subagent_result`, which always returns the full stored text; strict-JSON agents are not cut (`gentle-shell/lib/agents-report-cap.ts:9-14`) [V]. One JSON file per finished task is written to `<agent home>/gentle-agents/tasks/<id>.json` (`gentle-shell/lib/agents-history.ts:1-24`) [V].

### 5.5 Cancel

`subagent_cancel` → `runner.cancel(id, reason)` → `requestStop(…, CANCELLED, …)` (`gentle-shell/extensions/gentle-agents.ts:3497-3502`; `gentle-shell/lib/agents-runner.ts:694`). Only tasks this process owns are cancellable; tasks restored from disk history are not (`gentle-agents.ts:2378-2384`). Termination uses a 250 ms grace (`:277`), process-group handling, and a quarantine probe for a child whose exit is unconfirmed (`:280`); a cleanup timeout of 5 s (`:281`) [V]. Closing the parent runs `runner.cancelAll("cancelled: parent session shut down")` and stops background jobs (`gentle-agents.ts:3714`) [V]. A standalone `sleep` is blocked while work runs (section 3.3).

### 5.6 Cut off by quota or failure: what is and is not resumable

Failure classification: a failed final assistant message is reduced to one of nine categories (`auth, rate_limit, quota, context_length, timeout, network, provider_unavailable, invalid_request, unavailable`) by keyword and HTTP-status scan of bounded structured fields; the scanned text is never kept (`gentle-shell/lib/agents-protocol.ts:63-75,236-262`) [V].

**Automatic, in process (model fallback).** Applies only when the active profile has a fallback chain for that agent (or the profile default `*`), stored in `<config home>/profile-fallbacks.json`, at most 8 steps, each step a model the user picked (`gentle-shell/lib/model-fallback-store.ts:11-32,37-40`) [V].

- Trigger: category in `{quota, auth, rate_limit, provider_unavailable, timeout, network}` (`gentle-shell/lib/model-fallback-policy.ts:12-20`). The module's own comment says the category only arrives after Pi has spent its own retries on that model [V].
- Never falls back for `context_length`, `invalid_request`, `unavailable` (another model would fail the same way) [V].
- Action (`gentle-shell/lib/agents-runner.ts:957-1017`): mark the model in a **process-wide cooldown** (30 min for `quota`/`auth`, 2 min for the rest; `COOLDOWN_MS`, `model-fallback-policy.ts:22`), pick the first chain step not tried in this run and not cooling down, send `set_model` (a refused step moves to the next), optionally `set_thinking_level`, then send the prompt: "The previous model (X) stopped with a provider error (category). You are now running on Y. Continue the task from where it stopped; do not repeat steps that already completed." (`gentle-shell/lib/model-fallback-notice.ts:24-26`). The **same child process and conversation** continues [V].
- At launch, a primary model still cooling down is skipped and the run starts on its first usable fallback (`agents-runner.ts:934-955`) [V].
- A spent subscription window read by `/gentle:usage` also cools down the provider or model until the earliest reset (`syncUsageCooldown`, `model-fallback-policy.ts:96`); for provider `nan` the reading is advisory only [V].
- If nothing is left (chain exhausted or all cooling down), the task fails as before: a finished task with the failure category in its record [V].
- The **main session** has the same mechanism: at `agent_settled`, if the last attempt ended in an eligible error, the profile's `orchestrator` chain picks a model, the session switches, and a continuation message is sent; a user abort ends the episode and is never resumed (`gentle-shell/lib/orchestrator-fallback.ts:1-75`; `gentle-shell/extensions/gentle-agents.ts:2080`) [V].

**Manual continuation.** `subagent_continue(task_id, prompt, label?, mode?)` "resumes a finished subagent task in its own session with a follow-up prompt" (`gentle-shell/extensions/gentle-agents.ts:3509-3532`):

- Requires `isFinished(status)` — `completed`, `failed`, `cancelled`, or `timed_out` — **and** a recorded `sessionPath`; otherwise "cannot be continued yet" (`:3518`; `gentle-shell/lib/agents-protocol.ts:21,532`) [V].
- `sessionPath` is written when the child answers its first `get_state` right after spawn (`agents-runner.ts:874-880`). A child that died before answering has none and cannot be continued [V from code; the timing window is [I]].
- It starts a **new task id** with `--session <old session file>`, the same agent definition (a missing definition is refused), the previous mode unless overridden, and, for writers, the original `## Allowed edit surfaces` re-claimed (`bounded-writer-admission.ts:303`) [V].
- Tasks from earlier sessions are read back from disk. An unfinished one owned by another live session is invisible; an unfinished one left by a dead process is rewritten to `failed` ("interrupted: parent process terminated while task was in flight") and is then eligible for the continuation rules above [V: `gentle-agents.ts:2339-2368`; the continuation step is [I]].

**Not resumable.**

- A `queued`, `running`, or `waiting` task: no continue, only steer/cancel [V].
- A silent child is stopped as `timed_out` by the watchdog; nothing retries it automatically [V]. Same for a child that fails with a category outside the fallback set.
- A background child's pending question is dismissed, not parked [V: `docs/gentle-shell.md:364`].
- With no fallback chain configured there is **no automatic retry or model switch** for quota or auth failures: the parent receives a failed task and decides [V by absence in `AgentRunner`].
- Quota recovery for the independent verifier is prompt policy only: a quota failure with no verdict ends the automatic cycle; after the human reports restored availability and asks for the missing verification, one new bounded attempt for the same candidate is allowed, without replaying passed checks and without resetting correction or native budgets (`gentle-shell/assets/orchestrator-quota-recovery.md`; `gentle-shell/docs/work-continuity.md:20-28`) [V]. No code enforces it.
- Review runs are resumed by native `lineageId` through `gentle_review_run`, not as subagent tasks [V].

### 5.7 Chains, Tower, and orchestrator peers

- **Chains:** one file, `assets/chains/4r-review.chain.md` (1,589 B). Its header says it is manual/compat-lane only. `grep` finds the string only in `lib/agent-assets.ts:41` (ownership key), `extensions/gentle-ai.ts`, and `scripts/verify-package-files.mjs`; no chain parser exists in the runner or config modules [V by search; legacy status [I]].
- **Tower:** `extensions/gentle-tower.ts` writes one JSON snapshot per top-level session; `gentle-shell tower [--no-open] [--port <n>] [--json]` serves a prebuilt web app on 127.0.0.1 [V].
- **Peers:** `orchestrator_list`, `orchestrator_consult`, `orchestrator_send_message`, `orchestrator_session_id` let sessions in one trusted local profile discover and notify each other; sending needs interactive human consent and a reason of 8-512 bytes; acceptance means enqueued, not read (`gentle-agents.ts:3105-3380`). Behind codemode these tools leave the per-turn declarations (`docs/prompt-budget.md`, "Tools behind codemode") [V].

## 6. Skills, prompts, themes, commands

### 6.1 Shipped

| Skill | `SKILL.md` bytes | Total bytes | Files |
| --- | ---: | ---: | ---: |
| `branch-pr` | 10,025 | 10,025 | 1 |
| `issue-creation` | 9,822 | 14,019 | 2 |
| `design` | 9,733 | 9,733 | 1 |
| `provider-defect-report` | 9,416 | 9,416 | 1 |
| `chained-pr` | 6,749 | 13,016 | 2 |
| `judgment-day` | 6,454 | 12,072 | 2 |
| `gentle-ai` | 5,862 | 5,862 | 1 |
| `work-unit-commits` | 5,254 | 5,254 | 1 |
| `rdd-defect-workflow` | 4,122 | 4,122 | 1 |
| `tui-design` | 3,406 | 16,491 | 7 |
| `skill-creator` | 3,230 | 3,230 | 1 |
| `skill-improver` | 2,891 | 2,891 | 1 |
| `skill-registry` | 2,698 | 2,698 | 1 |
| `comment-writer` | 2,533 | 2,533 | 1 |
| `gentle-ui-design` | 2,519 | 19,793 | 5 |
| `cognitive-doc-design` | 2,388 | 2,388 | 1 |

16 folders, measured with `wc -c` / `find` [V]. Prompt template: `prompts/skill-creation.md` (703 B). Themes: `Gentle.json`, `Gentleman-Cute.json`, `Gentleman-Sexy.json`. Support files installed with the agents: `assets/support/strict-tdd.md` (1,295 B), `strict-tdd-verify.md` (1,224 B).

### 6.2 Commands (slash)

Registered in code: `/gentle:profiles`, `:persona`, `:rdd`, `:review-mode`, `:telemetry`, `:background-subagents`, `:status`, `:status-timing`, `:doctor`, `:dev-binary`, `:review-session-permission`, `:install-delegation`, `:install-review` (`gentle-ai.ts:13402-13994`); `:mode`, `:yolo` (`lib/yolo-session-policy.ts:359,377`); `:agents`, `:jobs` (`gentle-agents.ts:93-94`); `:customize`, `:vim`, `:animations`, `:panel`, `:usage`, `:images`, `:changes`, `:commands`, `:double-esc-cancel` (`gentle-shell.ts`); `:tower`, `:scratch`, `:stats`, `:guide`, `:design`, `:music`, `:voice`; `/history`; `/skill-registry:refresh` [V by `grep registerCommand` and constants]. The CLI also has `gentle-shell` subcommands (section 7.5).

### 6.3 How effective skills are resolved for a session

1. **Pi** loads skills from its own settings/packages and renders `<available_skills>` in the system prompt (name, description, `<location>` path).
2. **`skill-registry.ts` `before_agent_start`** (`:991-1009`) records Pi's resolved skills, scans the disk, and appends an "Effective session skills" block listing skills found in other agents' and the project's skill directories that Pi did not load (all of them if Pi renders no `<available_skills>`). The disk roots are 22 user directories (`~/.pi/agent/skills`, `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills` (or `CODEX_HOME`), `~/.cursor/skills`, `~/.gemini/...`, and others) and 16 project directories (`skills/`, `.claude/skills`, `.pi/skills`, `.agents/skills`, `.atl/skills`, …) (`:87-143`). On `session_start` it also regenerates `.atl/skill-registry.md` (and `.atl/.skill-registry.cache.json`), with a file watcher plus a 30 s poll fallback; skipped for a repository rooted at the home directory or with `--no-skill-registry` / `GENTLE_PI_NO_SKILL_REGISTRY` [V].
3. **The parent** (prompt rule, `orchestrator-skills.md`): match task context against the effective view, pass **only matching exact `Path` values** to subagents under `## Skills to load before work`, and tell them to read those files first. A project copy outranks a user or package copy. `.atl/skill-registry.md` is a disk-only fallback, not the full view; disk changes appear at the next agent start [V].
4. **The child**: reads the listed paths; the generic package agents report `skill_resolution` as `paths-injected`, `paths-invalid` (blocked), or `none` (`assets/agents/gentle-ai-worker.md`) [V]. Resolution is therefore prompt-level; no code checks that the parent passed the right paths [V by absence].
5. **Permission exception:** reading the task's exact resolved skill files needs no per-file confirmation in any mode (`assets/orchestrator.md:85`; `docs/permission-modes.md:3`) [V].

## 7. Launcher

### 7.1 Home modes

`gentle-shell` resolves one **agent home** and exports it as `PI_CODING_AGENT_DIR` (`gentle-shell/lib/gentle-shell-launcher.ts:1162`):

| Mode | Agent home | gentle-pi config home | Selected by |
| --- | --- | --- | --- |
| `isolated` (default) | `GENTLE_SHELL_HOME`, else `~/.gentle-shell/agent` | `~/.gentle-shell/gentle-ai`, copied once from `~/.pi/gentle-ai` | no flag, or `--isolated` |
| `link` | `GENTLE_SHELL_USER_PI_HOME`, else `PI_CODING_AGENT_DIR`, else `~/.pi/agent` | shared `~/.pi/gentle-ai` | `--link`, or `gentle-shell home link` |
| `path` | `--home <dir>` | shared `~/.pi/gentle-ai` | `--home`, or `gentle-shell home <path>` |
| bundled install | frozen version folder (7.4) | `<prefix>/config/gentle-ai` | the web installer's launcher |

Precedence in `resolveHome` (`:366-382`): flag (`--link`, then `--isolated`, then `--home`), then the persisted choice, then isolated. `~/.gentle-shell/config.json` holds `{ "home": "link" | "isolated" | "<path>" }` plus `provisioned` and `startupReleaseCheck` keys; a near-miss like `"linked"` is treated as a path (`:405-440`) [V]. The launcher also sets `GENTLE_PI_AGENT_HOME`, `PI_PROGRAM_STATUS_APP=gentle-shell`, non-interactive `GIT_EDITOR`/`GIT_SEQUENCE_EDITOR=true`, and `GENTLE_SHELL_USER_PI_HOME` (`:1160-1170`) [V].

### 7.2 Which instruction files a session loads

This is Pi behaviour (see `docs/reference/pi.md`): agent home `AGENTS.override.md`/`AGENTS.md`/`CLAUDE.md` first match, then one per ancestor directory of the working directory; `APPEND_SYSTEM.md` project-then-global. gentle-pi only strips the managed blocks of section 4.4 from the loaded copies. A user-owned `AGENTS.md` without `<!-- gentle-ai:NAME -->` lines is therefore loaded unchanged by the primary **and** by subagents (they get the parent's environment and the same agent home; no `--no-context-files` appears in the launcher or runner) [V from source; not confirmed in a running session].

### 7.3 Runtime selection, package loading, and conflicts

- **Pi runtime:** section 1 (`GENTLE_SHELL_PI` → bundled → `PATH`); Pi older than 1.2.0 is refused (`checkPiVersion`, `:574`) [V].
- **Package loading** (`buildPiInvocation`, `:1120-1181`): a Pi subcommand (`install`, `remove`, `list`, `update`, `config`, `auth`, `mcp`) gets **no** injection at all. Otherwise, with no gentle-pi declaration in the target `settings.json`, it injects its own package root once with `-e`. With a declaration it accepts, it injects nothing. **Take-over** (`--no-extensions`, then `-e` for every other settings package and loose extension, then its own root last, each path once) happens only when a *path* declaration resolves to a different directory than the running package, or `--package-root` is given; **any npm declaration is accepted** (`decideTakeOver`, `:826-834`) [V]. The injected set is exported as `GENTLE_SHELL_CHILD_PACKAGE_INJECTION` so children load the same package (as described in section 3 of the 4.x document; the code is unchanged).
- **Setup:** `gentle-shell setup` runs the package-local `gentle-ai install --agent pi --scope global`; a plain launch runs it automatically when `config.provisioned[<realpath home>]` lacks the current `gentleAi` pin and `gentlePi` version (`needsProvisioning`, `:503-509`), unless `GENTLE_SHELL_NO_AUTO_SETUP` is set (`bin/gentle-shell.mjs:1584`). `GENTLE_PI_SKIP_GENTLE_AI_INSTALL=1` skips the binary install (`:833`) [V].
- **Environment variables** found in the launcher and update code: `GENTLE_SHELL_PI`, `GENTLE_SHELL_HOME`, `GENTLE_SHELL_USER_PI_HOME`, `GENTLE_SHELL_CONFIG_HOME`/`GENTLE_PI_CONFIG_HOME`, `PI_CODING_AGENT_DIR`, `GENTLE_PI_AGENT_HOME`, `PI_PROGRAM_STATUS_APP`, `GENTLE_SHELL_NO_AUTO_SETUP`, `GENTLE_SHELL_AUTO_SETUP_TIMEOUT_MS`, `GENTLE_SHELL_SKIP_STARTUP_UPDATE`, `PI_OFFLINE`, `GENTLE_PI_SKIP_GENTLE_AI_INSTALL`, `GENTLE_SHELL_GENTLE_AI_PIN` / `_INSTALLER` / `_BIN`, `GENTLE_SHELL_HERDR_REPORTER`, and the child markers `GENTLE_PI_AGENTS_CHILD` (+ `_OWNED_IPC`, `_REQUESTED_TOOLS`, `_NO_SKILLS_CATALOG`, `_CHILD_JOBS`). The set of `GENTLE_*` names in `lib extensions bin scripts` is identical between the tags [V by `grep | diff`].

### 7.4 Bundled install

The web installer's "bundled" layout pins its own Node 24.21.0, pnpm 11.1.1, Pi 1.6.0, Engram 3.7.2 (and Go 1.25.14 only for a Windows build or `main` channel), under `~/.gentle-shell/versions/<shell>-<pi>/` with a `current` link, `keep 2` history, and `%LOCALAPPDATA%\gentle-shell` on Windows (`gentle-shell/docs/bundled-install.md:12-25,100`; `gentle-shell/scripts/installer-downloads.mjs:26,59`; `gentle-shell/scripts/installer-preflight.mjs:34`) [V]. Gentle AI's own state goes to `<prefix>/gentle-ai`. A compatibility gate warns, and never blocks, when the Engram server does not match the companion's runtime contract (`gentle-shell/lib/gentle-shell-bundled.ts:451-470`) [V].

### 7.5 Update and uninstall

- **Startup check** (`gentle-shell/lib/gentle-shell-startup-update.ts`): only for a bundled install, on an interactive TTY, with no subcommand; skipped for children, `PI_OFFLINE`, or `GENTLE_SHELL_SKIP_STARTUP_UPDATE`; lookup limit 1.5 s; cached in `config.json` as `startupReleaseCheck {checkedAt, latest}` for 24 h; offers Update now / Not now / Skip this version (`skippedStartupRelease`); never updates silently (`:46-52,109-142`) [V].
- **Commands:** `gentle-shell upgrade [--channel release|main] [--rollback]` (a bundled install installs the new version beside the old one, verifies it, then switches); `gentle-shell update [target]` updates Pi through its owner and reads the version back, `--all` also updates packages; `home`, `home import-pi`, `setup`, `memory migrate --confirm-quiescent`, `self-uninstall`, `desktop`, `tower` (`gentle-shell/lib/gentle-shell-launcher.ts:1372-1472`) [V].
- **Overwrites and preserves:** the package directory is replaced wholesale, and `postinstall` (`scripts/install-gentle-ai.mjs`) provisions the package-local Gentle AI binary. User config (`profiles.json`, `models.json`, `persona.json`, keymaps) and Pi's `settings.json`/`auth.json`/`mcp.json` are not written by the launcher in link mode [V from help text and launcher code; 4.x reading].

### 7.6 Managed-assets ledger

`installPackageAssets(cwd, true, ["delegation","review"])` on every parent `session_start` copies `assets/agents`, `assets/chains`, `assets/support` into the agent home. It records SHA-256 hashes in `<agent home>/gentle-ai/managed-assets.json`, under a `managed-assets.lock` file, with frozen legacy manifests in `assets/migrations/` (`gentle-shell/lib/agent-assets.ts:13-22,100-101,629-685`). A file is refreshed only if its hash equals the recorded one, or matches a known legacy hash, or its *body* matches any previously shipped body (a frontmatter-only edit is then preserved as local routing). A locally edited file is **skipped and removed from the manifest**, silently, forever after (`:497-552`). Retired package agents are deleted only when the hash proves ownership (`:591`). `agent-assets.ts` is byte-identical in both tags [V].

## 8. gentle-ai, ODD, RDD, Engram

- **ODD:** the workflow text comes from the mirrored bundle (section 4.1). Large tasks keep `odd/tasks/<feature>.md` (specs `S#`, tasks `T#`, `## Log`) mirrored to Engram topic `odd/<feature>/tasks` (`assets/orchestrator-memory.md`, `-tracking.md`). Code touches it in three places: the `Spec:` line in writer/verifier admission, `gentle_odd_phase` (UI label only; "never a source of truth", `gentle-ai.ts:12413-12418`), and the todo tool. The assets say not to add an ODD CLI or harness [V]. The repository dogfoods it: 236 `odd/tasks/` entries.
- **RDD (review):** a Go binary owns all review state ("Gentle Pi is a transport consumer, not a review authority", `docs/review-integration.md:5`). Location `<package>/.gentle-ai/v5.0.0/gentle-ai(.exe)` (`lib/gentle-ai-binary.ts:36-48`). The `gentle_review*` tools execute Go-issued tokens; an **in-process reviewer** completes each lens prompt as one user message with no system prompt, tools, or session, and submits the text through the issued token (`lib/inprocess-reviewer.ts:1-16`). In 5.0.0, an RDD-on repository is never blocked from delivery; it gets a warning and a review nudge after own writes [V].
- **Review state and the user switch:** the RDD switch (`gentle-ai review mode …`, `/gentle:rdd`) is user-owned; when off, the prompt drops the review fragment and RDD-only sentences. `GENTLE_PI_EXPERIMENTAL_REVIEW_COORDINATOR=0` removes `gentle_review_run` (`gentle-ai.ts:12801`) [V].
- **Engram:** the separate Pi package `gentle-engram` provides `mem_*` tools and injects its own memory protocol each turn; gentle-pi removes the duplicate `engram-protocol` block from context (section 4.4). The bundled install pins Engram 3.7.2 and warns on contract mismatch (7.4) [V].
- **Telemetry:** a detached trigger per primary process and optional runtime metrics; enrollment and opt-out live in the binary (`docs/telemetry.md`) [V text; default state [U]].

## 9. Test suite

| Item | Value | Evidence |
| --- | --- | --- |
| Runner | Node's built-in `node:test` through `node --experimental-strip-types --test tests/*.test.ts`; no other framework | `gentle-shell/scripts/run-test-suite.mjs:16-20` [V] |
| `pnpm test` stages | three, run unconditionally in sequence: `unit-tests`, `provider-contract` (`scripts/check-provider-contract.mjs`, offline mirror drift check), `runtime-harness` (`tests/runtime-harness.mjs`, 1,911 lines) | `run-test-suite.mjs:16-20`; `package.json:52-54` [V] |
| Files | 617 `tests/*.test.ts`; 726 files under `tests/` (adds fixtures, `crosslane/`, `devbinary/` (4), `maintainer/` (4), support modules) | `ls`, `find` [V] |
| Test count | **10,160** lines matching `^\s*(test|it)(\.[a-z]+)?\(` in `tests/*.test.ts` (was 10,009 in 4.9.0). A lower bound on registered cases: loops and helper-generated tests are not counted | `grep -hcE … | sum` [V count, I as a bound] |
| Size | 244,762 lines in `tests/`; the three largest files: `gentle-agents.test.ts` 9,419, `gentle-shell.test.ts` 8,550, `gentle-ai.test.ts` 5,615 lines | `wc -l` [V] |
| Environment hygiene | unit stage runs with `GIT_*` and `GENTLE_PI_AGENTS_*` stripped, a private config home, a private short temp dir, and empty global Git config, because host Git ignore rules once changed fixture results | `run-test-suite.mjs:25-70` [V] |
| Extra suites | `test:dev-binary`, `test:cross-lane`, `test:maintainer` (not in `pnpm test`); `prepublishOnly` = `pnpm test` + runtime-module check + Tower build + package-file check + packed-package test | `package.json:50-65` [V] |
| CI | `ci.yml`: Ubuntu job (`pnpm test`, `typecheck`, `check:runtime-modules`, package contents, packed install), a macOS session-transport job, two Windows jobs plus an installer matrix (Ubuntu/macOS/Windows, 20 min), Node 24; PR runs cancel superseded runs | `.github/workflows/ci.yml:1-60,272-280` [V] |

What makes it slow (readings of code and configuration; **no timing was measured and no recorded wall-clock figure exists in the repository** [U]):

- One Node process per test file (the `--test` default), each loading TypeScript through type stripping, and several files import the 14,023-line `gentle-ai.ts` [V structure, I cost].
- **117 of 617** files use `spawnSync`/`execFileSync`/`spawn`; **78** create real Git repositories (`git init`); **105** use timers or polling (`setTimeout`, `sleep`, `waitFor`) [V by `grep -l`].
- Tests use real Unix sockets and fake child processes (`tests/agents-fake-child.ts`), which is why the runner pins a short `TMPDIR` [V].
- Platform-specific gates (Windows ACL, Git authority, native consent) are run as separate CI jobs because they cannot be simulated on Linux [V].
- No `--test-concurrency` or timeout flag is set anywhere in `package.json`, `scripts/`, or `.github/` [V by `grep`], so concurrency is Node's default.

## 10. Observed costs and weaknesses

Facts with evidence; interpretation is marked.

1. **Surface area.** 147k lines of source, one 14,023-line extension, and 236 `odd/tasks/` entries. The maintainers' own `docs/rdd-odd-friction-triage-2026-11-07.md` lists contradictory core-prompt rules, review stalls, false blocking findings, and "excessive ceremony" as triage items [V]. 5.0.0 deleted a whole gate (4.8.0 → 5.0.0) after nine follow-up issues in five days, recorded in `odd/tasks/rdd-delete-delivery-preflight.md` [V].
2. **Prompt weight.** Ceilings of 24,251 B (organic, gentleman) for the whole primary prompt, 16,859 B for core + three declarations, 40,000 B assembled; fixture: 34,521 B of tool declarations without codemode per `docs/prompt-budget.md`, 30,804 B in its codemode table [V text]. A comment records ~37k prefix tokens per child before the filter existed (`lib/child-context-files.ts:3`) [V].
3. **Dependence on Pi internals.** A budget test imports Pi's unexported `core/system-prompt.js`; the Vim adapter admits only audited Pi versions (1.6.0 added); terminal identity is "not an official Pi identity hook" [V: `docs/prompt-budget.md`; `docs/readme-reference.md:263`; `docs/gentle-shell.md`].
4. **Install weight.** `postinstall` provisions a package-local Gentle AI binary; on Windows the exact tag is built from source with a local Go ≥1.25.10 toolchain and a Go SumDB check. The bundled installer ships its own Node, pnpm, Pi, and Engram [V: `scripts/gentle-ai-installer.mjs:41-53,115-121`; `docs/bundled-install.md`].
5. **Silent drift of locally edited agents.** The ledger skips and forgets a locally edited managed agent file with no notice in that code path (7.6). Whether a notice is shown elsewhere was not searched [V mechanism, U notice].
6. **Hybrid authority.** Review semantics live in Go, transport in TypeScript, contract text in a hash-locked mirror whose mismatch disables the injected contract and the ODD steps (a thrown error for the steps) (`gentle-ai.ts:1705,1730-1738`) [V].
7. **Rule duplication across runtimes.** The same orchestrator policy exists as `assets/orchestrator*.md` and as a `gentle-ai:orchestrator` managed block in other runtimes' instruction files; gentle-pi needs a runtime filter to avoid loading both [V].
8. **Unrelated scope in one package.** Voice, music, sounds, a design canvas, a desktop app, and a web Tower ship in the same package and all load as extensions [V].
9. **Doc drift.** `docs/prompt-budget.md` budgets disagree with the tests (section 4.5). Where code and docs differ, this document follows code [V].
10. **Prompt-only rules.** Skill-path passing, `Risk:` line accuracy, the quota-recovery conditions, and "small task inline" are prompt policy; code checks only the shape of the `Risk:` and `Spec:` lines, not their truth [V by reading admission code].

## 11. Reusable ideas and what to avoid

Facts and trade-offs only; this is not a design.

**Mechanisms with a measurable effect**

- *Appending from `before_agent_start` through `systemPromptOptions.appendSystemPrompt`.* Reaches every provider bridge, leaves `AGENTS.md` user-owned, and `appendSystemPromptOnce` makes repeated handlers idempotent. Trade-off: it depends on the options object being mutable and on one bridge's behaviour (`lib/append-system-prompt.ts:1-22`).
- *A small always-on core plus lazy files read by absolute path, with a byte-budget test.* The core is 9,159 B against 74,948 B of lazy text; the test pins the rendered core to 9,347 B and records each raise with a date and decision. Trade-off: the model must choose to read the lazy file, and the budget numbers need active maintenance (the docs drifted).
- *Admission checks on the launch input instead of prose.* Edit surfaces, a `Spec:` line naming a real file under `odd/tasks/`, and `Risk: item N` are checked in code, with a rejection text that tells the model the fix. Trade-off: the checks verify shape, not truth; each carries regexes and symlink handling (`bounded-writer-admission.ts:221-262`).
- *One shared sensitive-path list for the tool guard and the verifier scratch helper* (5.0.0). The same file is the denylist and the "never stage" list, so they cannot disagree. Trade-off: it is path-name based; the source says a decoded or variable-built read is not covered.
- *Per-profile fallback chains with a process-wide cooldown and a "continue from where it stopped" prompt.* Gives automatic recovery from quota and outage without a new session. Trade-off: it needs user-curated chains, the category scan is keyword-based, and a fallback can cost more (the notice computes a price ratio).
- *Context-fraction backstop* (`min(150k, 15% of window)`) that both advises delegation and opens admission gates. Trade-off: a measured threshold with env overrides adds a second place to tune; samples every 5 s.
- *Hash-locked mirrors for text owned by another repository* (provider contract, ODD steps), failing closed on tamper. Trade-off: every upstream change needs a mirror update, a lock update, and the budget tests.
- *Replacing a blocking gate with a warning* (5.0.0) after repeated defects: the net result is less code and fewer false blocks, at the cost of no hard stop on unreviewed delivery.

**Costs and things that went wrong**

- A wrapper launcher with two homes, a persisted home choice, take-over logic, and a bundled installer is a large surface (launcher 1,472 lines; installer scripts). The 4.x record shows several regressions mentioned in comments.
- Silent skipping of locally edited managed files (7.6).
- A compiled companion binary installed at `postinstall`, with a local Go build on Windows.
- Reaching into unexported Pi modules in tests and the Vim adapter.
- A 617-file, ~10k-case suite where most files spawn processes and 78 create Git repositories; no measured duration is published.
- Features unrelated to the workflow harness (voice, music, desktop, web) in the same package and extension set.
- The chain file format is installed but no parser was found.
- Rules that exist only as prompt text (skill-path passing, quota recovery) cannot be audited by the runtime.

## Not verified

- No Pi or Gentle Shell session was started; every runtime statement rests on source reading. In particular, the loaded-context conclusion in 7.2 and the effective prompt size were not observed in a running session.
- Prompt budgets were read from the test assertions, not executed; the actual rendered sizes today are unknown.
- Test count is a lower bound from a line pattern; no test, build, or wall-clock measurement was run.
- Whether a continuation after a parent-shutdown cancellation works (it depends on `sessionPath` having been recorded) was not tested [I].
- License text and trademark file contents for 5.0.0 were not re-read.
- Telemetry default state and payload.
- Line-by-line behaviour of the auto-permission classifier, the Herdr/desktop integration, and the bundled installer.
- Contents of `extensions/gentle-desktop-*.ts` and the Herdr hooks beyond their headers and hook lists.
