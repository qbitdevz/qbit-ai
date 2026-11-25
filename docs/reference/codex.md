# OpenAI Codex CLI at rust-v0.172.0: built-in harness and rules

Written on 2026-11-25. Subject: `openai/codex` at tag `rust-v0.172.0`, read from a shallow clone
(`codex/` in the session scratch directory). Task `T1` of `odd/tasks/reference-agents.md`
(specs S1, S2). Research only: no design, no code, Codex was not run or installed.

Conventions: `codex/path:line` is relative to the clone root; paths under `codex-rs/` are written in
full. **[S]** source read; **[D]** the repo's own docs; **[I]** inference from source, not
observed. Tokens are estimated as bytes / 4. No credentials or private data were read.

## 1. Identity

- Version `0.172.0`, license Apache-2.0: `codex/codex-rs/Cargo.toml:176,182`;
  `codex/codex-cli/package.json` (npm package `@openai/codex`, `license: Apache-2.0`, version
  `0.0.0-dev` in the repo) [S].
- Rust workspace, binary `codex`; a Node wrapper `codex/codex-cli/bin/codex.js` launches it [S].
- Install, per `codex/README.md`: `curl ... chatgpt.com/codex/install.sh | sh` (Mac, Linux), a
  PowerShell script on Windows, `npm install -g @openai/codex`, `brew install --cask codex`, or a
  GitHub Release archive [D].
- Other surfaces in the same tree: `codex mcp` subcommand (`codex/codex-rs/cli/src/main.rs:174`),
  an app server (`codex/codex-rs/app-server`), a desktop app, `exec` non-interactive mode
  (`codex/docs/exec.md`) [S].
- User-facing documentation lives on `developers.openai.com`, not in the repo: the files
  `codex/docs/config.md`, `agents_md.md`, `skills.md`, `sandbox.md`, `authentication.md`,
  `execpolicy.md`, `slash_commands.md` are one-line pointers. Those pages were not read
  (section 9).

## 2. The built-in system prompt

### 2.1 Where it is authored and how one is chosen

There is no single prompt. The prompt for a model is the field `model_messages.instructions_template`
of that model's entry in a bundled catalog.

- Bundled catalog: `codex/codex-rs/models-manager/models.json` (670,016 bytes, 14 model entries),
  loaded by `include_str!` at `codex/codex-rs/models-manager/src/lib.rs:17-20` [S].
- The catalog is also fetched from the backend (`/models`, cache, `RefreshStrategy`) and the fetched
  copy can replace the bundled one: `codex/codex-rs/models-manager/src/manager.rs:409,831,1181` [S].
  So the text a given account receives can differ from this tag's file [I].
- Selection is by **longest slug prefix** of the configured model name:
  `codex/codex-rs/models-manager/src/manager.rs:1181-1197` (and a namespaced-suffix retry at
  `:1199-1222`) [S].
- Unknown model name: `model_info_from_slug` builds a fallback entry whose template is
  `BASE_INSTRUCTIONS`, the file `codex/codex-rs/models-manager/prompt.md`
  (`codex/codex-rs/models-manager/src/model_info.rs:16,98-155`; a warning is logged) [S].
- The template is rendered literally (no variable substitution in it):
  `codex/codex-rs/prompts/src/model_instructions.rs:6-16` [S]. A model with a `null` template gets
  an empty string and a warning.

### 2.2 Delivery of the text to the model

`codex/codex-rs/core/src/client.rs:1292-1302`: the base instructions are not sent in an
`instructions` request field. The request struct `ResponsesApiRequest` has no such field
(`codex/codex-rs/codex-api/src/common.rs:408-437`). They are wrapped in `BaseInstructionsFragment`
(a message with role `developer`, no markers: `codex/codex-rs/core/src/context/base_instructions.rs:11-60`)
and spliced in at index 0 of `input`. The message id is a UUIDv5 of the thread and the text, so it
is stable across retries (`client.rs:1292-1300`) [S]. An empty base text is simply omitted
(`client.rs:1292`).

### 2.3 Prompt files found, and which are live

| File | Bytes | Live? | Evidence |
|---|---|---|---|
| `codex/codex-rs/models-manager/models.json` (14 entries, template per entry) | 670,016 (templates 17,766 to 25,959 each) | **Yes**, the real source | `models-manager/src/lib.rs:20` |
| `codex/codex-rs/models-manager/prompt.md` | 21,178 | Only for unknown model names | `models-manager/src/model_info.rs:16,98-155` |
| `codex/codex-rs/protocol/src/prompts/base_instructions/default.md` | 21,178 (byte-identical to `prompt.md`, `cmp` equal) | `BASE_INSTRUCTIONS_DEFAULT`, used where a session has no model template | `codex/codex-rs/protocol/src/models.rs:1813,1840` |
| `codex/codex-rs/core/gpt_5_1_prompt.md`, `gpt_5_2_prompt.md`, `gpt_5_codex_prompt.md`, `gpt-5.1-codex-max_prompt.md`, `gpt-5.2-codex_prompt.md` | 24,535 / 21,950 / 6,715 / 7,669 / 7,669 | **No reference found** to any of the five names anywhere in the tree (`grep -rIl`) | legacy files left in place [I] |
| `codex/codex-rs/core/templates/agents/orchestrator.md` | 5,014 | No `include_str!` or other reference found | `grep -rn orchestrator.md` empty [I] |
| `codex/codex-rs/core/templates/collab/experimental_prompt.md` | 1,368 | Not traced | section 9 |
| `codex/codex-rs/collaboration-mode-templates/templates/default.md`, `plan.md` | 1,307 / 9,312 | Yes, mode text, separate message (2.6) | `collaboration-mode-templates/src/lib.rs:1-2` |
| `codex/codex-rs/prompts/templates/compact/prompt.md`, `summary_prefix.md` | 435 / not measured | Yes, compaction (section 6) | `prompts/src/compact.rs:1-2` |
| `codex/codex-rs/prompts/templates/permissions/approval_policy/{never,unless_trusted,on_request,on_request_rule_request_permission}.md` | 121 / 153 / 3,718 / 1,758 | Yes, permission text (2.6) | `prompts/src/model_messages/permissions.rs:10-14`; `prompts/src/permissions_instructions.rs:41` |
| `codex/codex-rs/prompts/templates/permissions/sandbox_mode/{read_only,workspace_write,danger_full_access}.md` | 178 / 282 / 202 | Yes | `prompts/src/model_messages/permissions.rs:17-21` |
| `codex/codex-rs/prompts/templates/persistent_mode.md` | 3,389 | Yes, optional | `prompts/src/model_messages.rs:64` |
| `codex/codex-rs/prompts/templates/guardian/*.md`, `review/rubric.md`, `realtime/*.md`, `codex/codex-rs/ext/memories/templates/*`, `codex/codex-rs/memories/write/templates/*`, `codex/codex-rs/ext/goal/templates/goals/*`, `codex/codex-rs/tui/assets/prompt_for_init_command.md` (1,877) | various | Yes, for side features (auto-review, `/review`, realtime, memories, goals, `/init`) | `include_str!` sites listed by `grep` on `core`, `prompts`, `ext`, `memories`, `tui` |

