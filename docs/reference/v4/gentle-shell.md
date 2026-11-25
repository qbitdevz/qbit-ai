# gentle-shell / gentle-pi — prior-art reference

Researched 2026-11-20 against the installed npm package `gentle-pi@4.9.0`, a shallow clone of the public repository (commit `04d0a1d`, 2026-11-21), and the files it created on this machine. Nothing was built, installed, or executed except `gentle-shell --help`.

## Summary

1. **What:** `gentle-pi` is an MIT-licensed **Pi package** (extensions, skills, themes, one prompt template) plus a launcher, `gentle-shell`, that starts the unmodified Pi CLI with that package loaded. It is not a fork of Pi.
2. **Repository:** <https://github.com/Gentleman-Programming/gentle-shell> — TypeScript, about 146k lines of source and 240k lines of tests, weekly releases, 2.9k stars, 363 open issues.
3. **Pi relationship:** Pi is an *optional peer dependency* (`@earendil-works/pi-coding-agent >=1.2.0`); the launcher refuses Pi older than 1.2.0. The copy installed here runs Pi 1.6.0.
4. **Layering:** almost everything is done through Pi's extension API (34 extension entry files, hooks on about 30 Pi events), not through instruction files.
5. **Orchestrator text:** the equivalent of Claude Code's `CLAUDE.md` orchestrator block is `assets/orchestrator.md` (9 KB core), appended to the system prompt on every `before_agent_start`, with eleven more files loaded lazily by path.
6. **Home model:** `"home": "link"` makes gentle-shell use the user's own Pi home (`~/.pi/agent`) instead of its isolated `~/.gentle-shell/agent`. On this machine every gentle-shell session therefore runs against `~/.pi/agent`.
7. **Instruction files:** in link mode Pi itself loads `~/.pi/agent/AGENTS.md`; gentle-pi only strips specific `<!-- gentle-ai:NAME -->` managed blocks. **The "Working Agreement" section is loaded**, by the primary session and by subagents.
8. **Subagents:** Markdown files with YAML frontmatter in `<agent home>/agents/`, run as child `pi --mode rpc` processes through `subagent_*` tools; launches of the worker and verifier are gated by code, not only by prompt.
9. **gentle-ai and Engram:** a package-local Go binary (`gentle-ai` v4.6.0, 29 MB) owns review (RDD) state; Engram memory is a separate Pi package (`gentle-engram`).
10. **Main costs:** very large surface, dependence on Pi internals, a Go toolchain build at install time on Windows, a large always-on prompt, and locally edited agent files that silently stop receiving updates (observed here).

Legend: **[V]** verified in source or on disk; **[I]** inferred; **[U]** could not be confirmed.

## 1. Identity, license, size, maturity

