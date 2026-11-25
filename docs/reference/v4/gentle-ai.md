# gentle-ai: prior-art reference

Research date: 2026-11-20. Subject: `gentle-ai` 4.6.0 (installed Go binary) and its public repository at `main` commit `e3f52bf` (2026-11-21 UTC+1, two days after the v4.6.0 release).

## Summary

1. gentle-ai is a Go CLI/TUI that configures coding agents the user already has; it does not ship an agent. It injects instructions, skills, sub-agents, MCP entries, hooks and a review tool into each agent's own config files.
2. Repository: <https://github.com/Gentleman-Programming/gentle-ai>. License: **MIT** (SPDX `MIT`, "Copyright (c) 2025 Gentleman Programming"). Names and logos are covered by a separate trademark policy.
3. Size: about 531,000 lines of Go in 2,127 files (1,320 of them tests), 2,863 tracked files, 18 agent adapters.
4. Activity: created 2026-02-27; about 5,100 commits, 299 releases, 97 contributors, 9,441 stars, 903 forks in under nine months. Very fast-moving; a core workflow (SDD) was retired at v4.0.0.
5. Core mechanism: per-agent adapters plus marker-delimited managed blocks (`<!-- gentle-ai:ID -->`) in prompt files, JSON overlay merges for settings, hash ledgers for owned files, a snapshot before every write, and automatic rollback on failure.
6. On Claude Code the managed blocks in `~/.claude/CLAUDE.md` are 587 lines / 89 KB, roughly 22,000 tokens loaded in every session, including in sub-agents.
7. The workflow content is "ODD" (Organic Driven Development): authorize, explore, classify small/large, track large work in `odd/tasks/<feature>.md` mirrored to Engram, test-first, work-unit commits.
8. The review subsystem ("RDD", `gentle-ai review ...`) is a native Go transaction engine with frozen candidates, consent, up to four reviewer lenses, a refuter, one bounded correction and a terminal acknowledgement. It is on by default and opt-out.
9. On Pi, gentle-ai owns very little: it installs npm packages (`gentle-pi`, `gentle-engram`, and two more) and a few policy files. The separate `gentle-pi` package ("Gentle Shell") owns prompts, persona, models and delegation.
10. Main costs observed: large always-loaded prompt, per-agent prompt duplication (12 orchestrator variants), hooks on every prompt and every turn end, opt-out telemetry, and state that accumulates under `~/.gentle-ai/`.

## How to read this document

| Label | Meaning |
| --- | --- |
| **Verified (repo)** | Read in the shallow clone; cited as a repo-relative path, with line numbers where a specific line carries the claim. |
| **Verified (CLI)** | Output of a read-only command of the installed 4.6.0 binary. |
| **Verified (local)** | Observed on this machine under `C:/Users/QuBit/`. |
| **Inferred** | A conclusion drawn from the above, not directly observed. |
| **Opinion** | A judgement, labelled as such. |

Caveat: the clone is `main` after v4.6.0, and the repo docs say they "track `main`, which may include unreleased changes" (`docs/architecture.md:4`). Line numbers and small details can differ from the 4.6.0 binary. Nothing from the clone was built or executed.

## 1. Identity, license and maturity

| Item | Value | Evidence |
| --- | --- | --- |
| Repository | `github.com/Gentleman-Programming/gentle-ai` | `gh repo view`; `gentle-ai --help` footer |
| Go module | `github.com/gentleman-programming/gentle-ai/v4`, v4.6.0, built with go1.27.4 | `go version -m C:/Users/QuBit/go/bin/gentle-ai.exe` |
| License | MIT (SPDX `MIT`) | `LICENSE:1-3`; GitHub `licenseInfo.key = mit` |
| Trademarks | "Gentle AI", "Gentle-AI", "gentle-ai" and "Engram" claimed as unregistered marks (™) | `TRADEMARKS.md` |
| Primary language | Go (21.2 MB). Also Python 0.4 MB, JavaScript 0.34 MB, Shell 0.26 MB, TypeScript 0.06 MB, PowerShell 0.05 MB | GitHub languages API |
| Size | 2,863 tracked files; 2,127 `.go` files, 1,320 `_test.go`; 531,449 Go lines | `git ls-files` counts on the clone |
| Created / last push | 2026-02-27 / 2026-11-21 | `gh repo view` |
| Releases | 299 total; v4.0.0 2026-10-01, v4.6.0 2026-11-18 (latest) | `gh release list`, releases API pagination |
| Commits / contributors | about 5,139 / about 97 | GitHub API pagination headers (approximate) |
| Stars / forks / watchers | 9,441 / 903 / 47 | `gh repo view` |
| Open issues | 272 issues plus 38 open PRs | `gh repo view` |
| UI stack | Bubbletea TUI | `go version -m` dependency list; `internal/tui/` |

Reuse implications (verified text, not legal advice):

- MIT permits copying and modifying code and text, including the embedded prompt assets, provided the copyright and permission notice is kept.
- `TRADEMARKS.md` states that forks and modified distributions "must use distinct primary names and branding" and may only state truthfully that they are "based on or compatible with" Gentle AI.
- The repository also contains `AI_POLICY.md` and `CONTRIBUTING.md`; they were not read for this reference.

Maturity signals:

- Positive: broad test suite, golden fixtures (`testdata/golden`), Docker E2E (`e2e/`), a journey benchmark (`bench/`, about 90 files), release signing and provenance tooling (`internal/releasepolicy`, `internal/releaseprovenance`, `docs/release-signing.md`).
- Churn: 299 releases in under nine months; the SDD workflow and its `sdd-*` skills were retired at v4.0.0 (`docs/components.md:24`); a legacy v1 review surface is kept as read-only "compatibility commands" (`gentle-ai --help`).

