# OpenCode (coding agent) — platform reference

Research snapshot: 2026-11-25. Subject: `anomalyco/opencode` at tag **v2.4.1** (`git describe --tags --exact-match` = `v2.4.1`, commit `6f0514052a3c`), read from a shallow clone. Not run, not installed.

Task: `odd/tasks/reference-agents.md` T2 (S1, S2). Purpose: evidence for writing a rule set that is appended to this agent without contradicting it.

## Evidence labels

- **[src]** read in the clone. Paths are relative to the clone root and written `opencode/<path>:<line>`; the root is the `opencode/` directory of the session scratch folder named in the task document.
- **[doc]** read in the documentation shipped in the same clone (`opencode/services/site/src/docs/...`, `opencode/specs/v2/...`, `opencode/CHANGELOG.md`).
- **[inferred]** a conclusion drawn from [src] or [doc], not stated by either.
- **[unverified]** not confirmed by any source read. Collected in section 9.
- Token estimates are bytes divided by four. Byte counts come from `wc -c` on the files, or on the line range for text embedded in a `.ts` file (marked "range", includes the surrounding code syntax).

## Summary

1. v2.4.1 is a rewrite. `packages/opencode/` (the v1 location) no longer exists. The agent logic is in `opencode/packages/core/src/`, the CLI in `opencode/packages/cli/`, the plugin API in `opencode/packages/plugin/`. The v1 docs are still shipped under `opencode/services/site/src/docs/v1/`, so read a docs path before trusting it for v2. [src]
2. The built-in prompt is small: the default is **1,035 bytes** (about 259 tokens). Five model-family variants (GPT, GPT "astra", Kimi, Meta "muse", Arcee "trinity") **replace** it, selected by substring of the model id; Claude models get the default plus a 300-byte append. A DeepSeek model id matches none of them [inferred] and gets the default.
3. A custom agent's `system` **replaces** the base prompt entirely (and switches off the per-model variants and the Claude append). There is no configuration key that only appends to it. The way to append is a plugin `context` hook or an instruction file. [src]
4. Instruction files (`AGENTS.md`, with `CLAUDE.md` as a fallback) go into the **second system part**, after the base prompt and after MCP/skill/reference guidance, before the date and environment block. Changes during a session arrive as later messages wrapped in `<system-update>`; nested files arrive as user-role synthetic messages after a `read`. [src]
5. A plugin can block a tool call before it runs (`execute.before` failing with `Tool.Error`), rewrite or append to the system prompt and the message list (`context` hook), and inject persisted messages (`session.synthetic`). Permissions are enforced in code: the default policy is **allow everything** except `.env` reads, which ask. [src]
6. The harness itself tells the model that `<system-update>` blocks are harness instructions to be followed. Plan mode is delivered that way, not by a different system prompt. [src]
7. Subagents run in the background as child sessions; default depth is 1 (a subagent cannot start another). [src]
8. Compaction is automatic by default, runs a background summary ahead of time, and does **not** summarize instruction files (they are rebuilt each request). Prompt caching is on by default with up to four breakpoints. [src]
9. A built-in **Claude Agent** provider runs the user's own `claude` binary through Anthropic's Agent SDK and uses its Claude Code login (subscription, API key or cloud account). In that provider **OpenCode's base prompt is dropped** and Claude Code's `claude_code` preset is used with OpenCode's agent role and instructions appended. The source and docs ship open questions about Anthropic's terms for this; the v1 provider docs say Anthropic prohibits using Pro/Max logins through plugins. [src][doc]

---

## 1. Identity

| Item | Value | Evidence |
|---|---|---|
| Version | 2.4.1 (`opencode`, `@opencode/cli`, `@opencode/plugin`, core) | `opencode/package.json:4`, `opencode/packages/cli/package.json:4`, `opencode/packages/plugin/package.json:4` |
| License | MIT, "Copyright (c) 2025 opencode" | `opencode/LICENSE:1-3`, `opencode/packages/cli/package.json:6` |
| Language and runtime | TypeScript on Bun (`bun@1.4.4`), Effect library; a Rust CLI crate also exists under `packages/cli-rs` | `opencode/package.json:6-7`, `opencode/packages/` listing |
| Install | `curl -fsSL https://opencode.ai/v2/install \| bash`; `npm i -g @opencode/cli@latest`; `brew install anomalyco/tap/opencode-v2`; also pacman, mise, nix | `opencode/README.md:49-60` |
| Shape | A server (background service) plus clients (TUI, desktop, web). Sessions, instructions and plugins live in the server | `opencode/AGENTS.md:1-9` (live TUI testing against "the currently elected `opencode` background server") |
| Default branch | `dev` | `opencode/AGENTS.md` ("The default branch is `dev`") |
| Global config directory | `$XDG_CONFIG_HOME/opencode` or `~/.config/opencode`; `OPENCODE_CONFIG_DIR` overrides | `opencode/packages/util/src/global-roots.ts:5-15`, `opencode/packages/util/src/global.ts:79` |
| Config file names | `opencode.json`, `opencode.jsonc` | `opencode/packages/core/src/config/discovery.ts:13` |

The repository's own `opencode/AGENTS.md` (the instructions for working on OpenCode, not for users of it) is unrelated to what the agent sends to a model.

---

## 2. The built-in system prompt

### 2.1 Where it is authored and assembled

- Base text: `opencode/packages/core/src/session/runner/prompt/system.txt` (1,035 B), loaded by `SessionSystemPrompt.make` (`opencode/packages/core/src/session/system-prompt.ts:3-7`). `render` replaces the single placeholder `${OPENCODE_TOOL_GUIDANCE}` with up to four tool-dependent bullets (shell, write, edit) (`system-prompt.ts:9-28`). [src]
- Assembly per request: `baseTranscript` builds `system = [ agent.system ?? default prompt , instructions ]`, dropping empty parts (`opencode/packages/core/src/session/model-request.ts:117-126`). So the prompt array has **two parts** before any hook runs: part 0 is the prompt, part 1 is all instruction sources joined. [src]
- Per-model variants are applied afterwards by internal plugins hooked on `context`, `compaction` and `generate` (`opencode/packages/core/src/plugin/optimize.ts:59-83`). Each one: looks up the model, returns if the template does not match, **returns if the agent has its own `system`** (`optimize.ts:72`), then rewrites part 0 (`optimize.ts:73-77`). Mode `override` replaces part 0 with the rendered template; mode `append` adds the template after the existing text (`optimize.ts:76`). [src]
- A model-identity part is then inserted at index 1: `# Your Model` with name, provider id and model id (`opencode/packages/core/src/plugin/identity.ts:10-17`, `identity.ts:25`). It is added for every agent, including agents with their own `system`. [src]
- One more conditional line is appended to the end of the system parts when a session-move tool is available: advice to move the session into a new worktree (`opencode/packages/core/src/tool/plugin/opencode.ts:102-111`). [src]
- The title, summary and compaction requests are built by the same path with the hidden agents `title`, `summary`, `compaction` (`opencode/packages/core/src/plugin/agent.ts:96-116`). `title` and `summary` have their own `system` text; `compaction` has none, so it uses the default prompt plus the compaction request text (section 6). [src]

### 2.2 Which prompt each model gets

Selection is by lower-cased substring of `model.id`, independent of provider (`optimize.ts:16-43`). Registered in `optimize.ts:43` and in the internal plugin list (`opencode/packages/core/src/plugin/internal.ts:284`).