| Item | Value | Evidence |
| --- | --- | --- |
| npm package | `gentle-pi` 4.9.0, binary `gentle-shell` | `package.json:2-9` [V] |
| Repository | `github.com/Gentleman-Programming/gentle-shell` (not a GitHub fork) | `package.json:23-26`; `gh repo view` [V] |
| License | **MIT** (SPDX `MIT`) | `LICENSE`; GitHub license API [V] |
| Copyright line | "Copyright (c) 2025 Mario Zechner" (Pi's author) | `LICENSE:3` [V] |
| Trademark | "gentle-shell" and "gentle-pi" names and logos claimed by Alan Buscaglia; forks must use distinct names | repo `TRADEMARKS.md` [V] |
| Language | TypeScript (18.5 MB), JavaScript (2.8 MB), run with Node type stripping, no build step for extensions | `gh repo view`; `package.json` `engines.node: ^22.19.0 \|\| >=23.6.0` [V] |
| Size | 1,822 tracked files; about 146k lines in `lib/ extensions/ bin/ scripts/ runtime/`; about 240k lines in `tests/` (715 files) | shallow clone [V] |
| Largest files | `extensions/gentle-ai.ts` 13,957 lines; `extensions/gentle-shell.ts` 3,857; `extensions/gentle-agents.ts` 3,691 | installed package [V] |
| Activity | created 2026-05-10; releases v4.3.0 (Oct 16) to v4.9.0 (Nov 18), roughly weekly; last push the day of this research | `gh api releases` [V] |
| Popularity | 2,859 stars, 299 forks, 363 open issues of 1,875 total | `gh repo view`, search API [V] |
| Contributors | top entries: `badlogic` 3,104, `Alan-TheGentleman` 1,841, `decode2` 442 | contributors API [V] |

The LICENSE copyright line and the top contributor both point to Pi's author. The trademark file says the policy "does not alter the project's existing copyright notice for Mario Zechner". Why Pi's author leads the commit count was not confirmed [U]; the repository contains no Pi source tree (no `packages/`), so the shipped code is a package on top of Pi, not a copy of Pi [V].

### Relationship to Pi

- **Package, plus wrapper launcher.** `package.json` carries a `pi` manifest (`extensions: ./extensions`, `themes`, `prompts`, `skills`), the format Pi's package manager loads [V]. Plain `pi` with `npm:gentle-pi` in `settings.json` `packages` loads the same code without the launcher (this machine's `~/.pi/agent/settings.json` declares `npm:gentle-pi@4.9.0`) [V].
- **Pi version:** `peerDependencies` `@earendil-works/pi-coding-agent >=1.2.0`, optional; `MIN_PI_VERSION = "1.2.0"` (`lib/gentle-shell-launcher.ts:553`) [V]. The repository lockfile resolves Pi 1.5.2 (`pnpm-lock.yaml:21-23`) [V]. No exact Pi pin exists for the npm install path; the bundled installer ships a "verified lockfile" Pi (the bundled prefix here is named `4.9.0-1.5.2`) [V/I].
- **Which Pi runs:** `resolvePiRuntime` (`lib/gentle-shell-launcher.ts:529-541`) picks `GENTLE_SHELL_PI`, then the Pi adjacent to the package (`node_modules/@earendil-works/pi-coding-agent`, 1.6.0 here), then `pi` on `PATH` [V].
- **One hard dependency:** `@heyhuynhgiabuu/pi-pretty` 0.6.27 (tool output rendering) [V].

## 2. How it layers on Pi

| Pi mechanism | Use | Evidence |
| --- | --- | --- |
| Extensions | 34 entry files in `extensions/` (plus `extensions/history/`). Register tools, slash commands, UI, and hooks on about 30 events (`before_agent_start` ×10, `session_start` ×25, `tool_call` ×6, `agent_end`, `turn_end`, compaction and tree events) | `extensions/*.ts` [V] |
| System prompt | No `SYSTEM.md`. Text is appended through `event.systemPromptOptions.appendSystemPrompt` in `before_agent_start`, because one provider bridge drops handler-returned replacement prompts | `lib/append-system-prompt.ts:1-21`; `extensions/gentle-ai.ts:13172` [V] |
| Context files (`AGENTS.md`) | Not written by gentle-pi. It *filters* what Pi loaded: removes managed blocks `orchestrator`, `sdd-orchestrator`, `sdd-model-assignments`, `agent-routing`, `engram-protocol` | `lib/child-context-files.ts:13-29,57` [V] |
| `APPEND_SYSTEM.md` | Not used any more. A comment records that gentle-ai "stopped writing a runtime-specific review execution contract into Pi's generated APPEND_SYSTEM composition on 2026-08-01" | `extensions/gentle-ai.ts:1529-1536` [V] |
| Skills | 16 skill folders (`branch-pr`, `chained-pr`, `judgment-day`, `skill-registry`, `work-unit-commits`, `gentle-ui-design`, `tui-design`, …). A `skill-registry` extension maintains `.atl/skill-registry.md` per project so the parent passes exact `SKILL.md` paths to children | `skills/`; `extensions/skill-registry.ts:26-30` [V] |
| Prompt templates | One: `prompts/skill-creation.md` | [V] |
| Themes | `Gentle`, `Gentleman-Cute`, `Gentleman-Sexy` | `themes/` [V] |
| Settings | Launcher never edits the linked home's `settings.json`; the extension asks once before adding `"-builtin:codemode"` (it replaces Pi's builtin codemode renderer) | `README.md:634`; help text [V] |
| Subagents | Own implementation (`extensions/gentle-agents.ts`, `lib/agents-*.ts`), not Pi's builtin | section 4 [V] |
| MCP | Uses Pi's own MCP (`pi-mcp` ships with Pi 1.6.0; `mcp.json` in the agent home); gentle-pi adds only a status surface and forwards `gentle-shell mcp …` to Pi | `docs/mcp-status.md`; help text [V] |
| Packages | Companion packages are installed by `gentle-shell setup`, which runs the package-local `gentle-ai install --agent pi --scope global` | help text [V] |