## 2. Architecture

### 2.1 Package map

Source: `docs/architecture.md:12-56`, checked against `ls internal/`.

| Package | Role |
| --- | --- |
| `cmd/gentle-ai` | CLI entry point. `cmd/gentle-telemetry` is a self-hosted telemetry collector. |
| `internal/app`, `internal/cli` | Command dispatch, flags, install/sync/uninstall/restore/doctor, and all `review` subcommands (466 files, the largest package). |
| `internal/model`, `internal/catalog` | Domain types and registries for agents, components, skills, presets, personas. |
| `internal/agents/<agent>` | One adapter per agent (18 directories). |
| `internal/components/*` | Per-component injectors: `engram`, `skills`, `mcp`, `persona`, `theme`, `permissions`, `gga`, `agentguidance`, `agenthooks`, `reviewassets`, `communitytool`, `uninstall`, `filemerge`, `mutationjournal`, plus agent-specific helpers. |
| `internal/assets` | Files embedded in the binary: per-agent `orchestrator.md`, personas, output styles, sub-agents, skills, the Engram protocol. |
| `internal/planner`, `internal/pipeline` | Dependency ordering and staged execution with rollback. |
| `internal/backup` | Snapshot, manifest, retention, restore. |
| `internal/state` | `~/.gentle-ai/state.json`. |
| `internal/reviewtransaction`, `internal/reviewerprovider` | The review engine (257 + 18 files). |
| `internal/shellinstaller` | Installer for Gentle Shell (382 files). |
| `internal/skillregistry` | `.atl/skill-registry.md` refresh and list. |
| `internal/telemetry*` | Client and collector. |
| `internal/tui`, `internal/update`, `internal/verify`, `internal/doctor`, `internal/system` | TUI, self-update, post-apply checks, diagnostics, platform detection. |

### 2.2 The adapter abstraction

`internal/agents/interface.go` defines `Adapter`. Components call adapter methods instead of switching on agent ID. An adapter answers three kinds of question:

- **Where**: `GlobalConfigDir`, `SystemPromptFile`, `SkillsDir`, `SettingsPath`, `MCPConfigPath`, `OutputStyleDir`, `CommandsDir`, `SubAgentsDir`.
- **How**: `SystemPromptStrategy()` and `MCPStrategy()`.
- **Whether**: `SupportsOutputStyles`, `SupportsSlashCommands`, `SupportsSubAgents`, `SupportsSkills`, `SupportsSystemPrompt`, `SupportsMCP`.

Strategies (`internal/model/types.go:163-199`):

| System prompt strategy | Meaning |
| --- | --- |
| `StrategyMarkdownSections` | Inject marker-delimited sections into an existing file (Claude Code). |
| `StrategyFileReplace` | Replace the whole prompt file (OpenCode `AGENTS.md`). |
| `StrategyAppendToFile` | Append to an existing file. |
| `StrategyInstructionsFile` | Write a dedicated instructions file (VS Code `gentle-ai.instructions.md`). |
| `StrategyJinjaModules` | Separate module files included from a hub file (Kimi). |
| `StrategySteeringFile` | Kiro steering file with `inclusion: always`. |

| MCP strategy | Meaning |
| --- | --- |
| `StrategySeparateMCPFiles` | One JSON file per server. |
| `StrategyMergeIntoSettings` | Merge `mcpServers` into a settings file. |
| `StrategyMCPConfigFile` | Dedicated `mcp.json` (Cursor, Pi). |
| `StrategyTOMLFile` | TOML config (Codex). |
| `StrategyMergeIntoYAML` | YAML merge (Hermes). |

### 2.3 The managed-block mechanism

Verified in `internal/components/filemerge/section.go:22-26, 268-369`.