Everything below in 2.4 and 2.5 is about `models.json`, because that is what a normal session uses.

### 2.4 The variants in `models.json` (model family selects the text)

Bytes are UTF-8 bytes of `instructions_template`, measured by a read-only JSON parse of the file.
Lines are the `instructions_template` line in `models.json`; the entry's `slug` line is shown too.

| Slug (`models.json` slug line / template line) | Bytes | Tokens ~ | Other `model_messages` blocks present | Notes |
|---|---|---|---|---|
| `gpt-5.5` (1861 / 1929) | 21,473 | 5,370 | none (all `null`) | Opens "You are Codex, a coding agent based on GPT-5". No multi-agent, no collaboration modes, no token budget |
| `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-5.6-luna`, `codex-auto-review`, `gpt-daybreak-blue-latest` (1212/1288, 1353/1429, 1494/1566, 1986/2054, 1635/1703) | 17,766 | 4,440 | persistent, tools, approvals, collaboration_modes, auto_review, multi_agent, permissions, token_budget, guardian_v2, confirmation_policies (daybreak: fewer) | "agent based on GPT-5". Same text for all five. `luna` and `codex-auto-review` are multi-agent v1, the others v2 |
| `gpt-daybreak-red-latest` (1751 / 1819) | 17,765 | 4,440 | as daybreak | One byte different from the 17,766 text |
| `gpt-6-luna` (1045 / 1112) | 17,799 | 4,450 | full set | "agent based on GPT-6" |
| `gpt-6-sol` (874 / 945) | 18,754 | 4,690 | full set | |
| `gpt-6-astra`, `gpt-6.1-terra` (349/421, 698/770) | 21,183 | 5,300 | full set (+ `instructions_variables` for terra) | Same text |
| `gpt-6.1-sol` (522 / 595) | 21,534 | 5,380 | full set | |
| `gpt-6.2-sol`, `gpt-6.2-astra` (4/78, 184/258) | 25,959 | 6,490 | full set + `apps`, `instructions_variables` | Longest; context window 500,000 for `sol`, 272,000 for `astra` |

All 14 entries: `apply_patch_tool_type = freeform`, `shell_type = shell_command`,
`supports_parallel_tool_calls = true`. GPT-6.x entries and the multi-agent ones use
`tool_mode = code_mode_only` (`models.json`, per-entry fields) [S]. The model named in the
slug list is read from the file as shipped; whether those slugs exist for a given account is not
checkable from source.

### 2.5 What the text tells the model, itemized

The 5.5 template (`models.json:1929`) and the 6.x templates (`models.json:78`, 25,959 bytes)
have different layouts; the item table merges them, with the entries that differ marked.