Tools registered (verified by name in source): `subagent_run`, `subagent_continue`, `subagent_status`, `subagent_result`, `subagent_list_agents`, `subagent_list_tasks`, `subagent_reply`, `subagent_cancel`, `subagent_send_message`, `subagent_parent_message` (child side), `orchestrator_session_id`, `orchestrator_list`, `orchestrator_consult`, `orchestrator_send_message`, `gentle_odd_phase`, `gentle_review`, `gentle_review_scope`, `gentle_review_capture`, `gentle_review_capture_group`, `gentle_review_run`, `ask_user_question`, `ask_user_choice`, `codegraph`, `bash_background`, `monitor`, `job_list`, `job_stop`, `session_worktree_register`, a todo tool, `gentle_guide`, `gentle_design`.

Slash commands include `/gentle:profiles`, `/gentle:rdd`, `/gentle:review-mode`, `/gentle:yolo`, `/gentle:mode`, `/gentle:persona`, `/gentle:background-subagents`, `/gentle:customize`, `/gentle:doctor`, `/gentle:status`, `/gentle:telemetry`, `/gentle:tower`, `/gentle:scratch`, `/skill-registry:refresh`.

## 3. Home directory model

### Two homes and what "link" means

`gentle-shell` resolves one **agent home** and exports it to Pi as `PI_CODING_AGENT_DIR` (`lib/gentle-shell-launcher.ts:1151-1157`) [V]:

| Mode | Agent home | gentle-pi config home | Selected by |
| --- | --- | --- | --- |
| `isolated` (default) | `~/.gentle-shell/agent` (`GENTLE_SHELL_HOME`) | `~/.gentle-shell/gentle-ai`, copied once from `~/.pi/gentle-ai` | no flag, or `--isolated` |
| `link` | the user's Pi home: `GENTLE_SHELL_USER_PI_HOME`, else `PI_CODING_AGENT_DIR`, else `~/.pi/agent` | shared `~/.pi/gentle-ai` | `--link`, or `gentle-shell home link` |
| `path` | `--home <dir>` | shared `~/.pi/gentle-ai` | `--home`, or `gentle-shell home <path>` |

Precedence: explicit flag, then the persisted choice, then isolated (`resolveHome`, `lib/gentle-shell-launcher.ts:358-372`) [V].

`~/.gentle-shell/config.json` stores the persisted choice as a flat `{ "home": "link" | "isolated" | "<path>" }` (`lib/gentle-shell-launcher.ts:398-421`). **`"home": "link"` on this machine means every `gentle-shell` launch without a home flag uses `~/.pi/agent`**: same sign-ins, models, sessions, packages, `AGENTS.md`, agents, and `subagents.json` as plain `pi` [V]. The launcher also sets `GENTLE_PI_AGENT_HOME`, `PI_PROGRAM_STATUS_APP=gentle-shell`, and non-interactive `GIT_EDITOR` values [V].

Consequence observed on disk: `~/.gentle-shell/agent/` is a leftover from an earlier isolated period (files dated Sep 22, `settings.json` with three keys, older agent copies). It is not read in link mode [V dates; I that it is unused]. `~/.gentle-shell/tower/` is still live (section 4).