| File | Bytes (≈ tokens) | Selected when | Mode | Evidence |
|---|---|---|---|---|
| `session/runner/prompt/system.txt` | 1,035 (≈259) | No variant matched, or the agent has no variant. Includes any DeepSeek id [inferred] | base | `system-prompt.ts:3`, `model-request.ts:117-121` |
| `plugin/system-prompt/gpt.txt` | 2,851 (≈713) | id contains `gpt` and not `astra` | override | `optimize.ts:16-20` |
| `plugin/system-prompt/gpt-astra.txt` | 4,104 (≈1,026) | id contains `gpt` and `astra` | override | `optimize.ts:19` |
| `plugin/system-prompt/kimi.txt` | 8,978 (≈2,245) | id contains `kimi` | override | `optimize.ts:32-34` |
| `plugin/system-prompt/trinity.txt` | 7,961 (≈1,990) | id contains `trinity` | override | `optimize.ts:35-37` |
| `plugin/system-prompt/meta.txt` | 8,132 (≈2,033) | id contains `muse`; `{{MODEL_NAME}}` replaced by the model's name | override | `optimize.ts:38-41` |
| `plugin/system-prompt/anthropic.txt` | 300 (≈75) | id contains `claude` | **append** to the base | `optimize.ts:22-30` |

All paths in the table are under `opencode/packages/core/src/`. Files `gpt.txt`, `gpt-astra.txt`, `kimi.txt`, `meta.txt`, `trinity.txt`, `anthropic.txt` are in `plugin/system-prompt/`. [src]

Notes:
- The override variants (GPT, astra, Kimi, Trinity, Meta) are full prompts of their own; they replace the base text, they do not add to it. Each still gets the tool guidance placeholder rendered (`optimize.ts:75`) where the template contains it (gpt, gpt-astra and the base contain `${OPENCODE_TOOL_GUIDANCE}`; kimi, trinity and meta do not [src]).
- The identity part and the instruction part (part 1 before the insertion) follow every variant.
- Separately, with the Claude Agent provider none of these is sent: see section 7.2.

### 2.3 What each prompt tells the model

The base prompt (`system.txt`, 16 lines) and the shared first lines of the GPT variants:

| # | Item | Where |
|---|---|---|
| B1 | It is "an AI agent running in OpenCode, a coding agent harness"; help the user with the tools available | `system.txt:1` |
| B2 | Responses are rendered as GitHub-flavored Markdown | `system.txt:4` |
| B3 | `<system-update>` blocks are harness instructions, not user content: read and follow them | `system.txt:5` |
| B4 | Background work arrives as user-role messages containing `<background-result>` XML; they are not the user; never reproduce the XML | `system.txt:6` |
| B5 | Prefer parallelizing independent tool calls | `system.txt:7` |
| B6 | Tool guidance bullets: prefer dedicated tools over shell; no chained `echo "===="` separators; write for new files, edit for targeted changes with `oldString` unique or `replaceAll` | `system-prompt.ts:11-26` |
| B7 | Use clear file paths; keep responses clear and concise, avoid jargon | `system.txt:11-12` |
| B8 | Keep changes consistent with surrounding code; treat unfamiliar files or changes as possible user work and investigate before deleting or overwriting | `system.txt:14-16` |

Variants, as differences from the base (items are summaries, not quotations):

| File | What it adds or changes | Evidence |
|---|---|---|
| `gpt.txt` | Same B1-B5 and B8. Adds: an "intermediate commentary" channel (concise updates only when they add information; new messages during work steer the active task rather than replace it; never put a final answer or blocking question in commentary); final answer leads with the outcome; **do not spawn subagents unless the user or applicable AGENTS.md/skill instructions explicitly ask**; do not revert or discard changes you did not make, never run destructive git commands unless clearly asked, prefer non-interactive git; do not infer authorization for work beyond the request | `gpt.txt:14-40` |
| `gpt-astra.txt` | Same as gpt plus: do not use a skill on keywords alone; state the main point early; avoid "X, not Y" framing; **bias towards action**: "can you…" / "help me…" are instructions, do not stop at a plan or an offer, do not settle for a partial solution; no unsolicited warnings, disclaimers, approval flows or compliance checklists for hypothetical risk; do not write tests for reversible low-impact changes; run appropriate tests once, then stop broadening; same no-subagents rule. It has no destructive-actions section | `gpt-astra.txt:8-46` |
| `kimi.txt` | Identity "OpenCode, an interactive general AI agent". MUST use tools to change files, not describe solutions; use the `subagent` tool for focused subtasks with a complete prompt; parallel tool calls "HIGHLY RECOMMENDED"; `<system-update>` tags are authoritative directives the model MUST follow; reply in the user's language; minimal changes; follow existing style; **never run `git commit`/`push`/`reset`/`rebase`; ask each time even if the user confirmed earlier**; research guidance; **not sandboxed**, be extremely careful, never touch files outside the working directory without being told; explains `AGENTS.md` and says the model **MUST update AGENTS.md files if it changes anything they mention**; "never give the user more than what they want", "keep it stupidly simple" | `kimi.txt:1-96` |
| `trinity.txt` | A Claude-Code-1.x-style prompt: concise, fewer than 4 lines of text, no preamble or postamble, examples (`2+2` → `4`), no emojis, **proactive only when asked**, **no comments in code unless asked**, mimic conventions and never assume a library exists, run lint and typecheck after a task, **NEVER commit unless explicitly asked**, tell the model that `<system-update>` tags carry reminders and are not user input, prefer the subagent tool for file search, use the question tool when the request is vague, cite `file_path:line_number` | `trinity.txt:1-98` |
| `meta.txt` | Identity "OpenCode… powered by {{MODEL_NAME}}… trained by Meta MSL"; short answers; no emojis; `file_path:line_number`; never guess URLs; professional objectivity; **verification** (run code, evidence before synthesis, state discrepancies, state all hypotheses tried); **never create files unless necessary, prefer editing, including markdown**; keep active user corrections across turns; `read` for files instead of cat; use `subagent` proactively for independent workstreams; `webfetch` redirect handling; "when `plan` mode is active you will see a `<system-update>` about it"; no long chain-of-thought in code comments | `meta.txt:1-56` |
| `anthropic.txt` | Appended after the base: match surrounding comment density, add none where the code has none; user and project instructions take precedence over this | `anthropic.txt:1-2` |

### 2.4 Other fixed texts the harness sends

These are not the system prompt, but they reach the model and an appended rule set shares the context with them.