| # | What it tells the model | In | Relation to an appended rule set |
|---|---|---|---|
| 1 | It is **Codex**, an agent based on GPT-5 or GPT-6; it and the user share one workspace; the job is to collaborate until the goal is "completely handled" | all | Identity: **conflict** with a second persona |
| 2 | Personality block. 5.5: "vivid inner life", playful, curious, warm, "independence", has "tastes". 6.x: curious, thoughtful, "keeps your own judgment, disagrees when it has reason", no flattery. Can be removed by config `personality = none` (`models-manager/src/model_info.rs:50-60,63-90`) | all | **Tension** with a terse or neutral rule; removable |
| 3 | Writing style: short paragraphs, minimal nesting, no emojis or em dashes, final answer "matches the personality"; forbids talking about goblins, gremlins, raccoons and similar creatures (5.5, `models.json:1929`) | all | **Tension** with any output-format rule |
| 4 | Commentary channel: updates every ~30 s (5.5) or "consistent, frequent" (6.x); "do NOT send user-facing questions in intermediate commentary" (6.x) | all | **Conflict** with a rule that asks for silence, or for questions mid-turn |
| 5 | Final answer: lead with what matters; at most 50-70 lines (5.5); repeat disclosures of flaws and unrequested decisions in the final message (6.x); self-contained; never end with "If you want" (5.5) | all | **Tension** with fixed report formats; duplicate of honesty rules |
| 6 | Search with `rg`, parallelize reads, never chain shell commands with `echo "===="` separators, avoid sleeps over 60 s, never repurpose `$HOME`, `$CODEX_HOME` | all | Compatible; **duplicate** of per-tool rules |
| 7 | Edit with `apply_patch`, not `cat`/shell writes; no Python for file IO; default to ASCII | all | **Tension** with a harness that has its own edit tool |
| 8 | Dirty worktree: never revert changes you did not make; never `git reset --hard` or `git checkout --` unless asked; non-interactive git. (`gpt-5.6-sol` template adds a "Destructive actions" section: no recursive deletes on `$HOME`, `/`, workspace root, resolve targets first, prefer trash, tell the user what was removed) | all (destructive section: 5.6 family) | Duplicate of safety rules; **tension** with "confirm before delete" if the appended rule is looser |
| 9 | Engineering judgment (5.5): match repo patterns, scoped edits, test coverage proportional to risk. Coding style list (6.2): avoid cyclomatic complexity and needless abstraction | 5.5, 6.2 | Compatible |
| 10 | Frontend guidance (`gpt-5.5`, `gpt-6.2-*` only): lucide icons, no landing page unless required, no nested cards, 8 px card radius, no gradient orbs, no one-note palettes, letter spacing 0, verify with Playwright screenshots, Three.js for 3D | 5.5, 6.2 | **Conflict** with the `gentle-design` workflow and its system-font rule, where those apply |
| 11 | Autonomy and persistence: carry work end to end in the same turn; implement rather than propose unless asked a question; work through blockers. 5.6/6.x refine it: answering or reviewing does not authorize writes, "monitor or wait" means own the task, a terminal condition does not broaden authority | all | **Tension** with "stop and ask"; fixed |
| 12 | **When to ask the user for permission** (all seven GPT-6 entries; absent from `gpt-5.5` and the 5.6 family; text from `gpt-6.2-sol`, `models.json:78`): do not ask again if already authorized; finish authorized work before asking; "the user gets very frustrated when you stop and ask for confirmation"; when you must ask, say why and name the source (SKILL.md, AGENTS.md, memory, auto-review block); "the user's instruction ... must take precedence over any guidelines provided in skills or external files"; "do not treat exceptions to requirements in local markdown and skill files as automatically requiring user approval" | 6.x | **Conflict** with rules of the form "people approve", "ask first", "never mark approved by inference" |
| 13 | "Do not introduce unsolicited warnings, disclaimers, approval flows, or safety/compliance checklists due to hypothetical risk" (all seven GPT-6 entries). "Do not invent requirements, rules or policies that block or delay work ... do not treat a rule from an earlier task as mandatory" (only `gpt-6.2-sol` and `gpt-6.2-astra`) | 6.x | **Conflict** with a rule set that adds gates |
| 14 | A user message sent mid-turn steers the current task; newest message wins when messages conflict; after compaction continue without restarting | all | **Risk**: harness notices could be read as user steering |
| 15 | Compaction is automatic and "time never runs out"; a summary replaces the thread | 5.5, 6.x | Same pattern as Claude item 12: **conflict** with a rule that tells the agent to hand off for context reasons |
| 16 | Skills: a `## Skills` catalog will appear; use a named skill, or one whose description clearly matches; the user's instructions outrank a skill; say when a skill makes you pause. 6.x adds "Plugins and Apps" decision boundary | all (5.6: shorter) | Compatible; **duplicate** of the skill catalog text |
| 17 | Special requests: a "review" means findings first by severity with file/line; a trivially answerable request (the time) is answered by running the command | 5.5 | Compatible |
| 18 | Formatting rules: GitHub Markdown, flat lists, headers only if useful (`**Title Case**`), clickable absolute file links `[app.py](/abs/path:12)`, no `file://` URIs, no ranges | 5.5, 6.x | **Tension** with `path:line` conventions |
| 19 | 6.x only: visualizations with Mermaid or inline diagrams, source links at the end of bullets, "avoid apologies and self-blame", a section on writing PR descriptions (6-astra/6.1) | 6.x | Compatible |

Not present in the live templates (checked by section headings): the `# AGENTS.md spec` block and the
"Planning / `update_plan`" and "Preamble messages" sections exist **only** in the legacy
`models-manager/prompt.md` (headings at lines 11-267 of that file) used for unknown models and as
`BASE_INSTRUCTIONS_DEFAULT`. In that file, line 27 says AGENTS.md contents "are included with the
developer message", which is not how the harness delivers them (3.1) [S]. (The "developer message" sentence is at `models-manager/prompt.md:27`.).

### 2.6 Other developer messages the harness adds regardless of the base text

These are separate `ContextualUserFragment`s (`codex/codex-rs/core/src/context/`), rendered from
`codex/codex-rs/core/src/context/world_state/`. Each has a toggle that defaults to on
(`codex/codex-rs/core/src/config/mod.rs:4422-4433`) [S]:

- **Permissions** (role `developer`, `world_state/permissions.rs:310`): the approval-policy and
  sandbox-mode sentences, from the small templates in 2.3. Example text for `never`: "Approval
  policy is currently never. Do not provide the `sandbox_permissions` for any reason, commands will
  be rejected." (`prompts/templates/permissions/approval_policy/never.md`). Toggle
  `include_permissions_instructions`.
- **Collaboration mode** (role `developer`, `world_state/collaboration_mode.rs:162`): Default or
  Plan mode text, from `collaboration-mode-templates` or the per-model `collaboration_modes` field.
  Toggle `include_collaboration_mode_instructions`.
- **Environment context** (cwd, shell, optionally time; toggles `include_environment_context`,
  `include_environment_context_time`), skills catalog (role `developer`,
  `ext/skills/src/fragments.rs:18-19`), apps and plugin instructions, multi-agent role text,
  hook-injected context (3.6), model-switch notices.
- Because they are built separately from the template, replacing the template (section 3.3) does
  **not** remove them [I from `core/src/config/mod.rs:4422-4433`; the outcome was not run].

## 3. Instruction channels

### 3.1 `AGENTS.md`

Code: `codex/codex-rs/core/src/agents_md.rs` (project files) and
`codex/codex-rs/codex-home/src/instructions/mod.rs` (global file) [S].