Package loading in link mode: when the target `settings.json` already declares a gentle-pi the launcher accepts, it injects nothing; when it declares a *different* one, it "takes over" with `--no-extensions` and re-adds every other package with `-e` (`lib/gentle-shell-launcher.ts:1074-1147`) [V]. Three copies of gentle-pi 4.9.0 exist on this machine: the global npm one, the Pi-managed one in `~/.pi/agent/npm/node_modules`, and a bundled prefix under `%LOCALAPPDATA%\gentle-shell\versions\4.9.0-1.5.2` [V]. Which copy a given launch executes depends on `PATH` order and was not traced at runtime [U].

### Which instruction files a session loads

This is Pi behaviour, unchanged by gentle-pi. `loadProjectContextFiles` in Pi 1.6.0 (`node_modules/@earendil-works/pi-coding-agent/dist/core/resource-loader.js:129-200`) [V]:

1. From the agent home: the first existing of `AGENTS.override.md`, `AGENTS.md`, `AGENTS.MD`, `CLAUDE.md`, `CLAUDE.MD`.
2. From the working directory upward through every ancestor: the same candidate list, one file per directory.
3. `APPEND_SYSTEM.md`: `<cwd>/.pi/APPEND_SYSTEM.md` if the project is trusted, otherwise `<agent home>/APPEND_SYSTEM.md` (`resource-loader.js:972-981`). Here the global file is empty (0 bytes).

gentle-pi then acts in `before_agent_start` (`extensions/gentle-ai.ts:13053-13176`) [V]:

- appends its orchestrator prompt and, when a review binary exists and RDD is not off, the review contract fragment;
- removes only the five `gentle-ai:` managed blocks listed in section 2 from the loaded context files, in memory; files on disk are untouched, and malformed markers leave the file unfiltered.

**Answer to the open question.** `~/.pi/agent/AGENTS.md` currently contains one `eco-update:managed-block` and the user-owned "Working Agreement" section; it contains no `gentle-ai:` marker [V]. The filter's marker regex matches only `<!-- gentle-ai:NAME -->` lines (`lib/child-context-files.ts:57`), so nothing in that file is removed. With `"home": "link"`, **gentle-shell sessions do load the Working Agreement**, in full, as Pi's global context file [V from source; not confirmed by starting a session].

Conditions under which it would *not* load:

- launching with `--isolated` or `--home <dir>`, or changing the persisted home (the isolated home has no `AGENTS.md`);
- an `AGENTS.override.md` appearing in `~/.pi/agent` (it wins over `AGENTS.md`);
- `GENTLE_SHELL_USER_PI_HOME` or `PI_CODING_AGENT_DIR` pointing elsewhere.

**Subagents also load it.** Children are spawned as `pi --mode rpc --session-dir … --tools … --append-system-prompt <agent body>` with the parent's environment, so they resolve the same agent home and context files (`lib/agents-runner.ts:377-398`); the child extension applies the same managed-block filter and nothing else (`extensions/child-context.ts:21-33`) [V]. The launcher, runner, and reviewer contain no `--no-context-files` flag [V by search].

## 4. Subagent system

### Declaration

- **Format:** Markdown with YAML frontmatter: `name`, `description`, `tools` (list or comma string), optional `model`, `thinking`, `mode` (`task` or `background`). The body is the child's appended system prompt (`lib/agents-config.ts:9-12,50-60`) [V].
- **Discovery roots:** `<agent home>/agents`, `<agent home>/subagents`, `<cwd>/.pi/agents`, `<cwd>/.pi/subagents` (`lib/agents-config.ts:224-227`) [V].
- **Shipped agents** (`assets/agents/`): `gentle-ai-explore` (read-only mapper), `gentle-ai-worker` (bounded writer, 16.8 KB), `gentle-ai-verify` (independent verifier, 15 KB), `jd-judge-a`, `jd-judge-b`, `jd-fix-agent` (the "Judgment Day" dual blind review), `review-risk`, `review-resilience`, `review-readability`, `review-reliability` (the four review lenses) [V].
- **Model routing:** `<agent home>/subagents.json` `model_profiles` maps agent name to `provider/model` and effort; `/gentle:profiles` edits named profiles stored in the config home (`profiles.json`), including fallback chains and an orchestrator workflow mode [V]. Runtime keys include `maxConcurrency` (default 5), stall timeouts (4 min, 30 min for tools), and `report_max_bytes` (default 16,384) (`lib/agents-config.ts:117-120`; `docs/gentle-agents-activity.md`) [V].