- Markers are HTML comments: `<!-- gentle-ai:SECTION_ID -->` and `<!-- /gentle-ai:SECTION_ID -->`.
- `InjectMarkdownSection(existing, sectionID, content)`:
  - if the pair exists in order, replaces only the text between the markers;
  - if it does not exist, appends the block at the end of the file;
  - if `content` is empty, removes the block and its markers;
  - removes duplicate copies of the same block that follow the first one;
  - strips orphan (unpaired) markers before injecting, to repair files left by earlier buggy runs (comment cites issue #301).
- "Content outside markers is never touched" (code comment, `section.go:271`). One exception exists: `StripLegacyPersonaBlock` removes free text before the first marker when it contains all three fingerprints `## Personality`, `Senior Architect`, `## Rules` (`section.go:28-48`). A user section that happens to contain all three strings in that zone would be stripped (inferred from the code; not tested).
- Component order matters for this reason: persona must run before Engram and MCP (`internal/cli/sync.go:285-289`).

Other merge mechanisms:

| Target | Mechanism | Evidence |
| --- | --- | --- |
| JSON settings | Deep merge of an overlay object, with a `__replace__` sentinel to replace a subtree atomically | `internal/components/filemerge/json_merge.go`; `internal/components/engram/inject.go:104-150` |
| JSONC (OpenCode, Claude hooks) | Comment-preserving edits of single top-level values; the hook writers rewrite only the `hooks` value | `json_merge.go`; `docs/review-integration.md:33` |
| TOML, YAML | Dedicated mergers | `filemerge/toml.go`, `filemerge/yaml.go` |
| Whole owned files (sub-agents, modules) | SHA-256 ownership ledger; a file whose bytes differ from the ledger is "preserved, not updated" and reported as a manual action | `docs/rollback.md:140-160` |
| All writes | Atomic: temp file, fsync, rename, read-back; no-op when bytes are equal | `filemerge/writer.go:80-125` |

Locally verified ledger: `C:/Users/QuBit/.claude/agents/.gentle-ai-native-agent-ownership.json` has `version: 1` and a `files` map of eight filenames to SHA-256 digests.

### 2.4 How `sync` works

Verified in `internal/cli/sync.go` and `docs/usage.md:208-252`, plus `gentle-ai sync --dry-run`.

1. **Select agents.** Defaults to `installed_agents` in `~/.gentle-ai/state.json`; `--agent` overrides. Agents not recorded are never written (`docs/usage.md:220-224`).
2. **Select components.** Fixed managed set, in this order: persona, engram, context7, gga, skills (`sync.go:272-296`). Permissions and theme are excluded unless `--include-permissions` / `--include-theme` is passed, because they are JSON overlays "where user customization cannot be safely diff-merged". `sync` has no `--component` flag.
3. **Prepare stage.** Validation steps (OpenCode settings and plugin dependencies when selected), then `prepare:backup-snapshot` (`sync.go:515-560`).
4. **Apply stage.** One step per component and agent, plus always-installed routing guidance, hooks, review assets and CodeGraph guidance. Sync calls only inject functions; it does not install binaries or run agent installers (`sync.go:454-456`).
5. **Rollback.** If a step fails, the pre-run snapshot is restored. The restore does not check for edits made in between and has no locking (`docs/rollback.md:91-98`).
6. **State.** `last_synced_at`, `installed_binary_version` and `managed_asset_digest` are recorded in `state.json`.

Observed dry run on this machine: 4 agents, 8 managed components, "Prepare steps: 4", "Apply steps: 26".

Sync is described as idempotent; a second run reports no changes (`docs/usage.md:240`). Review lifecycle commands fail closed when installed assets do not match the binary version, until sync succeeds (`docs/usage.md:218`).

### 2.5 Backups and restore

Verified in `docs/rollback.md` and locally.

- Every install, sync and upgrade snapshots the files it may touch into `~/.gentle-ai/backups/<UTC timestamp>/` as `manifest.json` plus `snapshot.tar.gz`.
- Identical snapshots are skipped (checksum dedup); the 5 most recent unpinned snapshots are kept; pinned ones are never pruned.
- Manifest entries record `original_path`, `snapshot_path`, `existed`, `mode`, `kind`. A path recorded with `existed=false` is deleted on restore.
- `gentle-ai restore [--list | latest | <id>] [--yes]`. A restore as a whole is not atomic.
- Rollback covers config files only, not packages installed through a package manager.
- Local observation: 5 snapshot directories, 1.7 MB in total; the latest manifest lists 163 entries (121 files) and includes `~/.claude.json`, `~/.claude/CLAUDE.md` and the sub-agent files.

Note: the snapshot includes `~/.claude.json`, a file that can hold credentials and MCP configuration. Anyone copying this design should treat backup archives as sensitive (inferred from the manifest entry list; archive contents were not opened).

### 2.6 Scopes

`--scope global|workspace` on `install` and `sync` (env `GENTLE_AI_INSTALL_SCOPE`).

- **Global** writes into each agent's user-level config directory and uses the global backup store.
- **Workspace** writes supported agent-scoped files into the project and "never mutates global state, telemetry, backups, plugins, or routing guidance" (`gentle-ai sync --help`). Its rollback snapshot lives in a temporary directory removed at the end of the run (`sync.go:479-496`).
- Skipped in workspace scope (`sync.go:985-1031`): GGA, Claude theme, OpenCode logo; persona for Pi; MCP for OpenClaw; permissions and theme for every agent except OpenCode; routing guidance for Pi, Claude Code, Codex and the agents that receive guidance through an orchestrator prompt in settings (OpenCode, Kilo Code).

Inferred consequence: for Claude Code, the orchestrator and routing blocks exist only at global scope, so they cannot be enabled per project.

Isolation variables (`gentle-ai install --help`): `GENTLE_AI_HOME` replaces `~/.gentle-ai`; `GENTLE_AI_PI_CONFIG_DIR` replaces `~/.pi/gentle-ai`; `GENTLE_AI_ENGRAM_BIN` pins the Engram executable.

### 2.7 Supported agents and per-agent differences

Source: `docs/agents.md:10-29` and adapter code. The README badge says 18 agents; its body says "17 integrations".

| Agent | ID | What gentle-ai writes | Notable difference |
| --- | --- | --- | --- |
| Claude Code | `claude-code` | Marker blocks in `~/.claude/CLAUDE.md`; skills in `~/.claude/skills/`; sub-agents in `~/.claude/agents/`; output style; themes; hooks and overlays in `~/.claude/settings.json`; MCP in `~/.claude.json` | Only agent with the review Stop/SessionStart hooks. Optional modular orchestrator (pilot). |
| OpenCode | `opencode` | `~/.config/opencode/AGENTS.md` (whole-file strategy), `opencode.json[c]`, skills, commands, plugins, themes | Review transport runs through managed plugins; optional background sub-agent launcher. |
| Kilo Code | `kilocode` | OpenCode-compatible config | Shares the OpenCode adapter family. |
| VS Code Copilot | `vscode-copilot` | `<VS Code User>/prompts/gentle-ai.instructions.md`, `~/.copilot/skills/`, `<VS Code User>/mcp.json` | No review lifecycle. |
| Codex | `codex` | `~/.codex/AGENTS.md` core plus on-demand modules in `~/.codex/gentle-ai/orchestrator/` (default at global scope), TOML MCP, hooks | Modular layout is the default here. |
| Cursor | `cursor` | `gentle-ai.mdc` rule with `alwaysApply: true`, `~/.cursor/agents/jd-*`, MCP | Judgment Day agents only; no `review-*` agents. |
| Gemini CLI | `gemini-cli` | Modules under `~/.gemini/gentle-ai/NN-<section>.md` imported from `GEMINI.md` | Import-based. |
| Antigravity | `antigravity` | Rule files `~/.gemini/config/rules/gentle-ai-NN-*.md`, split to fit a 24,000-byte per-file limit and a 20,000-token shared budget (at most 54,000 bytes always on) | Size-capped; the rest is on demand. |
| Kimi, Qwen, Kiro, Windsurf, Trae, OpenClaw, Hermes, GitHub Copilot CLI | various | Instructions, skills, MCP in each native format | See `docs/agents.md`. |
| Conductor | `conductor` | Nothing | Detection and catalog only. |
| Pi | `pi` | npm packages and a few policy files; **no system prompt** | Runtime owned by `gentle-pi`; see section 5.3. |

The review lifecycle is available only on Claude Code, Codex, OpenCode and Pi (`docs/review-integration.md:47`).

## 3. Managed components

Paths are for Claude Code unless stated. "Local" means observed on this machine.

### 3.1 Persona

Purpose: conversational tone and language rules ("Gentleman" or "neutral"; `custom` opts out of management). On Claude Code it lands in two places: a short marker block `gentle-ai:persona` in `CLAUDE.md` (local: lines 33-65, 2.2 KB), and an output-style file `~/.claude/output-styles/gentleman.md` (99 lines, 7.1 KB) activated by the overlay `"outputStyle": "Gentleman"` in `settings.json` (`internal/components/persona/inject.go:77-81`). Agents without output styles receive the full persona text in their prompt file (`internal/assets/generic/persona-gentleman.md`, 5.2 KB). On Pi it is only a `persona.json` selection file read by `gentle-pi`. The choice is stored as `persona` in `state.json` and survives sync.

### 3.2 Engram protocol

Purpose: tell the agent when to read and write persistent memory. Lands as marker block `gentle-ai:engram-protocol` (local: lines 67-107, 2.6 KB). The block is short because it states that the full protocol "is delivered every session by the Engram MCP server instructions and the SessionStart hook". The repository also embeds a longer `internal/assets/engram/protocol.md` (220 lines, 16 KB); which agents receive the long form was not verified. The component also installs the `engram` binary and registers its MCP server (section 5.1). Activated by the `engram` component, present in every preset including `minimal`.

### 3.3 CodeGraph guidance

Purpose: make the agent use the CodeGraph code-intelligence index before broad file searches, and lazily initialize it. Lands as marker block `gentle-ai:codegraph-guidance` (local: lines 1-31, 4.3 KB). CodeGraph is an opt-in "community tool", not a component and not in any preset (`docs/components.md:101-107`); it is recorded under `community_tools` in `state.json`. Selecting it installs the upstream CLI, wires its MCP server per agent, and adds the guidance block.

### 3.4 Orchestrator

Purpose: the delegation and workflow contract for the parent agent: when to work inline versus delegate, lossless relaying of blocking prompts, allowed edit surfaces for writers, verification gates, and the full review execution contract. Lands as marker block `gentle-ai:orchestrator` (local: lines 109-481, 373 lines, 48.9 KB). It is rendered from a per-agent `internal/assets/<agent>/orchestrator.md` (Claude: 99 lines, 11.8 KB) expanded with shared sections from `internal/assets/skills/_shared/odd-orchestrator-sections.md` (224 lines, 27.7 KB) and a rendered review contract (`internal/components/agentguidance/orchestrator.go:31, 190-330`). It is always installed with routing guidance, independent of optional components. An opt-in pilot, `gentle-ai install --claude-orchestrator-modules`, splits it into an always-loaded core plus on-demand modules under `~/.claude/gentle-ai/orchestrator/` (`docs/rollback.md:105-123`); that layout is already the default for Codex.

### 3.5 Agent routing (ODD)

Purpose: the ODD protocol itself: authorize, explore, resolve uncertainty, classify task size, track, implement, close; the high-risk item list; delegation triggers; the test-first policy; and delivery strategy. Lands as marker block `gentle-ai:agent-routing` (local: lines 483-587, 105 lines, 31.4 KB). A nested block `gentle-ai:remote-authorization` (local: lines 577-586) sits inside it and forbids remote execution or reuse of ambient SSH or credentials without explicit authorization. Per `docs/components.md:22`, ODD "is shared routing guidance, not a separate component to install"; it is installed unconditionally for every managed agent except Pi.

### 3.6 Skills

Purpose: a curated set of `SKILL.md` folders embedded in the binary. Lands in `~/.claude/skills/<name>/` plus shared reference files in `~/.claude/skills/_shared/` (local: 9 files, about 59 KB, including `verify-method.md`, `provider-defect-report.md` and two review-ledger contracts). Skills embedded in the repo (`internal/assets/skills/`): `branch-pr`, `chained-pr`, `cognitive-doc-design`, `comment-writer`, `gentle-ai-bench`, `go-testing`, `hermes-ephemeral-delegation`, `issue-creation`, `judgment-day`, `rdd-defect-workflow`, `skill-creator`, `skill-improver`, `skill-registry`, `systemic-issue-triage`, `work-unit-commits`. Selection is by preset or `--skills`. Activation is by the host agent's own skill discovery, assisted by the skill registry: `gentle-ai skill-registry refresh` writes a project-local index (`.atl/skill-registry.md`) of names, descriptions and exact paths, which the orchestrator uses to pass exact skill paths to sub-agents (`docs/skill-registry.md`).

### 3.7 Sub-agents

Purpose: named roles the host agent can spawn. On Claude Code: `jd-judge-a`, `jd-judge-b`, `jd-fix-agent` (the "Judgment Day" dual blind review skill) and `review-risk`, `review-resilience`, `review-readability`, `review-reliability`, `review-refuter` (the review lenses). Lands in `~/.claude/agents/` (local: 8 files, 7.4-11.2 KB each, about 79 KB in total), tracked by the ownership ledger. Model per role is stored in `state.json` (`claude_phase_assignments`). Cursor and Antigravity get only the `jd-*` agents.

### 3.8 Permissions

Purpose: default deny rules for sensitive paths (`~/.ssh/*`, `**/.env*`, `**/*.pem`, `~/.aws/credentials`, and others) and, for OpenCode/Kilo, "ask" rules for destructive or remote commands. Lands as a `permissions` overlay in `~/.claude/settings.json` or the OpenCode settings. Applies only to Claude Code and OpenCode/Kilo (`docs/components.md:18`). On Claude Code the deny list is seeded only when the key is absent; an existing list, even empty, is preserved (`docs/components.md:26-41`). Excluded from default sync; opt in with `--include-permissions`.

### 3.9 Hooks

Purpose: run gentle-ai at agent lifecycle events. Installed independently of optional components (`internal/components/agenthooks/claude.go:10-56`). Verified locally in `C:/Users/QuBit/.claude/settings.json`:

| Event | Command | Timeout |
| --- | --- | --- |
| `SessionStart` (matcher `startup\|resume\|clear\|compact`) | `gentle-ai review stop-hook --agent claude-code` | 30 s |
| `Stop` | `gentle-ai review stop-hook --agent claude-code` | 60 s |
| `Stop`, `SubagentStop` | `gentle-ai telemetry runtime claude --json` | 5 s (async in the source) |
| `UserPromptSubmit` | PowerShell wrapper around `gentle-ai skill-registry refresh --quiet --no-gitignore --cwd <project>` | none set |

Other hooks in that file belong to other tools and are not gentle-ai's.

### 3.10 Theme

Purpose: visual polish. On Claude Code it writes `~/.claude/themes/gentleman.json` and `gentleman-cute.json` and can set `"theme": "gentleman"` (`internal/components/theme/inject.go:19-60`); OpenCode gets equivalent themes and a logo plugin. Recorded as `claude-theme` and `opencode-gentle-logo` in `state.json`. Global scope only; excluded from default sync. Locally the active theme is a different custom theme, so the overlay is not in effect here.

### 3.11 Review assets

Purpose: everything the review lifecycle needs on the agent side: the review execution contract embedded in the orchestrator block, the reviewer sub-agents, the hooks, and shared contract files. Rendered per agent by `internal/components/reviewassets/`. Version-bound to the binary. See section 4.

### 3.12 Context7, GGA, telemetry

- **Context7**: MCP server for library documentation. Added when absent; an existing entry is migrated only if it exactly matches a known released default (`docs/components.md:66-70`).
- **GGA** ("Gentleman Guardian Angel"): a separate provider-switcher binary installed globally; gentle-ai writes a shell-sourced config but never evaluates it (`docs/components.md:78-97`).
- **Telemetry**: anonymous, opt-out, enabled by default. `gentle-ai telemetry status` here reports `enabled (source: default)` and a hosted collector endpoint. It sends install/heartbeat events and runtime aggregates (model, effort, token counts, durations per agent class) from the Stop and SubagentStop hooks (`docs/telemetry.md`). Opt out with `gentle-ai telemetry disable` or `DO_NOT_TRACK=1`.

### 3.13 State directory

Local structure of `C:/Users/QuBit/.gentle-ai/` (contents not reproduced):

| Entry | Content |
| --- | --- |
| `state.json` (+ `.lock`) | `installed_agents`, `installed_binary_version`, `managed_asset_digest`, `components`, `preset`, `community_tools`, `claude_phase_assignments`, `persona`, `rdd_mode`, `rdd_mode_recorded_at`, `last_update_check`, `last_synced_at`. About 1 KB. |
| `backups/<timestamp>/` | `manifest.json` and `snapshot.tar.gz`; 5 kept. |
| `review-contexts/v1/` | 86 JSON files named `rctx1_<sha256>.json`; 392 KB. |
| `review-stop-hook/v1/` | 2,730 JSON files named `<session-id>.json`; 4.0 MB. |
| `telemetry.json` (+ `.lock`) | Opt-out policy and install identifier. |
| `pi-codegraph.json` | 102 KB; Pi CodeGraph overlay state. |
| `state.json.before-sdd-removal` | A pre-migration copy; origin (tool or user) not verified. |

## 4. Review subsystem (RDD) overview

Another researcher covers the methodology; this section covers only the surface.

### 4.1 Concept

"Receipt-Driven Development" reviews one immutable change candidate per transaction. The Go binary owns the candidate snapshot, risk assessment, lens selection, admission of reviewer results, the correction boundary and the terminal state. Agents only transport provider-issued commands and opaque results; "no runtime adapter decides review or delivery" (`docs/review-integration.md:8`). A review result never authorizes commit, push, PR or release.

### 4.2 Commands

From `gentle-ai --help` and `gentle-ai review --help`:

| Group | Commands |
| --- | --- |
| Switch | `review mode enable\|disable\|status [--scope global\|clone]` |
| Entry | `review assess`, `review status --contract gentle-ai.review-integration/v2 --next-transition`, `review start`, `review capabilities` |
| Capture | `review capture-result`, `capture-refuter`, `capture-correction-plan`, `capture-validation`, `capture-unachievable`, `lens-context`, `inspect-candidate` |
| Close | `review acknowledge-approved` |
| Recovery and maintenance | `review repair --preflight`, `invalidate`, `abandon`, `recover`, `reclaim`, `store-reset`, `inspect-authority`, `reopen-results` |
| Informational | `review validate --gate <post-apply\|pre-commit\|pre-push\|pre-pr\|release>`, `review schema` |
| Runtime plumbing | `review stop-hook`, `review opencode-transport` |
| Legacy v1 (read-only) | `review-start`, `review-step`, `review-resume`, `review-bundle-export`, `review-bundle-import`, `review-validate` |

`gentle-ai review capabilities` here reports schema `capabilities/v2.6` for contract `gentle-ai.review-integration/v2`.

### 4.3 Lifecycle

1. `review assess` classifies the candidate as `passive`, `medium` or `high` and returns `review_due`. The agent may raise (never lower) the tier with `--escalate-item <1-6> --escalate-reason`.
2. A selectorless `review status ... --next-transition` preflights the current worktree and returns one exact `review start` invocation.
3. `review start` freezes the candidate, bound to a lineage, worktree and target. It may first return a typed consent envelope the agent must relay to the user without rewording.
4. Lenses run: up to four ("4R": risk, resilience, readability, reliability). The agent can name the lenses with `--lenses` and `--lenses-reason`; the tier default is one lens for `medium` and four for `high` (`docs/review-integration.md:123-131`).
5. Severe findings go to a read-only refuter. At most one bounded correction is allowed, followed by a targeted validation.
6. An approved final capture returns `review.acknowledge-approved`; only that exact call "burns" the authority and ends the transaction.
7. Every command the agent runs is taken verbatim from the previous command's `next_transition`.

### 4.4 State on disk

| Location | Content | Evidence |
| --- | --- | --- |
| `<git-common-dir>/gentle-ai/review-transactions/` | Per-repository transaction authority (`v2/`, `terminal-consumption/v1/`, `LOCK`) | `internal/reviewtransaction/authority_repair.go:769`; observed in a local repository's `.git/gentle-ai/` |
| `<git-common-dir>/gentle-ai/candidate-views/`, `REVIEW-MAINTENANCE.lock` | Frozen candidate views and a maintenance lock | Observed locally |
| `<git-common-dir>/gentle-ai/review-mode/rar-authority/v1` | Clone-local mode switch | `internal/reviewtransaction/rdd_mode.go:811-831` |
| `~/.gentle-ai/review-contexts/v1/<handle>.json` | Repository-context handles | `internal/reviewtransaction/repository_locator.go:687` |
| `~/.gentle-ai/review-stop-hook/v1/<session-id>.json` | Per-session baseline and last-reminded candidate | `internal/cli/review_stop_hook.go:326-328` |
| `~/.gentle-ai/review-context.key` | 32-byte key sealing OpenCode handles (documented; not present in the local listing) | `docs/review-integration.md:56` |
| `~/.gentle-ai/state.json` `rdd_mode` | Global switch | Local |

### 4.5 The stop hook

Verified in `internal/cli/review_stop_hook.go:20-110`.

- One command serves two Claude Code events and reads the hook JSON payload from stdin (capped at 1 MiB).
- On `SessionStart` it records the repository's current unreviewed-candidate identity as the session baseline and prints nothing.
- On `Stop` it prints one JSON object (`schema`, `decision`, `reason`) only when review mode is on and the repository holds a candidate the session did not start with. The reason routes the agent to the selectorless STATUS preflight. A repeat Stop for the same candidate stays silent.
- It never starts a review. Only `--agent claude-code` is accepted.

### 4.6 Mode switch

`gentle-ai review mode status --global-only` here reports "receipt-driven development: on (decided by global)". The mode is on by default; any explicit off (global or clone-local) wins; a repository can disable review for one clone but can never require it (`gentle-ai review mode --help`).

## 5. Extension points and coupling

### 5.1 Engram

- **Binary**: the `engram` component downloads or installs the Engram executable (`internal/components/engram/download.go`, `install.go`); `GENTLE_AI_ENGRAM_BIN` pins one instead.
- **MCP**: the server entry is `engram mcp --tools=agent`, written in each agent's MCP format (`internal/components/engram/inject.go:93-150`). On Claude Code it lives in `~/.claude.json`, and `gentle-ai doctor` confirms it answers the MCP initialize handshake.
- **Prompt**: the `engram-protocol` block.
- **Workflow coupling**: ODD mirrors each feature document to Engram under topic `odd/<feature>/tasks` and resumes with `mem_context`, `mem_search`, `mem_get_observation` (routing block). This couples the workflow text to Engram tool names.
- **On Pi**: Engram is provided by the `gentle-engram` npm package as native Pi tools, not MCP; gentle-ai never adds an `engram` server to Pi's `mcp.json` (`docs/pi.md:40`).
- Not verified: an `engram@engram` Claude Code plugin is enabled locally; whether gentle-ai or the user enabled it was not determined.

### 5.2 CodeGraph

- gentle-ai installs the upstream CodeGraph CLI and wires its MCP server per agent; existing user wiring is preserved (`docs/components.md:101-125`).
- `gentle-ai codegraph init --cwd <project-root>` is a thin wrapper: it validates that the target is a Git root, runs initialization and appends `.codegraph/` to the worktree's `info/exclude`. "Other CodeGraph commands are not forwarded" (`gentle-ai codegraph --help`).
- The guidance block instructs the agent to use the upstream CLI or MCP tool for queries. Index freshness is the upstream tool's concern (`docs/pi.md:54-61`).

### 5.3 Pi and gentle-pi (Gentle Shell)

Verified in `docs/pi.md`, `internal/agents/pi/adapter.go` and `docs/pi-provider-routing.md`.

- `gentle-ai install --agent pi` runs `pi install npm:gentle-pi`, `npm:gentle-engram`, `npm:pi-web-access`, `npm:pi-btw`. It does not install Pi.
- gentle-ai writes **no Pi system prompt**; it removes prompt blocks that older versions wrote. The Pi adapter's `SkillsDir`, `OutputStyleDir`, `CommandsDir` and `SubAgentsDir` all return an empty string (`adapter.go:388-422`).
- What it does manage for Pi: package entries in Pi's `settings.json` (adding its stack, pruning retired packages such as `pi-mcp-adapter` and `pi-subagents`), `persona.json` and `background-subagents.json` in gentle-pi's config folder (`~/.pi/gentle-ai/` by default), the CodeGraph entry in Pi's `mcp.json`, and CodeGraph overlays for Pi child agents.
- `gentle-pi` owns "runtime prompts, persona, model assignments, delegation, and ODD behavior" (`docs/pi.md:8`). "Installing or syncing Gentle AI alone does not establish behavior parity with that package."
- **Direction of dependency is two-way.** Gentle Shell pins a gentle-ai version and runs `gentle-ai install --agent pi --scope global` to provision its isolated home `~/.gentle-shell/agent` (`docs/pi.md:71`). gentle-pi calls back into the Go binary for review (`gentle-ai review ...`), telemetry (`gentle-ai telemetry runtime send`) and the skill registry.
- **Review contract transport**: the review execution contract reaches Pi "through the provider bundle and mirrored by Gentle Shell" (`docs/pi.md:67`). The bundle is a release artifact `gentle-ai-review-provider-contract-<semver>.tar.gz` (`contracts/review-provider-contract/CONTRACT_SEMVER` = 1.6.0). Go reads review-role model assignments from `~/.pi/gentle-ai/models.json` and passes them as `--model` / `--thinking` arguments.
- Local observation: `~/.pi/agent/gentle-ai/` (`managed-assets.json`, `support/`) and `~/.pi/gentle-ai/agent-status/` exist; which package writes them was not verified. The `gentle-pi` source was not read for this reference.

### 5.4 Other extension points

| Point | How |
| --- | --- |
| Add an agent | Implement `Adapter` in `internal/agents/<agent>/` and register it; components need no changes if the strategies fit. |
| Add a skill | Any `SKILL.md` folder in a scanned root is indexed by `skill-registry refresh`; project skills win over global ones (`docs/skill-registry.md:36-51`). |
| User-owned prompt text | Anything outside the markers in the prompt file survives sync. The local `CLAUDE.md` has 63 user-owned lines after the last marker. |
| Persona opt-out | `--persona custom` leaves persona unmanaged. |
| Review opt-out | `gentle-ai review mode disable`. |
| Machine-readable contracts | JSON schemas under `contracts/review-integration/v1`, `v2` and `contracts/telemetry`. |

Not offered (inferred from the CLI surface): there is no plugin API for third-party components, and `sync` cannot select a subset of components other than the two opt-ins.

## 6. Observed costs and weaknesses

Each item states its evidence. Token figures are estimates at 4 characters per token.

### 6.1 Always-loaded instruction size

Measured on `C:/Users/QuBit/.claude/CLAUDE.md`:

| Block | Lines | Bytes | Approx. tokens |
| --- | --- | --- | --- |
| `codegraph-guidance` | 31 | 4,349 | 1,100 |
| `persona` | 33 | 2,176 | 550 |
| `engram-protocol` | 41 | 2,635 | 650 |
| `orchestrator` | 373 | 48,878 | 12,200 |
| `agent-routing` (incl. `remote-authorization`) | 105 | 31,383 | 7,800 |
| **Managed total (lines 1-587)** | **587** | **89,429** | **about 22,000** |

- The output style adds another 7.1 KB to the system prompt.
- The orchestrator block opens with "Bind this to the Claude Code orchestrator rule only. Do NOT apply it to delegated workers", but it lives in the global `CLAUDE.md`, which every sub-agent also loads. This was observed directly: the sub-agent that produced this reference received the full block. The cost is therefore paid per sub-agent as well.
- A large share of the orchestrator block is the review execution contract (lifecycle, stop-reason table, cross-repository rules), loaded even in sessions that never run a review.
- The project itself treats size as a problem: Antigravity guidance is split to fit hard limits, Codex uses a core-plus-modules layout by default, and Claude Code has an opt-in modular pilot (`docs/agents.md:42`, `docs/rollback.md:105-131`).

### 6.2 Ceremony for small changes

- The routing text has an explicit "small path" with no artifacts. Even so, every code change is instructed to end with a `Risk:` line, and with review mode on, to run `gentle-ai review assess` after each source-mutating implementation (orchestrator block, "Entry rule").
- The Stop hook runs the Go binary at the end of every turn with a 60-second timeout, and the `UserPromptSubmit` hook starts PowerShell plus the binary on every prompt with no timeout configured (local `settings.json`). The latency of these hooks was not measured.
- The agent must relay consent envelopes verbatim and run provider-issued tokens unchanged; the instructions needed to make a language model do this reliably are a large part of the 22,000 tokens (opinion, based on the block contents).

### 6.3 Per-agent duplication

- 12 separate `orchestrator.md` variants, 11.8-19.4 KB each (`internal/assets/*/orchestrator.md`), plus shared sections expanded at render time.
- Several test files exist only to keep the variants aligned: `orchestrator_drift_ratchet_test.go`, `skill_text_parity_test.go`, `language_contract_test.go` (`internal/assets/`).
- Six prompt strategies and five MCP strategies (section 2.2).
- A machine with several agents holds one copy of the guidance per agent; four agents are managed here.

### 6.4 Features that exist for one agent only

| Feature | Where it exists |
| --- | --- |
| Review Stop/SessionStart hook | Claude Code only (`review_stop_hook.go`: "only claude-code is accepted today") |
| Review lifecycle | Claude Code, Codex, OpenCode, Pi |
| `review-*` reviewer sub-agents | Not installed for Cursor or Antigravity (`docs/agents.md:41-44`) |
| Output styles | Claude Code (Kimi has its own module variant) |
| Themes | Claude Code and OpenCode |
| Permissions overlay | Claude Code and OpenCode/Kilo |
| Background sub-agent policy | OpenCode and Pi |
| System prompt | Every managed agent except Pi |

### 6.5 State growth and housekeeping

- `~/.gentle-ai/review-stop-hook/v1/` holds 2,730 per-session files (4.0 MB); the directory was created in mid-September 2026, so that is about two months of sessions. No pruning was seen in `review_stop_hook.go`; whether another command prunes them was not verified.
- `~/.gentle-ai/review-contexts/v1/` holds 86 files; the same caveat applies.
- Each reviewed repository gains a `gentle-ai/` directory inside its Git common directory.

### 6.6 Other weaknesses

- **Telemetry is opt-out** and the runtime hooks send model and token aggregates (section 3.12).
- **Rollback is not concurrency-safe**: an edit made while install or sync runs can be overwritten (`docs/rollback.md:91-98`).
- **Uninstall has no automatic rollback** (`docs/rollback.md:113`).
- **Legacy stripping is heuristic** (section 2.3).
- **Maintainer-oriented skills ship to users**: `gentle-ai-bench` and `systemic-issue-triage`, which concern the gentle-ai repository's own benchmark and issue triage, are in the catalog with priority `p0` (`internal/catalog/skills.go:28, 41`) and are installed in `~/.claude/skills/` here.
- **Doc/version drift**: docs on `main` point to "v4.0.0 docs" as the latest release while the latest release is v4.6.0; `docs/agents.md` describes the skill-registry hook as a "startup hook" while on Claude Code it is installed under `UserPromptSubmit` (`internal/components/agenthooks/skill_registry.go:85-89`).
- **Scale of the tool itself**: about 531,000 lines of Go to install text files and run a review protocol (measured; whether this is disproportionate is an opinion).
- **Two packages for Pi** with a circular version relationship (section 5.3).

## 7. For a smaller single-package alternative on Pi

Statements marked "Opinion" are judgements, not findings.

### Worth keeping

- **Marker-delimited managed blocks with strict "outside is untouched" semantics**, including orphan-marker repair and duplicate removal (`filemerge/section.go`). Small, well-tested idea.
- **Hash ledger for whole owned files**: never overwrite a file whose bytes differ from what was installed; report it instead.
- **Snapshot before write, dedup, keep N, restore command.** The manifest's `existed=false` handling makes "undo a created file" work.
- **Atomic writes with no-op on equal bytes**, which makes sync idempotent and reportable ("changed files" list).
- **`--dry-run` and a read-only `doctor`.**
- **State file as the single record of what is managed**, so sync never touches unselected tools.
- **A user-owned kill switch for review** where any "off" wins and a repository cannot force review on.
- **The small/large task test** ("could someone resume from the request and `git diff` alone?") and the six-item high-risk list are compact and reusable ideas from the routing text. (Opinion.)
- **Skill registry as an index of exact paths** handed to sub-agents instead of letting them rediscover skills.

### Worth dropping

- **The adapter matrix.** A Pi-only package needs none of the 18 adapters, 6 prompt strategies or 5 MCP strategies.
- **The global always-loaded monolith.** Pi extensions can inject context per event and per role, so parent-only rules need not reach sub-agents. (Opinion; depends on Pi's extension API, which this research did not examine.)
- **Loading the full review contract in every session.** Load it only when a review starts. (Opinion.)
- **A separate Go binary plus an npm package with mutual version pinning.** A single package removes the provider-contract bundle, the mirrored prompt text and the "assets do not match binary" failure mode. (Opinion.)
- **Opt-out telemetry**, legacy v1 compatibility commands, retired-workflow migration code, and maintainer-only skills in the default set.
- **Per-turn shell hooks** that spawn a process; in-process Pi event handlers avoid the process start. (Opinion.)

### Open questions

1. Is a native review engine with frozen candidates and burnable authority needed at all, or is a simpler "assess risk, optionally run N read-only reviewers on a diff" enough for a single-user tool?
2. Where should review state live, and who prunes it? gentle-ai splits it between the Git common directory and the home directory and leaves per-session files behind.
3. How much of the ODD text is load-bearing? No measurement exists here of which rules change agent behaviour; the `bench/` journeys in the repository may hold evidence and were not analysed.
4. Should memory (Engram) and code intelligence (CodeGraph) be hard dependencies of the workflow text, or optional capabilities the text adapts to? In gentle-ai the ODD protocol names Engram tools directly.
5. Which prompt assets, if any, will be reused verbatim? MIT allows it with attribution; the trademark policy requires a distinct name and no implied affiliation.
6. What does `gentle-pi` already do on Pi (prompt assembly, sub-agents, ask-user tool, todo tool)? Its source was out of scope here and is the closest prior art for a Pi package.

## 8. Not verified

- The `gentle-pi` / Gentle Shell source and its runtime behaviour on Pi.
- Contents of backup archives, review-context files, stop-hook records and Pi state files (structure only).
- Actual tokenizer counts; figures use a 4-characters-per-token estimate.
- Installed prompt sizes for OpenCode, VS Code Copilot and Pi on this machine (only Claude Code was measured).
- Hook latency.
- Whether per-session stop-hook records and review-context files are ever pruned.
- Which agents receive the long form of the Engram protocol asset.
- Who enabled the local `engram@engram` Claude Code plugin and who wrote `state.json.before-sdd-removal`.
- Exact equivalence between `main` at `e3f52bf` and the 4.6.0 binary.
- `AI_POLICY.md`, `CONTRIBUTING.md`, `PRD.md` and most of `docs/usage.md`, `docs/telemetry.md` and `docs/review-integration.md` beyond the cited lines.
- Commit and contributor totals are derived from API pagination and are approximate.