| Text | Bytes (≈ tokens) | Delivered as | Evidence |
|---|---|---|---|
| Plan-mode enter reminder (`<system-update>`: discuss the plan in conversation; do not create plan files unless asked; edit only under `~/.opencode/plan`; stay in Plan mode until the user switches agents; if asked to implement, tell them to switch) | range 488 (≈122) | persisted synthetic user message | `plugin/plan.ts:14-21,57-73,75-92` |
| Plan-mode leave reminder (restrictions no longer apply) | range 212 (≈53) | same | `plan.ts:23-25` |
| Fork notice (`<fork-notice>`: this is a fork; the original keeps going; do not wait for or redo the original's background work; check shared state before changing it) | range 1,073 (≈268) | synthetic message on fork, can be disabled with `-opencode.fork-notice` | `plugin/fork-notice.ts:6-13`, `docs/content/plugins.mdx:85` |
| Max-steps text ("CRITICAL - MAXIMUM STEPS REACHED… respond with text only") | range 785 (≈196) | sent when an agent reaches `steps`; tools removed | `session/runner/max-steps.ts:1-16`, `docs/content/agents.mdx:288-294` |
| Compaction request (template with Objective / Requirements / Decisions / Work State / Next Move / Relevant Files / Important Context, plus rules) | range 2,232 (≈558) | the compaction model request | `session/compaction.ts:170-211,213-243` |
| Skill guidance listing | dynamic | part of instruction part (section 3) | `skill/instructions.ts:23-33` |
| Subagent tool description and child kickoff line "You are a subagent spawned by another session." | description ≈ 5 lines | tool description; first user message of the child | `tool/plugin/subagent.ts:51-57,170-173` |
| Goal texts (`/goal`: kickoff 804 B, continuation 586 B, reminder 264 B, judge 1,315 B; the objective is wrapped in `<untrusted_objective>` and the model is told to show evidence) | 2,969 total | user messages and a reviewer request | `plugin/goal/*.txt`, `plugin/goal.ts:10-13` |

Built-in agent prompts (in code, not `.txt`): `explore` 680 B range, `title` 1,830 B range, `summary` 673 B range (`plugin/agent.ts:7-50`). `explore` says search and analyze only, never create or modify files including temporary ones, shell read-only, absolute paths in the answer (`agent.ts:7-17`). `title` and `summary` are single-purpose naming and PR-description-style prompts. `general` and `build` have no `system`. [src]

Built-in commands and skills (each a user-message template or a skill body): `/init` 3,420 B, `/review` 4,579 B, automation 397 B (`plugin/command/*.txt`, `plugin/command.ts:28-54`); built-in skills `opencode` 13,208 B and `report` 4,370 B (`plugin/skill/*.md`, `plugin/skill.ts:30-47`). [src]

The text that the model sees in the instruction part when present: `Today's date: <date>` and an `<env>` block (working directory, workspace root, whether it is a git repo, platform, and a preferred temp directory) (`opencode/packages/core/src/instructions/builtins.ts:25-52`). [src]

### 2.5 Tools offered

The tool list is the dynamic part of the request. Internal plugins register: `edit`, `glob`, `grep`, `image generate`, `video generate`, an `opencode` namespace of self-management tools, MCP event/resource tools, `question`, `read`, artifact, automation, machine, session-interrupt, session-search tools, `shell`, `skill`, `subagent`, `todo`, `webfetch`, `websearch`, `write`, and `patch` (`opencode/packages/core/src/plugin/internal.ts:265-310`). Some models see a "Code Mode" `execute` tool instead of direct calls (`session/context.ts:171-181`, the `codemode` options). The count of tools sent to a given model was not enumerated. [src][unverified]

---

## 3. Instruction channels

### 3.1 Instruction files (`AGENTS.md`, `CLAUDE.md`, configured files)

| Aspect | Behaviour | Evidence |
|---|---|---|
| Names | `AGENTS.md`; `CLAUDE.md` is read **only in a directory that has no `AGENTS.md`** | `instruction-discovery.ts:129-136`, `docs/content/instructions.mdx:42-46` |
| Global | `<global config dir>/AGENTS.md` (default `~/.config/opencode/AGENTS.md`); if missing, `~/.claude/CLAUDE.md` stands in. Only the first one that exists is read | `config/plugin/instruction.ts:41-45,82-90` |
| Project | From the working directory up to the project root (or up to the home directory when the workspace is under home): every `AGENTS.md`/`CLAUDE.md` found, **nearest first**, deduplicated | `instruction.ts:36-40,92-100`; `util/src/fs-util.ts:148-170` (`up` walks child to parent); `instructions.mdx:12-36` |
| If the workspace is outside the project root | Only the global file | `instruction.ts:39`, `instructions.mdx:38` |
| Configured | `instructions` array of relative paths, globs, `~/` paths, absolute paths, or http(s) URLs (5 s fetch timeout; a failed fetch keeps the last copy). Loaded **after** the `AGENTS.md` files, in list order | `instruction.ts:102-185`, `schema/src/config.ts:101`, `instructions.mdx:107-132` |
| Final order | global, project (nearest first), configured | `instruction.ts:205` |
| Conflict resolution | None: "OpenCode combines the files and does not resolve conflicts between them" | `instructions.mdx:38` (section "Scope") |
| Size limit | No size limit or truncation found on `AGENTS.md`, `CLAUDE.md` or configured instructions in the code read; the only limit seen is 256 KiB per API-supplied instruction entry | `instruction.ts:69-80` (reads whole file); `schema/src/instruction-entry.ts:30` |
| Switches | `OPENCODE_DISABLE_PROJECT_CONFIG=1` (no project discovery), `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` (no `CLAUDE.md`), `OPENCODE_DISABLE_CLAUDE_CODE=1` (also no `.claude` skills) | `instructions.mdx:48-50`, `opencode/packages/cli/src/server-process.ts:125-138` |
| Prefix on each file | `Instructions from: <path>` then the content | `instruction-discovery.ts:138-140` |

**Where they enter the model request:**
- Initial load: part 1 of the system array, joined with blank lines (`model-request.ts:123-126`, `instructions/index.ts` `join`). The order inside that part is: Code Mode catalog, MCP guidance, project references, skill guidance, machines, `AGENTS.md` and configured files, date and environment, session entries supplied through the API (`session/context.ts:202-211`; `instructions.mdx:70-83`). The comment there says the order is "most to least shared across sessions" for caching. Consequence: **instruction files sit after the base prompt and near the end of the system text, before only the date/env block**. [src]
- Changes during a session: the file is watched; the next request carries an "instruction update" as a **system-role message in the chronological history** (`session/generate.ts:64`, `session/instruction-state.ts:44-58`). For AI SDK providers that role is lowered to a user message wrapped in `<system-update>…</system-update>` (`opencode/packages/core/src/aisdk.ts:537-547`, `opencode/packages/ai/src/protocols/shared.ts:227-228`). Changed files are sent as a unified diff when it is shorter than the full text (`instruction-discovery.ts:142-164`). [src]
- Nested files: after a successful `read` of a file or directory, `AGENTS.md`/`CLAUDE.md` files between the target and the working directory are loaded as a **synthetic user-role message** `Instructions from: …` with description `Loaded <paths>` (`tool/plugin/read.ts:141-163`, `session/instructions.ts:75-80`). They are deduplicated while the entry is in visible history; after compaction or revert they can load again (`session/instructions.ts:36-45`, `instructions.mdx:62-64`). Edits to a nested file are not detected after loading (`instructions.mdx:64`). [src][doc]
- After compaction the initial instructions are not lost: they are rebuilt each request, and the compaction prompt tells the summarizer to leave them out because "the next agent receives current versions of all of these separately" (`session/compaction.ts:213`). [src]

### 3.2 Skills

- Sources: `skill`/`skills` directories under each config directory (`.opencode`, global config, and so on); entries of the config `skills` array (paths or http(s) URLs); `.claude/skills` and `.agents/skills` (project and `~/`) unless Claude compatibility is off (`config/plugin/skill.ts:80-95`, `config/plugin/compatibility.ts:34-60`, `config/discovery.ts:150-165`). Format: `SKILL.md` with frontmatter. Built-ins `opencode` and `report` (`plugin/skill.ts`). [src]
- Delivery: **a listing** (id, name, description) goes in the instruction part of the system prompt, with the text "Use the skill tool to load a skill when a task matches its description" (`skill/instructions.ts:23-33`). Skills whose permission is denied or whose `autoinvoke` is false are not listed (`skill/instructions.ts:59-66`). The body arrives later as the `skill` tool result (`tool/plugin/skill.ts`) or, when the user invokes it, as a user message with a `<skill_content>` block (`skill/instructions.ts:27-28`, `session/runner/to-llm-message.ts:261-264,278`). [src]

### 3.3 Custom agents and modes

- A custom agent is a Markdown file in an `agent`/`agents` directory (any config directory; subdirectory names become part of the id) or in a `mode`/`modes` directory (forced to `primary`), or an entry under config `agents` (`config/plugin/agent.ts:21-26,95-125,144-188`). The Markdown body becomes `system`. Fields: `model`, `request`, `system`, `description`, `mode` (`primary`/`subagent`/`all`), `hidden`, `color`, `steps`, `permissions`, `disabled` (`agent.ts:34,81-110`; `schema/src/agent.ts:21-34`). [src]
- Legacy v1 files (fields like `prompt`, `tools`, `permission`) are migrated; the docs say not to use them in new files (`agent.ts:166-176`, `docs/content/agents.mdx:348`). [src][doc]
- `system` **replaces** the base prompt: "A non-empty value replaces the provider's base prompt for that agent". Instruction files, skills and references are still added (`agents.mdx:232-242`; `model-request.ts:117-126`). [src][doc]
- Delivery: part 0 of the system array. Per-model variants are skipped for such an agent (`optimize.ts:72`). [src]

### 3.4 Commands

- Markdown files in `command`/`commands` directories or config `commands` entries; each has a `template`, optional `agent`, `model`, `subagent`/`subtask` flag (`config/plugin/command.ts:20-119`, `schema/src/config/command.ts`). Built-ins: `/init`, `/review`, an automation command, `/goal`, plus one command per MCP prompt named `<server>:<prompt>` (`plugin/command.ts:28-82`, `plugin/goal.ts:38-41`). [src]
- Delivery: the expanded template is sent as a **user prompt** (`ctx.session.prompt`, `plugin/command.ts:33-40`), or as a prompt to a child session when the command is a subagent command (`config/plugin/command.ts:73-80`). Templates can run shell expansions (`evaluateTemplate`, `config/plugin/command.ts:69,167`); the details were not read. [src][unverified]

### 3.5 Configuration

- Keys that exist on the config object: `shell`, `model`, `default_agent`, `update`, `share`, `enterprise`, `username`, `timezone`, `automations`, `permissions`, `policies`, `agents`, `snapshots`, `watcher`, `formatter`, `lsp`, `media`, `tool_output`, `mcp`, `compaction`, `skills`, `commands`, `instructions`, `references`, `websearch`, `plugins`, `worktree`, `warming`, `providers`, `experimental` (`opencode/packages/schema/src/config.ts:26-120`). **There is no key that sets or appends to the global system prompt.** [src]
- Discovery order of config sources: platform system directory (`/etc/opencode`, `/Library/Application Support/opencode`, `%ProgramData%\opencode`), macOS MDM preferences, global directory, explicit file, project `opencode.json(c)` and `.opencode` directories up the tree (`config/discovery.ts:25-40,58-170`). Precedence between documents was not traced beyond the comment "Eligible sources in priority order". [src][unverified]
- Per-agent and per-model request settings (`request.headers`, `request.body`, provider settings) go to the provider, not into the prompt (`schema/src/agent.ts:24`, `agents.mdx:344-345`). [src][doc]

### 3.6 MCP

- Servers under `mcp.servers` (local command or remote URL with OAuth by default) (`docs/content/mcp-servers.mdx:26-50`). Tools, prompts and resources are exposed; server **instructions** go into the instruction part (`session/context.ts:190,206`, `mcp/instructions.ts`). MCP tool calls call `permission.assert` (`opencode/packages/core/src/tool/mcp.ts:63`). [src][doc]

---

## 4. Enforcement channels

### 4.1 Permissions (in code)

| Aspect | Behaviour | Evidence |
|---|---|---|
| Rule shape | ordered list of `{ action, resource, effect }`, effect `allow` / `deny` / `ask`; wildcard `*` and `?`; **last matching rule wins**; no match means `ask` | `permission.ts:102-114`, `docs/content/permissions.mdx:57` |
| Default for every agent | `*` allow; `read *.env` ask; `read *.env.*` ask; `read *.env.example` allow. So by default **nothing prompts** except `.env` reads, and external-directory access is not asked either | `schema/src/agent.ts:44-49`, `permissions.mdx:213-240` (Defaults, "Because no default rule asks for `external_directory`…") |
| Built-in agent deltas | `build`: allow `question`. `plan`: allow `question`, deny `edit`, allow `edit` under `~/.opencode/plan`. `general`: deny `question` and `subagent`. `explore`: deny all except shell, grep, glob, webfetch, websearch, read (`.env` ask), external directories. `title` and `summary`: deny all | `plugin/agent.ts:55-116`, `plugin/plan.ts:33-42` |
| Where rules come from | agent rules + session rules (`permission.ts:187-193`); config top-level `permissions` are **pushed after** the built-in rules onto every agent, then per-agent config rules (`config/plugin/agent.ts:64-72,101-103`); docs: "Global `permissions` apply before agent-specific rules, so later agent rules can refine them" (`agents.mdx:183`) | as cited |
| Deny wins over saved approvals | A deny in the configured rules returns before saved "always allow" rules are consulted | `permission.ts:212-215` |
| Enforcement point | Each tool calls `permission.assert` itself (shell, read, edit, patch, glob, grep, skill, subagent, MCP, and so on). The decline travels as a defect so a tool cannot turn "no" into model-visible output | `tool/plugin/shell.ts:352`, `read.ts:78-85`, `patch.ts:207`, `permission.ts:284-318`, `tool/AGENTS.md:30`, `session/model-request.ts:439-443` (`executeTool` comment) |
| Can inject text | A `Permission.CorrectedError` (decline with feedback) carries the user's feedback to the model; `BlockedError` carries a `reason` | `permission.ts:79-93,284-297` |
| Policies | Separate binary layer (`provider.use`, `tool.use`, `mcp.use`, `skill.use`, `plugin.use`, `websearch.use`, integrations); never prompts; "only ever tighten"; managed and organization policy outrank user and project config; two built-in plugins ignore removals so a repository cannot switch off policy | `schema/src/config/policy.ts:5-30`, `docs/content/policies.mdx:5-12`, `docs/content/plugins.mdx:87-90` |
| OS sandbox | None found in the files read (matches for the word "sandbox" were incidental). The Kimi prompt states the environment "is not in a sandbox" | `plugin/system-prompt/kimi.txt:63` [unverified for the whole code base] |
| Unattended runs | A request that would ask is denied when nobody is present (schedules) | `permission.ts:72-75,227-239` |

### 4.2 Plugins and hooks

Plugins are in-process TypeScript (Effect) modules. Loaded from config `plugins` (npm package, version, or local directory) and from `.opencode/plugins/` and the global `plugins/` directory (`docs/content/plugins.mdx:6-72`). Each plugin id can be disabled with `-<id>` or a `-prefix.*` wildcard in the `plugins` list; built-in ids include `opencode.prompt.openai`, `opencode.prompt.anthropic`, `opencode.prompt.kimi`, `opencode.prompt.arcee`, `opencode.prompt.meta`, `opencode.prompt.identity`, `opencode.plan`, `opencode.agent`, `opencode.fork-notice` (`plugins.mdx:76-85`; ids at `optimize.ts:16-41`, `identity.ts:20`, `plan.ts:28`, `agent.ts:53`). Whether disabling the prompt plugins by id works as described was not exercised [inferred from the docs]. Hooks run **in registration order and mutate the same event object**; the order is built-in `pre` plugins, then SDK and instance (user) plugins, then built-in `post` plugins (`plugin/hooks.ts:88-96`, `plugin/supervisor.ts:151-155`). [src]

| Hook (domain.event) | Can block before the action | Can inject or rewrite text | Evidence |
|---|---|---|---|
| `tool.execute.before` | **Yes**: failing with `Tool.Error` rejects the call before the tool runs; can also replace `input` | The error message reaches the model as the tool failure | `plugin/src/effect/tool.ts:25-34,57-61`; `core/src/plugin/hooks.ts:23`; `core/src/tool.ts:162-173`; example `docs/.../effect.mdx:1480-1495` |
| `tool.execute.after` | No (cannot fail) | Can replace the result or the error | `tool.ts:36-54`, `core/src/tool.ts:191-215` |
| `permission.evaluate` | Yes, by setting `effect` to `deny` (or `allow`/`ask`) and a `message` | `message` surfaces as the block reason | `plugin/src/effect/permission.ts:79-92`, `permission.ts:218-226` |
| `session.context` | No | **Yes**: edit `system` (array of parts), `messages`, `tools` (delete or alter descriptions), `options` | `plugin/src/effect/session.ts:28-43`; `session/model-request.ts:292-310`; `docs/.../effect.mdx:1268-1300` |
| `session.compaction`, `generate`, `title` | No | Same edits for those requests; `compaction` and `title` can supply `result` and skip the model call | `session.ts:45-63`, `effect.mdx:1268-1272` |
| `session.prompt` | Not stated | Can edit the prompt before admission; `metadata`, `delivery` | `session.ts:14-20`, `migrate-v1.mdx:161-175` |
| `session.model.request`, `http.request`, `http.response`, `ws.*` | No | Change base URL, headers, request or response bodies. `http.*` never run for the Claude Agent provider | `session.ts:84-146`, `specs/v2/claude-agent-provider.md:169` |
| `experimental.model.resolve` | No | Swap the model for one request | `session.ts:72-82` |
| `retry`, `experimental.idle`, `fork` | No | `experimental.idle`: input admitted by the hook (a synthetic message) keeps the session running instead of going idle | `session.ts:148-222` |
| `shell.*` hooks (for example `create.before`) | Not read | Environment | `migrate-v1.mdx:162`; `plugin/src/effect/shell.ts` [unverified] |
| Domain calls available to plugins | — | `ctx.session.synthetic(...)` persists a user-role message; `ctx.session.prompt`, `switchAgent`, `generate`, `command`; `ctx.tool.transform` adds or edits tools; `ctx.agent.transform`, `ctx.command.transform`, `ctx.skill.transform`, `ctx.mcp`, `ctx.provider`, `ctx.integration` | `plugin/src/effect/plugin.ts:129-164`, `tool.ts:8-23`; in-tree example `plugin/plan.ts:44-92` |

Custom tools: a plugin registers a tool through `ctx.tool.transform(editor => editor.add({ name, description, input, output, execute }))` (`plugin/src/effect/tool.ts:8-23`, example `tool/plugin/skill.ts:35-62`). A plugin tool is subject to the same permission asserts only if it calls `permission.assert` itself; the Promise-based plugin API wraps declines (`session/model-request.ts:439-443`, `executeTool` comment). [src]

What the harness already does with these hooks, in-tree: `opencode.plan` injects and removes the plan reminder through `context` and `synthetic` and rewrites the denied-edit message (`plan.ts:44-73`); `opencode.prompt.*` rewrite part 0 (`optimize.ts`); `opencode.prompt.identity` inserts a part (`identity.ts`); `opencode.tools` appends a line (`tool/plugin/opencode.ts:102-111`); the Claude Agent plugin copies the instruction parts into the provider options (section 7.2). [src]

### 4.3 What a rule set cannot rely on

- No hook runs "at session start" with a different channel than those above; `fork` and `prompt` are the earliest events listed (`session.ts:207-223`). [src]
- A user plugin's `context` hook runs after the built-in prompt plugins (so it sees the final variant text in `system[0]`), but **before** built-in `post` plugins such as the config-driven ones; and, for the Claude Agent provider, after the plugin that copies instructions into provider options, so edits to `system` by a user plugin may not reach Claude (`provider.ts` plugins are in `pre`, user plugins follow). [inferred from `supervisor.ts:151-155` and `claude-agent/instructions.ts:92-102`]

---

## 5. Subagents and delegation

- Tool: `subagent` (v1 called it `task`; `docs/content/permissions.mdx:31`). Input: `agent`, `description`, `prompt`, optional `model` ("NEVER set this unless the user explicitly asks"), optional `sessionID` to continue a child (`tool/plugin/subagent.ts:30-49`). [src][doc]
- Behaviour: subagents **always run in the background** as child sessions; the call returns immediately with a `sessionID`; results come back as `<background-result kind="subagent">` user-role messages; the model is told not to poll (`subagent.ts:51-57`). The child's first message is "You are a subagent spawned by another session." followed by the prompt (`subagent.ts:170-173`). [src]
- Which agents: those with `mode` `subagent` or `all` that the parent's permissions do not deny with `subagent` (`subagent.ts:116-119,245-262`). Built-ins: `general` (broad tools, cannot launch subagents, no `system`) and `explore` (read-only, own prompt) (`plugin/agent.ts:63-94`, `agents.mdx:145`). A primary agent cannot be run as a subagent (`subagent.ts:116-119`). [src]
- Depth: default limit **1** (`experimental.subagent_depth`); a child that itself has a parent cannot spawn another (`session/subagent-depth.ts:9-20`, `subagent.ts:108-128`). [src]
- What the child sees: its own agent's `system` or the default/variant prompt for its model, plus the same instruction part (AGENTS.md etc.) as any session, and its own permissions: "the child uses its own configured permissions" (`agents.mdx:121-122`). [doc][inferred for the instruction part: instructions are loaded per session in `session/context.ts:186-211`]
- Model: the child inherits the parent's model unless the agent or the call sets one (`subagent.ts:177-180`, `agents.mdx:227`). [src][doc]
- The GPT variants forbid spawning subagents unless the user or AGENTS.md/skill instructions explicitly ask; the Meta and Kimi variants encourage them; Trinity prefers them for file search (section 2.3). [src]

---

## 6. Context handling

### 6.1 Compaction

| Aspect | Behaviour | Evidence |
|---|---|---|
| Default | On (`auto: true`), keep **15,000** tokens of recent text, background summaries on | `session/compaction.ts:266` |
| Config | `compaction.auto`, `compaction.background`, `compaction.keep.tokens`, `compaction.buffer` (percentage of the window "1%".."99%" or a token count) | `schema/src/config/compaction.ts:13-26` |
| Trigger | Estimated size passes a ceiling = window minus the larger of 15% of the window and 16,000 tokens (the 16,000 floor only for windows of 32,000 or more). Unknown window: automatic compaction never triggers; 200,000 assumed for sizing | `compaction.ts:126-136,1144-1156` |
| Background summary | Starts about 60,000 tokens before the ceiling, and only while the previous response's prompt cache (5 minutes unless the model sets `cache.ttl`) still has at least 30 s left; at most 2 failures before it stops trying | `compaction.ts:155-168` |
| Overflow | A "too long" rejection retries with shrinking targets 0.85, 0.7, 0.5, 0.35 of the rejected request | `compaction.ts:124` |
| What the summary contains | Template: Objective, Requirements, Decisions, Work State (Completed, Active, Blocked), Next Move, Relevant Files, Important Context; rules: terse bullets, exact paths and identifiers, carry forward unanswered requests verbatim, preserve commit/push/merge state, do not mention compaction | `compaction.ts:170-211` |
| Excluded | "Leave out instructions and setup the assistant was given… repository conventions, instruction files such as AGENTS.md, and environment details" | `compaction.ts:213` |
| After compaction | The summary replaces older messages; system parts (prompt, identity, instructions) are rebuilt for every request, so a rule set in `AGENTS.md` survives. Nested-file synthetic messages may drop out of history and be re-injected on a later read | `session/instructions.ts:36-45`, `model-request.ts:106-127` |
| Plugin control | `compaction` hook edits the request or supplies a `result`; the hook also runs the prompt plugins (`optimize.ts:80`) | `plugin/src/effect/session.ts:45-56` |
| Limit of steps | `agent.steps`: at the last step tools are removed and the max-steps text is sent | `agents.mdx:288-294`, `max-steps.ts` |

### 6.2 Output and window

Default output limit: the model's catalog output limit (32,000 when unknown), capped at 256,000, then fitted to the room left in the window (minimum 1,024); 1% of the window is left unused for the primary request (`session/model-request.ts:55-63,96-104`). Images in history are trimmed oldest-first when the inline total passes 25 MiB, down to 15 MiB, in steps chosen so the replaced prefix stays stable (`model-request.ts:50-51`, `boundImages`; the same file also holds `unsupportedMedia`). Media the model cannot take is replaced by an error text (`model-request.ts` `unsupportedMedia`). [src]

### 6.3 Prompt caching

- Default policy is `auto`: cache breakpoints on the **last tool definition, the first and last distinct system parts, and the conversation tail**, with a cap of four breakpoints; manual hints count against the cap (`opencode/packages/ai/src/cache-policy.ts:1-34`). With the two-part system array that means part 0 (the prompt) and the last part (instructions, plus anything a plugin appended) are both cache boundaries. [src][inferred for the mapping]
- Applied to protocols that honor inline markers: Anthropic messages, Bedrock, OpenRouter, and several others; OpenAI and Gemini rely on implicit caching (`cache-policy.ts:60-84`). Through gateways only `anthropic/` ids get the full policy, `qwen` gets system plus tail, everything else none (`cache-policy.ts:83-93`). [src]
- Lifetime: `model.cache.ttl` from the catalog when set (`session/model-request.ts:335`); 5 minutes assumed otherwise (`compaction.ts:157`). A `promptCacheKey` is derived from the session affinity id (`model-request.ts:334`), and request headers carry the session id (`model-request.ts:322-333`). [src]
- Design consequence stated in code: instruction sources are ordered "most to least shared across sessions so the baseline stays a reusable prompt-cache prefix"; plan-mode reminders are appended "near the tail so the cached prefix stays warm" (`session/context.ts:196-201`, `plan.ts:55-56`). Changes to `AGENTS.md` arrive as later messages rather than rewriting the system part (section 3.1). [src]

---

## 7. Authentication

### 7.1 Providers and sign-in methods

- Built-in provider plugins: Amazon Bedrock, Azure, Cerebras, ChatGPT/OpenAI, **Claude Agent**, Cloudflare AI Gateway and Workers AI, Databricks, DigitalOcean, GitHub Copilot, GitLab, Google Vertex, Kilo, LLM Gateway, LM Studio, Modal, Neon, Nvidia, Ollama, **OpenCode** (Console/Go/Zen), OpenRouter, Poe, SAP AI Core, Snowflake Cortex, vLLM, xAI, Zenmux (`opencode/packages/core/src/plugin/provider.ts:1-60`). Model catalog from a `models.dev` snapshot (`core/src/models-dev/snapshot.txt`, 9.9 MB). Direct provider packages for Anthropic and many others live in `opencode/packages/ai/src/providers/`. [src]
- Sign-in is by `/connect` (or `opencode auth login <provider>`). Methods seen: API key entry; **"Sign in with ChatGPT"** for ChatGPT Plus/Pro plans (OAuth with a dynamically registered client, scope `chatgpt.tokens.use.direct`, `core/src/plugin/provider/chatgpt.ts:23-29`, `docs/content/providers.mdx:31-37`); GitHub Copilot **device OAuth** (`providers.mdx:506-526`); Azure Entra ID through the Azure CLI (`providers.mdx:341-356`); OpenCode Go subscription (`providers.mdx:20-24`); MCP server OAuth (`mcp-servers.mdx`). [src][doc]
- Credentials are stored by OpenCode's credential service; the Claude Agent method stores none (next section).

### 7.2 Claude Agent provider (using a Claude subscription)

What it is [doc]: "The Claude Agent provider lets people use Claude models in opencode with their own Claude Code login. opencode runs the user's installed `claude` program through Anthropic's Claude Agent SDK." (`opencode/specs/v2/claude-agent-provider.md:5`).

Sign-in:
- The method is `claude-login`, labelled "Claude Code login (claude auth login)"; it "only records that the user chose Claude Code. The login itself belongs to `claude`, and the plugin never sees a token" (`core/src/plugin/provider/claude-agent/integration.ts:135-148`; spec lines 15-19). [src][doc]
- Requires Claude Code **2.1.248 or later** (`docs/content/claude-agent.mdx:6`, spec line 79); binary found on `PATH` or `OPENCODE_CLAUDE_PATH` (`claude-agent/claude/io.ts:23`). Any existing Claude Code login works: subscription, API key, cloud account (spec line 19). Skipped in hosted or remote workspaces (`claude-agent/index.ts:26-32`). [src][doc]

What the model receives through it [src]:
- OpenCode's prompt part 0 is **dropped**; Claude Code's own preset is used: `systemPrompt = { type: "preset", preset: "claude_code", append: ... }`. The appended text is, in order: `<runtime_info>You are running in OpenCode through the Claude Code harness. Mention this only when asked.</runtime_info>`; if the agent has its own `system`, `# Agent role (from OpenCode)` plus that text; then every instruction source **except** OpenCode's date and environment (`claude-agent/language-model/system-prompt.ts:9-23`, `claude-agent/instructions.ts:86-121`). The `# Your Model` identity part is among those forwarded because it is part of `system.slice(1)` [inferred from `instructions.ts:108-121`]. [src]
- Claude Code's own settings, `CLAUDE.md`, hooks, MCP servers, skills and memory are off; its built-in tools are off (`tools: []`) and OpenCode's tools are offered as MCP tools; OpenCode's permissions apply; OpenCode compacts, Claude Code's auto compaction is off (`claude-agent/claude/query-options.ts:12-34,94-100`; spec lines 54-64). [src][doc]
- Variables set or cleared: `CLAUDE_CODE_ENTRYPOINT=opencode` (the spec says the default `sdk-ts` label uses the five-hour plan limit about 1.8x faster, citing `anthropics/claude-code#97074`); `CLAUDE_CODE_SIMPLE` cleared because it "would skip the subscription login" (`query-options.ts:28-32`; spec lines 66, 81). [src][doc]
- The per-model OpenCode variants of section 2 never apply: "Chats follow Claude Code's base prompt, not opencode's built-in agent prompts. Custom agent prompts still apply" (spec line 167; `claude-agent.mdx` Limitations). [doc]

What the source and docs say about terms and risk (quoted, not interpreted):
- Naming: the SDK branding guidelines "allow 'Claude Agent' but do not allow 'Claude Code' as a product name" (spec line 13).
- Approach: "It only uses the public SDK. It never sits between Claude Code and Anthropic or changes Claude Code's requests." and "opencode never reads Claude Code's saved login" (spec lines 17-18).
- Open questions in the spec (lines 187-193): "Can we reuse cc credentials for usage endpoints? Also not allowed but everyone else does it."; "There are some reports online that claude -p and claude sdk users get less usage out of their claude subs than normal claude code. This is not documented or verified."; "Do we need to discuss anything here with anthropic or any kind of approval?"
- Cost display: a subscription login shows $0 because "your plan covers it" (`claude-agent.mdx` Cost table; `claude-agent/provider.ts` `priceSource`).
- Older, separate statement, in the **v1** provider docs shipped in the tree: "There are plugins that allow you to use your Claude Pro/Max models with OpenCode. Anthropic explicitly prohibits this. Previous versions of OpenCode came bundled with these plugins but that is no longer the case as of 1.3.0" (`opencode/services/site/src/docs/v1/content/providers.mdx:358-361`). The v2 provider page has no such sentence (search of `docs/content/` for "prohibit" returned nothing). [doc]
- Nothing in the source or docs quotes Anthropic's actual terms for Agent SDK use under a subscription. For Anthropic's published terms see `docs/reference/claude-bridge.md` section 8 rather than this document. [unverified here]

---

## 8. Where the built-in prompt would duplicate or contradict an appended rule set

Categories as in `docs/reference/claude-bridge.md` section 9: **conflict**, **tension**, **risk**, **duplicate**, **fixed**, **compatible**. Rows follow the 19 items of that section where an equivalent exists; OpenCode-specific rows follow. "Prompt" names the variant; with the Claude Agent provider, the Claude Code preset applies instead and claude-bridge section 9 applies in full, in addition to row O-17. Statements about conflict are judgments about a hypothetical appended rule set, labelled [inferred]; the quoted prompt content is [src].

| # | claude-bridge item | OpenCode equivalent (prompt, line) | Category |
|---|---|---|---|
| 1 | Identity and "own judgment" | Base: "an AI agent running in OpenCode, a coding agent harness" (`system.txt:1`). Kimi: "You are OpenCode, an interactive general AI agent" (`kimi.txt:1`); Meta and Trinity name OpenCode too (`meta.txt:1`, `trinity.txt:1`) | **Conflict** with a second persona or product name in an appended rule set; **tension** with "own judgment" is absent in base (no such phrase) |
| 2 | Security policy | None in the base or in GPT/Kimi/Trinity/Meta (Trinity only: never expose or log secrets, `trinity.txt:67`). Content refusals come from the model, not from this prompt | Nothing to contradict; a rule set must supply its own. **Compatible** |
| 3 | Markdown output, `path:line` | Base: Markdown rendering (`system.txt:4`); Trinity and Meta: `file_path:line_number` (`trinity.txt:93`, `meta.txt:10`) | **Duplicate** |
| 4 | Denied tool call means the user declined | No text in any prompt. Declines surface as defects/tool errors (`permission.ts:284-318`) | **Compatible**; a rule set should say how to react, since the prompt does not |
| 5 | System/hook messages carry the user's authority | `<system-update>` blocks "are harness instructions, not user-authored content. Read and follow them" (`system.txt:5`); Kimi: "authoritative system directives that you MUST follow" (`kimi.txt:17`); Trinity: "useful information and reminders. They are NOT part of the user's provided input" (`trinity.txt:80`) | **Risk**: any text a plugin or harness wraps in `<system-update>` is told to be followed. An appended rule set that sends its own notices through that wrapper gains that authority; one that does not, does not |
| 6 | Mid-turn messages are from the user | GPT: "treat new messages received during ongoing work as steering the active task rather than replacing it" (`gpt.txt:18`) | **Tension** with a rule that treats a late message as a replacement task; **compatible** otherwise |
| 7 | Prefer dedicated tools; parallel calls | Base: "Prefer dedicated tools over shell commands", "Prefer parallelizing independent tool calls" (`system.txt:7`, `system-prompt.ts:13`); Kimi, Meta, Trinity repeat | **Duplicate** |
| 8 | Pronouns | Not present | **Compatible** (nothing to duplicate) |
| 9 | Confirm irreversible actions | GPT: do not revert others' changes, never run destructive git commands unless clearly asked, ask if scope unclear (`gpt.txt:36`); astra: no unsolicited approval flows or checklists (`gpt-astra.txt:39`); Kimi: never git-mutate without asking, **ask each time even if confirmed earlier** (`kimi.txt:46`); Trinity: never commit unless asked (`trinity.txt:78`); base: investigate unfamiliar files before overwriting (`system.txt:16`) | **Duplicate** with a "confirm first" rule. **Conflict** between astra's "no approval flows… due to hypothetical risk" and any rule demanding confirmations; **tension** between Kimi's "ask each time, even if earlier confirmed" and a rule that grants durable or per-session approval, and between Kimi/Trinity "never commit unless asked" and "make work-unit commits without asking" |
| 10 | Report outcomes faithfully | Meta: evidence before synthesis, state discrepancies and all hypotheses (`meta.txt:17-20`); GPT final answer "lead with the outcome" (`gpt.txt:24`) | **Duplicate** (Meta); **compatible** |
| 11 | Model identity / newest models | Identity part `# Your Model` name, provider id, model id (`identity.ts:10-17`); Meta: "powered by {{MODEL_NAME}}… trained by Meta MSL" (`meta.txt:1`) | **Duplicate** of any model-name line; no "use the latest models" advice (no tension with a free-tier or other-provider rule) |
| 12 | Context is summarized automatically; do not hand off | Not in any prompt; Trinity and Meta push subagents to save context (`meta.txt:39`, `trinity.txt:84`) | **Tension** only with a rule that forbids delegation; GPT forbids subagents unless asked (`gpt.txt:32`, `gpt-astra.txt:46`) |
| 13 | Act once there is enough information; recommend, do not survey | astra: "bias towards action… do not stop at acknowledging capability, proposing a plan, or offering to continue" (`gpt-astra.txt:19-21`); Kimi: "decisively", "ask for clarification if unclear" (`kimi.txt:27,93`); Trinity: "when the request is vague, use the question tool… before reading files" (`trinity.txt:86`); Trinity: strike a balance, do not jump into actions when asked how to approach something (`trinity.txt:55-59`) | **Conflict** within OpenCode's own variants: astra and Trinity disagree on when to ask. A rule set that says "explore first, ask one question" fits Trinity, **conflicts** with astra |
| 14 | Content rule about games | None | n/a |
| 15 | Do not stop while work is owed | astra: "Continue until the user's intended goal is fulfilled… do not settle for a partial solution" (`gpt-astra.txt:21`); Kimi: "Do not give up too early" (`kimi.txt:94`); `/goal` kickoff: "do not stop to ask what to do next" (`plugin/goal/kickoff.txt`) | **Duplicate** of work-continuity rules; **tension** with any rule that says stop and ask at a checkpoint |
| 16 | Dead text about tools that do not exist | The tool-guidance bullets are rendered only for tools that exist (`system-prompt.ts:11-26`); Kimi names `subagent`, `read`, `glob`, `grep`, `shell`, `write`, `edit` unconditionally (`kimi.txt:11,33-39`); Meta names `webfetch`, `plan` | **Risk** of dead text if an appended rule set removes a tool the variant names (inferred from the unconditional text) |
| 17 | Memory: save only durable facts | No memory instructions in the base. Meta/Kimi/Trinity have none. Built-in `home-memory` plugin: when the working directory is the home folder, a persisted memory workspace and a daily maintenance prompt (`plugin/home-memory.ts:22-52`, enabled by flag `home_memory`) | **Compatible**; **tension** only when home-memory is enabled and a rule set defines a different memory store (flag default not read) [unverified] |
| 18 | Do not create planning or analysis documents unless asked | Meta: "NEVER create files unless… necessary… prefer editing an existing file… This includes markdown files" (`meta.txt:23`); Plan mode: "Do not create or update plan files unless the user explicitly asks" (`plan.ts:15`) | **Conflict** with automatic creation of task documents under Meta; same direction as claude-bridge item 18 under Plan mode |
| 19 | Per-turn environment, email, untrusted files | Date and `<env>` block in the instruction part (`builtins.ts:25-52`) | **Duplicate** of date and environment facts |

OpenCode-specific rows (no counterpart in claude-bridge section 9):

| # | Content | Category |
|---|---|---|
| O-1 | **No cap on `AGENTS.md`, and it sits in the second system part after the base prompt.** An appended rule set in `AGENTS.md` is read after, and so can refine, the base text; the base text carries no "instructions from the user take precedence" sentence except in `anthropic.txt:2` (about comments only) | **Compatible**; precedence between the base and `AGENTS.md` is not stated anywhere [unverified as a runtime behaviour] |
| O-2 | `CLAUDE.md` is read when no `AGENTS.md` exists in the same directory (`instruction-discovery.ts:129-136`). A project with both files in one directory loads only `AGENTS.md` | **Risk**: rules placed only in `CLAUDE.md` vanish once an `AGENTS.md` appears in that directory |
| O-3 | Project files load nearest-first, global first, and "OpenCode… does not resolve conflicts" (`instructions.mdx:38`); the model sees them concatenated with `Instructions from: <path>` headers | **Tension** if a project rule contradicts a global one; the model decides |
| O-4 | Kimi: the model **MUST update `AGENTS.md`** when it changes anything the file mentions (`kimi.txt:84`) | **Conflict** with a rule that says the rule files are owned by the user and not to be edited by the agent |
| O-5 | astra: "Do not write tests for reversible, low-impact changes"; "once those pass, do not broaden testing" (`gpt-astra.txt:40-41`); Trinity: **must run lint and typecheck** after a task (`trinity.txt:77`) | **Conflict** with a test-first or mandatory-verification rule under astra; **duplicate** under Trinity |
| O-6 | Trinity: "DO NOT ADD ANY COMMENTS unless asked" (`trinity.txt:70`); Anthropic append: match surrounding comment density, add none where there are none (`anthropic.txt:1`) | **Tension** with a rule that requires comments or docblocks; the Anthropic append yields to "instructions from the user or the project" (`anthropic.txt:1`) |
| O-7 | Trinity and Meta: answers under 4 lines / short; GPT: "as much structure as the answer needs" | **Conflict** with a rule requiring a fixed report format or a structured handoff, under Trinity |
| O-8 | GPT/astra: subagents only when the user or `AGENTS.md`/skill instructions explicitly ask (`gpt.txt:32`) | **Compatible** and exploitable: a rule in `AGENTS.md` that asks for delegation satisfies it |
| O-9 | Kimi: "never access (read/write/execute) files outside of the working directory unless told" and ask before installing outside it (`kimi.txt:57,63`); the default permission policy does not ask for external directories (`permissions.mdx:239`) | **Tension** between prompt and policy; a rule set cannot count on the policy to enforce the prompt |
| O-10 | Plan mode comes as a mid-conversation user-role message, not in the system prompt (`plan.ts:14-21,57-73`) | **Risk** for a rule set that assumes the system prompt alone defines the mode; also the harness re-sends the reminder after compaction |
| O-11 | The default permission policy is allow-all (`schema/src/agent.ts:44-49`) | **Fixed** fact: the harness does not stop shell or edits unless config rules or a plugin hook do |
| O-12 | `agent.system` replaces part 0 and switches off the model variants and the Anthropic append (`model-request.ts:117-121`, `optimize.ts:72`) | **Compatible**; this is the only supported way to remove the base text |
| O-13 | Title requests carry only the agent's own `system` text, no instruction files (`session/title.ts:78`). Compaction requests reuse the session's `system` array (`session/compaction.ts:856`, `base.system`), so an appended rule set in `AGENTS.md` reaches the compaction model [inferred from `base.system`]; the summary is told to leave instruction files out (`compaction.ts:213`) | **Compatible** for titles; **risk** that compaction sees the rule set but must not restate it |
| O-14 | The model-variant files assume tools named `read`, `edit`, `write`, `shell`, `grep`, `glob`, `subagent`, `question`, `webfetch`; Pi and other harness names (`bash`, `task`) differ | **Risk** for a rule set that names tools of another harness |
| O-15 | The goal reviewer text and `/goal` kickoff demand evidence and tell the model not to stop to ask (`plugin/goal/kickoff.txt`) | **Tension** with "stop and ask" rules, only while a goal is active |
| O-16 | `# Your Model` and the date/env block are inserted by the harness at fixed positions (`identity.ts:25`, `builtins.ts`) | **Fixed** |
| O-17 | **Claude Agent provider**: OpenCode's base prompt is replaced by Claude Code's preset; the appended rule set arrives in the `append` text after `<runtime_info>` and the agent role (`system-prompt.ts:9-23`) | All 19 rows of claude-bridge section 9 apply; the OpenCode rows above (O-4 to O-7, O-9 to O-10, O-12) **do not**, because the variant prompts are not sent |

---

## 9. Not verified

- **Runtime behaviour.** Nothing was run. Every statement about what the model receives is from reading the assembly code and docs, not from a captured request.
- **Claude Code preset text and size** used by the Claude Agent provider: it lives in the `claude` binary and the Agent SDK, not in this repository (`system-prompt.ts:9-16` only names the preset).
- **Precedence between the base prompt and `AGENTS.md`**: no sentence in any prompt or doc says which wins on conflict; the observed ordering (prompt first, instructions later) is all there is.
- **Config document precedence** between system, global, explicit and project files: only the comment "Eligible sources in priority order" and the discovery order were read (`config/discovery.ts:25-40`); the merge code in `config.ts` was not traced.
- **Shell hook events** and the full plugin domain list beyond `session`, `tool`, `permission`: only the tables in `docs/.../migrate-v1.mdx` and the interfaces named above were read.
- **Command template expansion** (`evaluateTemplate`, `config/plugin/command.ts:167`), including shell execution inside templates.
- **Whether `.claude/agents` or `.claude/commands` are read.** Only `.claude/skills` and `CLAUDE.md` are confirmed (`config/plugin/compatibility.ts:34-60`); [inferred] not read.
- **Whether disabling the built-in prompt plugins by id** (`-opencode.prompt.openai` and so on) behaves as the generic plugin-control docs describe; not exercised, and `opencode.config.policy` and `opencode.provider.opencode` are the only ids documented as protected.
- **Default for the `home_memory` and `project_overlay` flags** (`plugin/home-memory.ts:57,62`) and the other flags in `core/src/flag.ts`.
- **A complete tool list per model**, including which models get the Code Mode `execute` tool instead of direct tools.
- **Per-model cache TTL values** in the models.dev snapshot, and Anthropic's own caching limits.
- **Anthropic's actual terms** for using a subscription through the Agent SDK. This document quotes only what OpenCode's source and docs say (section 7.2); the open questions in the spec show the OpenCode authors had not settled it.
- **DeepSeek handling**: that a DeepSeek model id falls to the base prompt is inferred from the substring tests in `optimize.ts:16-41`; no DeepSeek-specific code was searched for beyond that.
- **Whether the compaction request really includes the instruction part.** `compaction.ts:856` passes `base.system`; the code that builds `base` was not traced.