### Installation of agent files

`installPackageAssets(cwd, force=true, ["delegation","review"])` runs on every `session_start` (`extensions/gentle-ai.ts:13011`) and copies `assets/agents`, `assets/chains`, `assets/support` into the agent home, tracking SHA-256 hashes in `<agent home>/gentle-ai/managed-assets.json` (`lib/agent-assets.ts:460-685`) [V]. See section 6 for the overwrite rules.

### Delegation and background runs

- `subagent_run` takes `agent`, a prompt, a label, and `mode`: `task` blocks until the result; `background` returns a task id immediately and completion is pushed into the parent session as a message that starts a new turn (`extensions/gentle-agents.ts:2875,3359-3380`) [V].
- Background mode is a policy, default **off**: project file, then global `background-subagents.json`, then environment (`lib/background-subagents-policy.ts:6`) [V]. While background work is active, a standalone `sleep` by the parent is blocked (`extensions/gentle-agents.ts:1484-1498`) [V].
- Children can ask the parent a question (`subagent_parent_message` / `subagent_reply`); the parent can steer a running child (`subagent_send_message`) [V].
- Delivered reports are capped (head plus tail, with a pointer to `subagent_result`); strict-JSON agents (`jd-*`, `review-*`) are never cut [V].
- The package-owned generic agents get no skills catalogue; the parent passes exact skill paths (`lib/agents-runner.ts:364-374`) [V].
- **Code-enforced admission** in the primary session: a `gentle-ai-worker` launch is refused unless the task contains a line starting `Spec: odd/tasks/<feature>.md` naming a task `T<n>` and an `## Allowed edit surfaces` section; a `gentle-ai-verify` launch is refused unless it carries `Risk: item N` (`docs/readme-reference.md:795-797`; `lib/bounded-writer-admission.ts`) [V docs; hook code not read line by line].
- A measured context backstop (150,000 tokens or 15% of the window) signals the orchestrator to delegate (`docs/readme-reference.md:805`) [V docs].

### Chains

One file ships: `assets/chains/4r-review.chain.md`. Format: frontmatter (`name`, `description`), then one `## <agent-name>` section per step with `output:`, `outputMode: file-only`, `progress: true` and a prompt. Its own header says: "Manual/compat-lane only: the provider host-relay capture path never loads this chain". No chain parser was found in `extensions/gentle-agents.ts`, `lib/agents-config.ts`, or `lib/agents-runner.ts`; the only code references are the asset installer and admission/permission lists [V by search]. The chain format appears to be a legacy artifact kept for installation compatibility [I].

### Tower

`extensions/gentle-tower.ts` writes one read-only JSON snapshot per top-level session (todos, stats, ODD phase, agents, chat excerpt) to `~/.gentle-shell/tower/sessions/<session-id>.json`; `gentle-shell tower` or `/gentle:tower` serves a prebuilt web app on `127.0.0.1` that draws each session as a "floor" and can send actions back to a session's inbox [V header comments and files; 9 snapshots present here]. Snapshot files contain conversation excerpts and were not opened.

Related surfaces not examined in depth: "Gentle Shell Desktop" (the third-party Herdr app plus `gentle-*` mods, `herdr/`, 127 files), an RPC host for it, OSC 7501 status records, voice input, sounds and music.

## 5. gentle-ai, ODD, RDD, Engram

### Where the orchestrator rules live

| Claude Code | Pi under gentle-pi |
| --- | --- |
| Orchestrator block inside `~/.claude/CLAUDE.md` (static, always loaded) | `assets/orchestrator.md`, rendered and appended per run by `extensions/gentle-ai.ts` (`getOrchestratorPrompt`, lines 1489-1522) |
| Whole text always in context | 9.1 KB core always on; detail in lazy files the model reads by absolute path: `orchestrator-delegation.md`, `-delegation-reference.md`, `-tracking.md`, `-memory.md`, `-verification.md`, `-writer.md`, `-skills.md`, `-prompts.md`, `-quota-recovery.md` |
| One mode | Per-profile workflow mode: organic (parent may write inline) or full delegation (`orchestrator-full-delegation.md` replaces one region of the core) |