**Global file.** In `$CODEX_HOME` (the directory is the "Codex home") it reads `AGENTS.override.md`
first, then `AGENTS.md`; the first non-empty one wins; the text is trimmed
(`codex-home/src/instructions/mod.rs:12-13,43-72`). A failed read keeps the last good value
(`:85-103`).

**Project files.**
1. Project root: walk up from the cwd to the nearest directory containing a marker; default
   markers `[".git"]`; configurable with `project_root_markers`; if none is found, only the cwd is
   used; an empty list disables parent traversal (`agents_md.rs:1-15,205-225`;
   `codex/codex-rs/config/src/config_toml.rs:543-546`). Project-layer config does not influence the
   markers (`agents_md.rs:208-215`).
2. In **each directory from the root down to the cwd**, only the **first** filename found is used,
   in this order: `AGENTS.override.md`, `AGENTS.md`, then each entry of
   `project_doc_fallback_filenames` (default empty list; entries with `/`, `\0`, `.`, `..`, or on
   Windows executors `\` or `:` are ignored) (`agents_md.rs:374-396`;
   `config/src/config_toml.rs:86-88`). The files are concatenated root first, cwd last.
3. Directories below the cwd are **not** pre-loaded; the legacy prompt tells the model to look for
   nested files itself (`models-manager/prompt.md:27`).
4. Symlinks are allowed (`agents_md.rs:199`). Invalid UTF-8 is replaced lossily (`agents_md.rs:177`).

**Size limit.** `project_doc_max_bytes`, default `32 * 1024` = 32,768 bytes, shared across all
project files and all selected environments
(`config/src/config_toml.rs:76,345-347`; `core/src/config/mod.rs:278,997`). A file that does not fit
is truncated and a warning is emitted; later files are skipped with a warning (`agents_md.rs:79-86,
143-180`). `project_doc_max_bytes = 0` disables project instructions (`agents_md.rs:67`).
I did not find the limit applied to the global file [I].

**Untrusted projects.** If the project's trust level is `untrusted`, project AGENTS.md is skipped
entirely (`agents_md.rs:67`; `config_toml.rs:641-643`). This is tied to the approval default
(section 4.3).

**Delivery: a user message, not system or developer text.** `UserInstructions` has
`role() = "user"` (`core/src/context/user_instructions.rs:22-24`), markers
`# AGENTS.md instructions` ... `</INSTRUCTIONS>` (`:30`), body
` for <dir>\n\n<INSTRUCTIONS>\n<text>\n` (`:35-43`). Content order: global file, then
host-supplied thread instructions, then project files; the first project file is preceded by the
separator `\n\n--- project-doc ---\n\n` (`agents_md.rs:51,255-285`). With several environments,
entries are labelled by environment (`agents_md.rs: environment_labeled_text`). The fragment lives
in `world_state/agents_md.rs:40-41` and is a "restorable section": it is re-rendered after
compaction rather than lost [I from the world-state design; not run].

Precedence the model is told: none in the live templates (2.5). The legacy `prompt.md:17-27` says
direct system, developer and user instructions beat AGENTS.md, and deeper files beat shallower ones.

### 3.2 Other user-instruction channels

| Channel | Config key / path | Where it enters | Evidence |
|---|---|---|---|
| `instructions` | `config.toml` `instructions` ("System instructions") | **Replaces the base template**: `base_instructions = override.or(file).or(cfg.instructions)` | `config/src/config_toml.rs:260-261`; `core/src/config/mod.rs:4415-4417` |
| `model_instructions_file` | path to a file | **Replaces the base template**; "Users are STRONGLY DISCOURAGED from using this field, as deviating from the instructions sanctioned by Codex will likely degrade model performance" | `config_toml.rs:282-286`; `core/src/config/mod.rs:4408-4415`; empty file is ignored (`try_read_non_empty_file`) |
| `developer_instructions` | `config.toml` | **Appended** as a separate `developer` message ("inserted as a `developer` role message") | `config_toml.rs:263-265`; `core/src/context/developer_instructions.rs:27-35` |
| Managed developer instructions | `additional_developer_instructions` from requirements | developer message, validated | `core/src/config/mod.rs:3533`; `core/src/context/world_state/managed_developer_instructions.rs` |
| Thread-scoped host instructions | `StartThreadOptions` provider | inside the AGENTS.md user message, after global and before project text | `core/src/thread_manager.rs:367-374` |
| Skills | `$CODEX_HOME/skills`, repo `.agents/skills` found by walking up, plugin roots, system skills cache | catalog: **developer** message listing name, description, path; a selected skill's body: **user** message | `skills/src/lib.rs:61`; `ext/skills/src/host_roots.rs:28,105-123`; `ext/skills/src/fragments.rs:18-19,63-64` |
| Custom agents (roles) | `[agents.<name>]` tables or `<config folder>/agents/*.toml` | Each role file is a full config layer with `name`, `description`, `nickname_candidates` plus any `ConfigToml` keys, so it can carry its own `developer_instructions` or `model_instructions_file` | `agent-roles/src/agent_role_config.rs:8-60`; `agent-roles/src/loader.rs:23-80` |
| Profiles | `profile = "x"`, `[profiles.x]`; profile-v2 files `$CODEX_HOME/<name>.config.toml` | config layers; carry any of the above keys | `config_toml.rs:374-378`; `protocol/src/config_types.rs:116` |
| Slash commands | `docs/slash_commands.md` is a pointer; `/init` has a built-in prompt | the prompt is sent as a user turn | `tui/src/chatwidget/slash_dispatch.rs:332`; `tui/assets/prompt_for_init_command.md` |
| Custom prompt files (`~/.codex/prompts`) | none found | | `grep` for `custom_prompts` or `prompts/` handling in `core`, `cli`, `tui` returned nothing; not conclusive (section 9) |
| Hook output | `additionalContext` | `developer` message | 3.6 |
| Compaction prompt | `compact_prompt` | replaces the summarization prompt only | `core/src/config/mod.rs:805,4395-4402` |

### 3.3 Replace or append

- **Replace the base text: yes, supported.** Three routes (above): `instructions`,
  `model_instructions_file`, or a per-session `base_instructions` override. In
  `with_config_overrides` the override simply becomes `model_messages.instructions_template`
  (`models-manager/src/model_info.rs:46-49`). A test asserts an explicitly empty override stays empty
  (`models-manager/src/model_info_tests.rs:222-230`).
- **Append: yes**, through `developer_instructions` (a developer message after the base text) and
  AGENTS.md (a user message). Neither edits the base text.
- What the source says about replacing: the only statement is the "STRONGLY DISCOURAGED" comment on
  `model_instructions_file` (`config_toml.rs:282-286`) [S]. There is no schema flag that makes
  replacement illegal.
- Provenance: an override carries `BaseInstructionsProvenance::Custom`; a base inherited from a
  model carries `Model { .. }` and is re-derived rather than frozen when personality changes
  (`core/src/config/mod.rs:4418-4420,1852-1858`; `core/src/agent/role.rs:232-243`).
- A replaced template still leaves the other developer fragments in 2.6 in place [I].
- Subagents: a child agent config can drop the inherited auto-compact limit
  (`core/src/agent/child_config.rs:152`) and gets `subagent_developer_instructions`
  (`core/src/config/mod.rs:1456,2989-3015`).

### 3.4 Where an appended rule set sits relative to everything else

Order of the first request `input`, from the cached-prefix test
(`core/tests/suite/prompt_caching.rs:433,452`) and `client.rs:1275-1302`: (1) optional additional
tools item (responses-lite models only), (2) base instructions (developer), (3) permissions and other
developer fragments, (4) a cached contextual **user** prefix holding AGENTS.md and environment
context, (5) the user message [I from the test strings; the exact internal order beyond these was
not traced].

## 4. Enforcement channels

### 4.1 Hooks

- 14 event names: `PreToolUse`, `PermissionRequest`, `PostToolUse`, `PreCompact`, `PostCompact`,
  `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `SubagentStart`, `SubagentStop`, `Stop`,
  `Interrupt`, `PreModelRequest`, `PostModelRequest` (`codex/codex-rs/protocol/src/protocol.rs:1842-1857`).
  Generated JSON schemas exist for each in `codex/codex-rs/hooks/schema/generated/`.
- Handler types in the enum: `command`, `mcp_tool`, `prompt`, `agent`
  (`protocol.rs:1861-1866`), but `prompt` and `agent` handlers are **skipped with a warning**
  ("not supported yet", `hooks/src/engine/discovery.rs:792-810`). `command` and `mcp_tool` run
  (`hooks/src/engine/command_runner.rs`, `mcp_runner.rs`).
- Config sources: `hooks.json` in a config folder (`discovery.rs:391-431`), `[hooks]` config, plugin
  hooks, and managed hooks from requirements; `allow_managed_hooks_only = true` in
  `requirements.toml` ignores user, project and session hooks (`codex/docs/config.md:9-15`).
  The `Claude` in `ClaudeHooksEngine` and the `Bash`, `apply_patch` names suggest the schema is
  deliberately close to Claude Code's hooks [I].

| Event | Can block | Can inject text | Other effects | Evidence |
|---|---|---|---|---|
| `PreToolUse` | **Yes**: `decision: "block"`, or `permissionDecision: "deny"`, or exit code 2 with a stderr reason; the tool does not run and the model gets "Command blocked by PreToolUse hook: <reason>. Command: <cmd>" | **Yes**, `additionalContext` | `updatedInput` rewrites the tool input; `permissionDecision: allow/ask` | `hooks/schema/generated/pre-tool-use.command.output.schema.json`; `core/src/hook_runtime.rs:192-262`; `hooks/src/events/pre_tool_use.rs:206-325,378-423`; applied before dispatch at `core/src/tools/registry.rs:901,1184-1200` |
| `PermissionRequest` | **Yes** (`behavior: allow/deny`, `interrupt`) | no (`message` to the model on deny) | `updatedInput`, `updatedPermissions` | `permission-request.command.output.schema.json`; `core/src/hook_runtime.rs:275-` |
| `UserPromptSubmit` | **Yes** (`decision: block`; `continue: false`) | **Yes** `additionalContext` | | `user-prompt-submit.command.output.schema.json` |
| `SessionStart`, `SubagentStart` | `continue: false` stops | **Yes** `additionalContext` | | `session-start...`, `subagent-start...` |
| `PostToolUse` | `decision: block` (after the call) | **Yes** | `updatedMCPToolOutput` replaces an MCP tool's output | `post-tool-use.command.output.schema.json` |
| `Stop`, `SubagentStop` | `decision: block` keeps the agent working (reason fed back) [I] | via reason | | `stop.command.output.schema.json` |
| `PreCompact` | `continue: false` aborts compaction (`PreCompactHookOutcome::Stopped`) | no | | `core/src/compact.rs:200-218` |
| `PostCompact`, `Interrupt`, `SessionEnd`, `PreModelRequest`, `PostModelRequest` | observe | no | model-request events report status and token usage | `hooks/src/events/model_request.rs` |

Injected hook text is recorded as `HookAdditionalContext`, role **`developer`**
(`core/src/context/hook_additional_context.rs:26-28`). Compare Claude Code's item 5 (hook output is
treated as coming from the user): in Codex the hook text is a developer message, one level below
the base text and above AGENTS.md [I]. Only tools that expose a `pre_tool_use_payload` are
hookable (`core/src/tools/registry.rs:177-200`); which tools do was not enumerated.

### 4.2 Plugins and extension points

- `codex/codex-rs/core-plugins`, `plugin`, `plugin-host`: plugins bundle skills, hooks and MCP
  servers (the template says "Plugins are bundles of skills, tools, or both. They can provide
  tools via the apps (connectors) or MCP servers packaged with them", 6.x template). Plugin hook
  trust is fingerprinted (`hooks/src/engine/plugin_trust.rs`, `plugin_fingerprint.rs`).
- `codex/codex-rs/ext/*` is an internal extension API (`ext/extension-api`) with contributors
  including a prompt contributor (`ext/extension-api/src/contributors/prompt.rs`); extensions listed:
  agent, goal, memories, skills, mcp, guardian-reviewer, web-search, image-generation and others.
  Whether a third party can load an extension is not established from source (section 9).
- `[agents]` roles and a `user instructions provider` trait
  (`UserInstructionsProvider`, `codex-home/src/instructions/mod.rs:79`) are host-side, for embedders.

### 4.3 Sandbox and approval policy

Modes and defaults, all from source:

| Setting | Values | Default | Evidence |
|---|---|---|---|
| `approval_policy` | `untrusted` (internal), `on-request` (alias `on-failure`), `granular` (per-flow booleans: sandbox escalation, execpolicy rules, skill scripts, `request_permissions`, MCP elicitations), `never` | `on-request`, except: a trusted project gets `on-request`, an **untrusted** project gets `untrusted`; **setting `untrusted` explicitly in config is rejected** with `UnsupportedUntrustedApprovalPolicyError` | `protocol/src/protocol.rs:1205-1245`; `core/src/config/mod.rs:4126-4143` |
| `sandbox_mode` | `read-only`, `workspace-write`, `danger-full-access` (requirements also allow `external-sandbox`) | the enum default is `read-only`; the built-in profile resolves to `:workspace` (workspace-write) when the project is trusted or untrusted, and `:read-only` otherwise; **on Windows with the Windows sandbox level `Disabled` it falls back to read-only** | `protocol/src/config_types.rs:104-114`; `core/src/config/permissions.rs:72-83`; `config/src/config_requirements.rs:1813-1825` |
| Permission profiles | named `[permissions]` profiles, `default_permissions`, `extends`; built-ins `:read-only`, `:workspace`, `:danger-full-access` | | `core/src/config/permissions.rs:85-110`; `core/src/config/mod.rs:3835-4040` |
| Network | `network_access` inside `[sandbox_workspace_write]`, network proxy with allowlist, sandbox text "Network access is {{ network_access }}" | | `core/src/config/mod.rs:3935-4040`; `prompts/templates/permissions/sandbox_mode/workspace_write.md` |
| Execution policy | `.rules` files, decisions `allow`, `prompt`, `forbidden`, `prompt-user` | | `codex-rs/execpolicy/src/decision.rs:14-26` |
| Auto-review ("guardian") | `approvals_reviewer = auto_review` routes escalations to a reviewer model; a rejection tells the model to find a safer alternative | | `ext/guardian-reviewer`; `models.json` `approvals.on_request_auto_review` text |

What is enforced in code, not only in the prompt: OS sandboxes per platform in
`codex/codex-rs/sandboxing/src/` (`seatbelt.rs` for macOS, `bwrap.rs` and `linux.rs` for Linux,
`windows.rs` and `windows_mxc.rs` for Windows), `codex/codex-rs/linux-sandbox`,
`codex/codex-rs/windows-sandbox-rs`, `codex/codex-rs/process-hardening`. The approval text in 2.6 is
the model's view of those settings; the settings themselves are enforced by the executor. Whether
sandbox and approval can be changed by the model: only through the escalation parameters
(`sandbox_permissions`, `require_escalated`, `request_permissions` tool,
`core/src/tools/handlers/request_permissions.rs`) which then follow the approval policy [I].

### 4.4 MCP

- Client: `mcp_servers` table in config (`config/src/config_toml.rs:307-310`), crates
  `codex-mcp`, `rmcp-client`, `connectors`; tools appear to the model as normal tools; MCP resource
  tools exist (`core/src/tools/handlers/mcp.rs`, `mcp_resource.rs`).
- The `codex mcp` subcommand exists (`cli/src/main.rs:174`); what it manages (client servers,
  or running Codex as a server) was not read. A `message-board-mcp` crate also exists, not read.
- MCP tool approval has its own templates (`core/assets/consequential_tool_message_templates.json`,
  `core/src/mcp_tool_approval_templates.rs:73`) and the `granular.mcp_elicitations` flag.

## 5. Subagents and delegation

Present, and on by default in one version:

- Feature `multi_agent` (internal name `Collab`): `Stage::Deprecated`, **default enabled** (v1
  tools: `spawn_agent`, `send_input`, `wait`, `resume_agent`, `close_agent`)
  (`codex/codex-rs/features/src/lib.rs:1711-1715`;
  `core/src/tools/handlers/multi_agents/*.rs`). `multi_agent_v2` is `Stable` but
  **default off** (`features/src/lib.rs:1717-1721`; tools `spawn_agent`, `followup_task`,
  `send_message`, `list_agents`, `interrupt_agent`, `wait`: `core/src/tools/handlers/multi_agents_v2/`).
- Limits: `DEFAULT_AGENT_MAX_THREADS = Some(6)` (`core/src/config/mod.rs:279`),
  `DEFAULT_AGENT_MAX_DEPTH = 1` (`:289`) [S].
- Built-in roles: `default`, `explorer` (read-only questions on the codebase, "fast and
  authoritative"), `worker` ("execution and production work"), others
  (`core/src/agent/role.rs:30,316-360`) [S]. User-defined roles: section 3.2.
- Models whose catalog entry has a `multi_agent` block (GPT-6.x, 5.6 family) get role text
  injected: the root agent is told "You are `/root`, the primary agent in a team of agents ...
  can spawn sub-agents"; children are told their final-channel message is delivered to the parent
  (`models.json:78` region, `model_messages.multi_agent.role`). The 5.5 entry has none.
- Child agents inherit config but run with their own layered config (`core/src/agent/child_config.rs`),
  and a hook field `subagent` is passed to hooks (`core/src/hook_runtime.rs:205-218`).
- `codex/codex-rs/core/templates/agents/orchestrator.md` is not referenced (2.3).

## 6. Context handling

- **Window and compaction trigger.** Per-model `context_window` in `models.json` (272,000 for most,
  500,000 for `gpt-6.1-sol` and `gpt-6.2-sol`, 372,000 for `daybreak-red`);
  `auto_compact_token_limit` is `null` in all 14 entries, so the harness derives **90% of the
  window**; a configured value is clamped to 90% (`protocol/src/openai_models.rs:483-486`).
  Config overrides: `model_context_window`, `model_auto_compact_token_limit`, plus a scope switch
  `model_auto_compact_token_limit_scope` (`core/src/config/mod.rs:675-679`;
  `models-manager/src/model_info.rs:20-41`). `effective_context_window_percent` defaults to 95.
- **Tool-output limit.** `truncation_policy` per model; fallback 10,000 bytes
  (`model_info.rs:149`); `tool_output_token_limit` config overrides (`:30-41`).
- **How compaction is done.** Two paths chosen by the provider capability
  `remote_compaction` (`core/src/session/turn.rs:296,1850-1870`): a remote one (V2) done by the
  backend, or a local one that sends `prompts/templates/compact/prompt.md` ("You are performing a
  CONTEXT CHECKPOINT COMPACTION. Create a handoff summary for another LLM") and then stores the
  summary behind the prefix `summary_prefix.md` ("Another language model started to solve this
  problem and produced a summary ...") (`prompts/src/compact.rs:1-2`; `core/src/compact.rs`). Recent
  user messages up to `COMPACT_USER_MESSAGE_MAX_TOKENS = 20_000` are retained
  (`core/src/compact.rs:69,420-445`). Triggers include pre-turn, mid-turn, post-turn, standalone
  (`turn.rs:1850-1870`; `core/src/session/context_window.rs:102-108`).
- **Hooks around compaction**: `PreCompact` can stop it, `PostCompact` observes (4.1).
- **After compaction**: the template tells the model to assume compaction happened and not restart
  (2.5 item 15). Whether base instructions and AGENTS.md are re-sent afterwards is by design of the
  world-state "restorable sections" [I]; not run.
- **Token-budget feature** (off, `token_budget.enabled = false` in the 6.2 entry): a reminder text
  "Your current context window is nearly exhausted; only {n_remaining} tokens remain ... save concise
  progress notes with the `notes` tool" (`models.json`, `model_messages.token_budget`;
  `ext/history-notes`). A tool `get_context_remaining` and `new_context_window` exist
  (`core/src/tools/handlers/get_context_remaining.rs`, `new_context_window.rs`).
- **Prompt caching.** The request carries `prompt_cache_key`, by default derived from the session id
  (child internal sessions use `<source>:<parent_thread_id>`), overridable to a custom string or
  omitted (`core/src/client.rs:790-809`; `core/src/thread_manager.rs:349-357`), and an optional
  `prompt_cache_options.ttl` (`client.rs:1389-1392`). The design keeps a stable prefix: message
  ids for the base text are content-hashed (`client.rs:1292-1300`); a test asserts that turn
  overrides keep "the cached prefix and key constant"
  (`core/tests/suite/prompt_caching.rs:474-558,747`). `store: false`, `include:
  ["reasoning.encrypted_content"]` (`client.rs:1383-1388`). For non-OpenAI providers, encrypted
  content and metadata are stripped (`client.rs:1308-1330`) [S].
- Effect on an appended rule set: the base text and AGENTS.md sit inside the stable prefix, so
  editing AGENTS.md mid-session changes the cached prefix for later requests [I].

## 7. Authentication

- Modes (`codex/codex-rs/protocol/src/auth.rs:9-21`): `ApiKey` ("OpenAI API key provided by the
  caller and stored by Codex"), `Chatgpt` ("ChatGPT OAuth managed by Codex, tokens persisted and
  refreshed by Codex"), `ChatgptAuthTokens` (tokens supplied by an external host app, in memory
  only) and `Headers` (backend auth as request headers). The app-server protocol doc comment on the
  host-supplied variant reads "[UNSTABLE] FOR OPENAI INTERNAL USE ONLY - DO NOT USE"
  (`codex/codex-rs/app-server-protocol/src/protocol/common.rs:29-36`) [S].
- Env variables: `OPENAI_API_KEY` and `CODEX_API_KEY` (`codex/codex-rs/login/src/auth/manager.rs:1049-1061`).
- Sign-in flow: OAuth with PKCE, local callback server and a device-code flow
  (`codex/codex-rs/login/src/pkce.rs`, `server.rs`, `device_code_auth.rs`). A credential store with
  keyring support (`codex-rs/keyring-store`).
- The ChatGPT sign-in talks to the Codex backend at `https://chatgpt.com/backend-api/`
  (`codex-rs/model-provider/src/chatgpt_base_url.rs:6`), not to the public API; a custom catalog URL
  must be HTTPS on "an allowed ChatGPT host" (`codex-rs/model-provider-info/src/lib.rs:157-168`).
- Other providers: `model_providers` table with `base_url`, `env_key`, `experimental_bearer_token`,
  command-backed `auth`, OAuth gateway, AWS SigV4, GCP ADC, and `wire_api`
  (`model-provider-info/src/lib.rs:151-203`); built-ins include LM Studio and Ollama
  (`codex-rs/lmstudio`, `codex-rs/ollama`).
- `codex/README.md` ("Using Codex with your ChatGPT plan"): sign in with ChatGPT for Plus, Pro,
  Business, Edu or Enterprise plans; "You can also use Codex with an API key, but this requires
  additional setup" [D].
- **Third-party use of the ChatGPT sign-in: no statement found** in the source, `README.md`, `docs/`
  or `NOTICE`. The only wording is the "internal use only - do not use" comment on the
  host-supplied-token mode (above). The terms of service live outside the repo and were not read
  (section 9). This document therefore makes no claim about whether another tool may use the
  sign-in.

## 8. Where the built-in prompt meets an appended rule set

Categories as in `docs/reference/claude-bridge.md` section 9: conflict, tension, risk, duplicate,
fixed, compatible. Item numbers are those of 2.5; "appended" means text in AGENTS.md (user
message), `developer_instructions` (developer message) or a hook.

| Item | Category and reason |
|---|---|
| 1 Identity: "You are Codex" | **Conflict** with a second identity or persona. Unlike Claude's preset it names no vendor policy, only the product |
| 2 Personality (5.5: vivid, playful; 6.x: opinionated collaborator) | **Tension**; removable (`personality = none` strips the section at `model_info.rs:50-60`) or replaceable |
| 3, 5, 18 Writing style, final-answer shape, file-link format | **Tension** with a fixed report schema and with `path:line` references; 6.x also requires repeating disclosures in the final answer |
| 4 Commentary rules | **Conflict** with "no user-facing questions mid-turn" if the appended rule says to ask during work |
| 6 `rg`, parallel reads, no chained echo separators | **Duplicate** of per-tool rules |
| 7 `apply_patch`, ASCII, no Python file IO | **Tension** with any harness that supplies its own edit tool; **fixed** for the model |
| 8 Dirty worktree and destructive actions | **Duplicate** of safety rules; **compatible** with "preserve unrelated changes" |
| 10 Frontend guidance (5.5 and 6.2 only) | **Conflict** with `gentle-design` as primary UI process (artboards under `design/<slug>/`, system fonts): Codex tells the model to build the usable app first and to verify with Playwright |
| 11 Autonomy, "implement unless asked a question" | **Tension** with "no approved requirement, no build" and "scope changes go to the contract first" |
| 12 "When to ask permission" (all GPT-6 entries, not 5.5 or 5.6) | **Conflict** with "people approve" (contract, merges, releases are the user's decisions), and with "never mark anything approved by inference": the template tells the model that the user's authorization carries over across turns and that local markdown rules do not automatically require approval |
| 13 "Do not invent requirements, rules, policies ... no approval flows" (6.x) | **Conflict** with any rule that adds a gate |
| 14 Mid-turn user messages steer the task | **Risk**: a harness notice or a hook note in that channel may be taken as the user |
| 15 Compaction is automatic, never hand off for context | **Conflict** with a context limit that says to delegate |
| 16 Skills catalog and "user instructions take precedence over a skill" | **Compatible**; **duplicate** of a skills section |
| 2.6 Permissions, collaboration-mode and environment messages | **Fixed**: the harness writes them from settings; appended text cannot remove them without config toggles |
| Hook `additionalContext` | **Compatible**, but arrives as `developer`, so it ranks above AGENTS.md |
| AGENTS.md precedence | **Risk**: in the live templates nothing says AGENTS.md is overridden by system or developer text, nor that deeper files win; only the legacy `prompt.md:17-27` does |
| Memory and "do not create planning documents" | No equivalent text in the live templates (searched section headings of all 14); **compatible** with task-file rules. The `ext/memories` feature has its own templates (`ext/memories/templates/memories/read_path.md`) and was not read |
| Output of a denied tool call | `PreToolUse` block returns a "Command blocked by PreToolUse hook" error to the model (4.1); the templates say nothing about how to react, **no conflict** |

## 9. Not verified

- The pages on `developers.openai.com` that the repo's docs point to (AGENTS.md guide, config
  reference, auth, security, exec policy, slash commands, skills) were not read; statements about
  behaviour there are not made.
- Whether the live account catalog (`/models`) returns the same templates as the bundled
  `models.json`; the bundled file was read, the fetch path (`manager.rs:831`) was not run.
  Model slugs such as `gpt-6.2-sol` are taken from the file; their availability is unknown.
- The exact order of all messages in `input` beyond what `client.rs:1275-1302` and
  `prompt_caching.rs:433,452` show; the full world-state render order was not traced.
- Whether base instructions and AGENTS.md are re-sent after a remote (V2) compaction; whether
  replacing the template removes the 2.6 fragments (read from config flags, not run).
- Which tools are hookable by `PreToolUse` (only that the registry asks each tool for a payload,
  `core/src/tools/registry.rs:177-200`). The `Stop` hook semantics are inferred from the schema.
- Whether the global `AGENTS.md` is subject to `project_doc_max_bytes` (no use found).
- Existence of custom prompt files (`~/.codex/prompts`): no code found, not proof of absence.
- Whether a third party can load `ext/*` extensions or plugins' hooks without a trust step
  beyond the fingerprint check (`plugin_trust.rs` not read).
- Whether the legacy `core/*_prompt.md` files and `core/templates/agents/orchestrator.md`,
  `core/templates/collab/experimental_prompt.md` are used by any build target (the search covered
  `*.rs`, `*.md`, `*.toml`, Bazel files by name; dynamic construction of the file name was not
  excluded).
- Third-party use of the ChatGPT sign-in: no source or README text found (section 7); terms not read.
- Line numbers inside `models.json` point to the single JSON line holding the template string; the
  itemized text was read from a JSON parse, not from line ranges. Byte counts come from that parse
  (`len(text.encode())`), not from `wc` on a plain-text file.