Templating: `{{GENTLE_PI_ASSETS_ROOT}}` and `{{GENTLE_PI_BACKGROUND_POLICY}}` are substituted, the live RDD status line is embedded, and the result is cached per policy/mode key [V]. A byte budget is enforced by tests: 16,600 B for the core plus three tool declarations, 40,000 B for the fixed assembled system text (`docs/prompt-budget.md`) [V].

If `gentle-ai` separately writes a managed orchestrator block into an `AGENTS.md`, gentle-pi drops it from context to avoid "a second, conflicting orchestrator policy" (`extensions/gentle-ai.ts:13156-13168`) [V]. No such block exists in this machine's `~/.pi/agent/AGENTS.md` [V].

### ODD task tracking

Prompt-defined, with light code support. For large work the parent keeps `odd/tasks/<feature>.md` (header, `## Specs` with `S#`, `## Tasks`, `## Log` with the verbatim request as `L1`) and mirrors it to Engram under topic `odd/<feature>/tasks` (`assets/orchestrator-memory.md`, `assets/orchestrator-tracking.md`) [V]. Code support: the `gentle_odd_phase` tool and phase inference for the UI, the todo tool, and the worker admission check that requires a `Spec: odd/tasks/…` reference [V]. The assets state explicitly "do not introduce an ODD CLI, specialized agent, or execution harness" [V]. The repository dogfoods it: 235 files under `odd/tasks/` [V].

### Review (RDD) relay

- A Go binary owns all review state: "Gentle Pi is a transport consumer, not a review authority" (`docs/review-integration.md:5`) [V].
- Binary location: `<package>/.gentle-ai/v4.6.0/gentle-ai(.exe)`, version derived from one pin in `scripts/gentle-ai-installer.mjs` (`lib/gentle-ai-binary.ts:20-50`) [V].
- Flow: the `gentle_review*` tools execute Go-issued tokens; for each lens, Go materializes a frozen prompt, and an **in-process reviewer** completes it as a single user message with no system prompt, tools, session, or child process, then submits the text back through the issued token (`lib/inprocess-reviewer.ts`; `docs/review-integration.md:9-24`) [V docs]. The `review-*` agent files are therefore not the normal review path [I, consistent with the chain header].
- The review contract text shown to the model is read from a hash-locked mirror, `contracts/review-provider-contract-mirror/` (`extensions/gentle-ai.ts:1529-1545`) [V].
- Telemetry: on primary-session activation the extension spawns `gentle-ai telemetry trigger --json` once per process, detached; usage events get one best-effort `gentle-ai telemetry runtime send`. Enrollment and opt-out live in the binary; `/gentle:telemetry` relays `status|enable|disable|preview` (`docs/telemetry.md`) [V docs]. Default state was not confirmed; the docs describe an "opt-out flow" [U].

### Engram

- Memory is the separate Pi package `gentle-engram` (0.8.0 here, declared in `settings.json` `packages`). It injects its own memory protocol every turn and provides the `mem_*` tools; gentle-pi removes the duplicate `engram-protocol` block from context files (`lib/child-context-files.ts:22-26`) [V].
- gentle-pi's own part: the orchestrator memory contract (parent selects context, workers `mem_save` validated facts), auto-permission rules for `mem_save` / `mem_session_summary`, and, in bundled installs only, a compatibility check of the Engram server on `127.0.0.1:7437` with a guard script that disables memory rather than touching an unverified store (`bin/engram-guard`; `lib/gentle-shell-bundled.ts:274-500`) [V].
- `gentle-shell memory migrate --confirm-quiescent` is an explicit, manual store migration [V help text].

## 6. Update mechanism

**`startupReleaseCheck`** (`lib/gentle-shell-startup-update.ts`; `bin/gentle-shell.mjs:2097-2122`) [V]:

- runs only for a **bundled** install (the web installer's prefix), on an interactive TTY, with no command, and only with `--continue`/`--resume` style arguments; skipped for children, `PI_OFFLINE`, or `GENTLE_SHELL_SKIP_STARTUP_UPDATE`;
- looks up the latest release with a 1.5 s limit; a successful answer is cached in `~/.gentle-shell/config.json` as `startupReleaseCheck: { checkedAt, latest }` and trusted for 24 hours;
- offers "Update now / Not now / Skip this version" (`skippedStartupRelease`); it never updates silently.

The cache entry in this machine's config (checked 2026-11-20, latest 4.9.0) shows a bundled launch ran that day [I]; the bundled prefix exists [V].

**Other update paths** [V help text and `docs/gentle-shell.md:39-49`]: `gentle-shell upgrade [--channel release|main] [--rollback]` updates Shell (bundled installs install the new version beside the old one and switch); `gentle-shell update` updates Pi through whichever package manager owns it and reads the version back; `gentle-shell update --extensions` updates Pi packages. An npm-global install is updated with npm.

**What an update overwrites and preserves:**

| Item | Behaviour | Evidence |
| --- | --- | --- |
| Package directory (extensions, skills, orchestrator assets, gentle-ai binary) | Replaced wholesale; the binary is rebuilt or downloaded by `postinstall` | `package.json` scripts [V] |
| `<agent home>/agents`, `chains`, `gentle-ai/support` | Refreshed on every `session_start` **only if** the installed file's hash equals the hash recorded in `managed-assets.json`, or matches a known legacy hash, or the agent *body* matches any previously shipped body (frontmatter-only edits) | `lib/agent-assets.ts:497-552` [V] |
| Locally edited agent bodies | Skipped permanently and removed from the manifest; no notice in this code path | `lib/agent-assets.ts:541-548` [V] |
| Retired package agents | Deleted only when the hash proves package ownership | `lib/agent-assets.ts:566-600` [V] |
| `settings.json`, `auth.json`, `mcp.json`, sessions, `AGENTS.md` | Not written by the launcher in link mode | README, help text [V docs] |
| Config home (`profiles.json`, `models.json`, `persona.json`, keymaps, visual customization) | Preserved; isolated mode copies it once from `~/.pi/gentle-ai` | `lib/gentle-shell-launcher.ts:287-357` [V] |
| `subagents.json` model profiles | Saved model config is re-applied at session start (`applySavedModelConfig`) | `extensions/gentle-ai.ts:13013` [V] |

## 7. Observed costs and weaknesses

Facts, with evidence. Interpretation is marked.

1. **Stale agents on this machine.** `~/.pi/agent/gentle-ai/managed-assets.json` tracks only the chain and two support files; none of the ten agents. The installed `gentle-ai-worker.md` is 14,359 bytes, dated Nov 4, carries `model:` frontmatter and the older "non-SDD work" wording, while the package ships 16,805 bytes with ODD wording. Backup files `*.bak-eco-20261104…` sit beside them. The agents were modified locally and have been skipped by every refresh since [V sizes, dates, manifest; I cause]. The orchestrator prompt (always current) and the worker contract (frozen) can therefore disagree.
2. **Surface area.** About 146k lines of source and one 13,957-line extension file; 363 open issues; the maintainers' own `docs/rdd-odd-friction-triage-2026-11-07.md` lists contradictory rules in the core prompt, review stalls, false blocking findings, and "excessive ceremony" as triage items [V].
3. **Dependence on Pi internals.** The prompt budget test resolves Pi's unexported `core/system-prompt.js`; docs warn that "features relying on audited Pi internals, such as the Vim editor, may turn off" after a Pi update; the terminal identity is a wrapper described as "not an official Pi identity hook"; Pi's builtin `codemode` is replaced (`docs/prompt-budget.md`; `docs/gentle-shell.md:17,47`; `README.md:634`) [V].
4. **Install weight.** `postinstall` installs a 29 MB Go binary; on Windows the recorded method is `go-sumdb-source-build` with `go1.27.4`, i.e. a local Go build (`.gentle-ai/v4.6.0/integrity.json`) [V]. The bundled installer additionally ships its own Node, npm, and pnpm [V docs].
5. **Prompt and tool-declaration size.** Fixture numbers: 33,993 B fixed system text; 27–35 KB of tool declarations per request (`docs/prompt-budget.md`). A comment records that orchestrator blocks cost "~37k prefix tokens per child" before the filter existed (`lib/child-context-files.ts:3`) [V].
6. **Delegation cost.** Docs state full delegation costs "a few times the wall time of organic on small tasks", and that a subagent "spends one to two minutes reading before it writes" (`docs/readme-reference.md:1285`; `assets/orchestrator.md`) [V docs].
7. **Duplicate installs and homes.** Three copies of the package and two agent homes exist on this machine; the take-over logic for conflicting declarations is about 150 lines of launcher code with several recorded regressions in comments [V].
8. **Rule duplication across runtimes.** The same orchestrator policy exists as `assets/orchestrator*.md` here and as a managed block in other runtimes' instruction files; gentle-pi needs a runtime filter to avoid loading both [V].
9. **Hybrid authority.** Review semantics live in a Go binary, the transport in TypeScript, and the contract text in a hash-locked mirror; a mismatch disables the injected contract (`extensions/gentle-ai.ts:1537-1545`) [V/I].
10. **Unrelated scope in the same package.** Voice, music, sounds, a design canvas, a desktop app integration, and a web tower ship in the one package and all load as extensions [V].

## 8. For a single-package ecosystem built directly on Pi

**Worth keeping** (opinion, grounded in the above)

- Appending the orchestrator text from an extension in `before_agent_start` via `systemPromptOptions.appendSystemPrompt`, instead of writing into the user's `AGENTS.md`. Updates then never touch user files.
- A small always-on core with lazy detail files addressed by absolute path, and a byte-budget test.
- Leaving `AGENTS.md` fully user-owned; Pi already loads `<agent home>/AGENTS.md` plus ancestors.
- Agent definitions as Markdown with frontmatter in `<agent home>/agents`, model routing in a separate JSON so routing edits do not fork the agent body.
- Children as `pi --mode rpc` with `--tools` and `--append-system-prompt`, a report size cap, and pushed completion for background runs.
- Enforcing the two or three rules that matter in a `tool_call` hook (edit surfaces, spec reference, risk line) rather than only in prose.
- Hash-tracked managed assets, so local edits are never overwritten.

**Worth dropping or avoiding** (opinion)

- A second agent home and a wrapper launcher. A plain Pi package in `settings.json` gives one home and one copy.
- Silent skipping of locally edited managed files; a notice or a diff offer would prevent the drift seen here.
- A compiled companion binary and install-time toolchain builds, unless the review authority genuinely needs them.
- Reaching into unexported Pi modules.
- Bundling UI, audio, desktop, and web features with the workflow harness.
- The unused chain format.

**Open questions**

1. Should agent files be read straight from the package (no copy into the home), which removes the staleness problem but makes local customization harder?
2. Does Pi 1.6.0 offer a supported way to hide or narrow context files for children, or is in-memory filtering in `before_agent_start` the only route?
3. Is `AGENTS.override.md` precedence a risk or a useful feature for per-machine overrides?
4. Which of ODD tracking, review, and memory need code, and which can stay prompt-only? gentle-pi keeps ODD prompt-only and review code-heavy.
5. Is telemetry in the `gentle-ai` binary on by default? Not confirmed here.
6. What are `agent_before_settle`, `context_with_system`, and `resources_discover` in Pi's extension API contract, and how stable are they across Pi minor versions? gentle-pi uses all three; stability was not researched.

## Not verified

- No interactive session was started, so the loaded-context conclusion rests on source reading of Pi 1.6.0 and gentle-pi 4.9.0.
- Which of the three installed copies a given `gentle-shell` launch executes.
- Why Pi's author leads the repository's contributor list.
- Telemetry default state and payload.
- The line-by-line behaviour of the admission hooks, the Herdr desktop integration, and the bundled installer.
- Secrets, session transcripts, `auth.json`, `mcp.json`, `models-store.json`, and tower snapshots were not opened.
