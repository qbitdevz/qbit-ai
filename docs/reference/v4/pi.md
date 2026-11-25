# Pi (coding agent) — platform reference

Research snapshot: 2026-11-20. Subject: `@earendil-works/pi-coding-agent` **1.6.0** (command `pi`), as installed locally.

## Summary

1. Pi is a minimal, extensible terminal agent harness (TypeScript, Node.js >= 22.19), MIT-licensed, developed in the monorepo `github.com/earendil-works/pi` (`packages/coding-agent`).
2. It deliberately ships a small core (tools `read`, `bash`, `edit`, `write`, plus optional `powershell`, `grep`, `find`, `ls`) and "skips features like sub-agents and plan mode" (README); everything else is meant to be added.
3. Extension mechanisms: **extensions** (in-process TypeScript, about 40 lifecycle events, custom tools, commands, UI), **skills** (Agent Skills spec), **prompt templates**, **themes**, and **packages** that bundle those four.
4. MCP is native since 0.99.0 (stdio and streamable HTTP, OAuth), implemented as a replaceable built-in extension, configured in `mcp.json` or registered from an extension.
5. A package manifest can declare only `extensions`, `skills`, `prompts`, `themes` (plus `changelogPath`). MCP config, system-prompt files, settings, keybindings, models and "agents" are not manifest resources.
6. In practice an extension inside the package can supply most of the rest at runtime: register MCP servers, patch the system prompt, register providers, implement subagents and permission gates.
7. Install and update are one command each: `pi install npm:<pkg>` or `pi install git:<repo>@<ref>`; `pi update --extensions`. Git updates run `git reset --hard` and `git clean -fdx`, so edits inside the installed copy are lost.
8. There is no sandbox and no built-in permission system. Project trust only gates which project resources load. Extensions run with full user permissions.
9. Maturity: very active (294 changelog releases since 2025-11; 1.0.0 on 2026-10-01; about 123k GitHub stars). Breaking changes still land in minor releases after 1.0 (5 of 12 post-1.0 releases carry a "Breaking Changes" section).
10. Cross-agent: `AGENTS.md` and `SKILL.md` directories under `.agents/skills` are the portable layer (read by Pi, Codex and OpenCode; Claude Code reads `AGENTS.md` only when no `CLAUDE.md` exists and reads skills from `.claude/skills`). Extensions, hooks, MCP registration and orchestration do not carry over.

### Evidence labels used in this document

- **[doc]** read in the documentation shipped with the installed 1.6.0 package (`<pkg>/docs/*.md`, `README.md`, `CHANGELOG.md`, `examples/`). File and section are cited inline.
- **[src]** read in a shallow clone of `earendil-works/pi` at commit `780bf31` (main, about one day newer than the 1.6.0 tag). Minor drift from 1.6.0 is possible.
- **[gh]** GitHub API (`gh repo view`, releases, contributors), queried 2026-11-20.
- **[web]** fetched from the vendor's live documentation on 2026-11-20 (used only for the non-Pi agents).
- **[inferred]** a conclusion drawn from the above, not stated by a source.
- **[unverified]** not confirmed by any source read.

---

## 1. What Pi is

| Item | Value | Evidence |
|---|---|---|
| Repository | https://github.com/earendil-works/pi (monorepo; this package in `packages/coding-agent`) | [doc] `package.json` `repository` |
| License | **MIT** (SPDX `MIT`), "Copyright (c) 2025 Mario Zechner" | [doc] `package.json`; [src] `LICENSE`; [gh] `licenseInfo.key = mit` |
| Language / runtime | TypeScript, ESM. Node.js >= 22.19.0. The SDK also runs under Bun; a compiled Bun binary build exists | [doc] `package.json` `engines`, `scripts.build:binary`; `sdk.md` |
| Installed version | 1.6.0, released 2026-11-20 | [doc] `CHANGELOG.md`; [gh] latest release `v1.6.0` |
| Author / owner | `author: "Mario Zechner"`; GitHub org `earendil-works`; security contact `security@earendil.com` | [doc] `package.json`; [src] `SECURITY.md` |
| Previous identity | npm scope `@mariozechner/*`, repo `badlogic/pi-mono` (renamed around 0.74, 2026-05). Legacy import names still map to the same modules | [doc] `CHANGELOG.md` 0.74.0; `extensions.md` "Available Imports" |
| Docs site / gallery | https://pi.dev, package gallery https://pi.dev/packages | [doc] `README.md`, `packages.md` |

### Monorepo packages [src]

All at version 1.6.0 (lockstep versioning) unless noted. Only `coding-agent` was read in depth; the rest are listed from their `package.json` description.

| Package | Description (from `package.json`) |
|---|---|
| `@earendil-works/pi-coding-agent` | Coding agent CLI with read, bash, edit, write tools and session management |
| `@earendil-works/pi-agent-core` | General-purpose agent with transport abstraction, state management, attachment support |
| `@earendil-works/pi-ai` | Unified LLM API with automatic model discovery and provider configuration |
| `@earendil-works/pi-tui` | Terminal UI library with differential rendering |
| `@earendil-works/pi-mcp` | Standalone MCP client for pi and other applications |
| `@earendil-works/pi-codemode` | Sandboxed JavaScript execution where the only capability is calling injected tools |
| `@earendil-works/pi-schema` | JSON Schema validation without eval (drafts 2020-12 and 7) |
| `@earendil-works/pi-telemetry` | Vendor-neutral telemetry contracts |
| `@earendil-works/pi-durable` | Durable conversation, task, and document runtime for Pi |
| `@earendil-works/pi-env` | Remote execution environments for Pi Durable (daemon over SSH) |
| `@earendil-works/chord` | Object runtime for apps across processes (contracts, documents, plugins with hot reload) |
| `@earendil-works/pi-evals` | private |
| `apps/p2`, `apps/p2-mac`, `apps/p3` | private apps (`p3`: "one Pi per person" server). Not investigated |

### Release cadence and maturity signals

- 294 release sections in `CHANGELOG.md`, from 0.10.0 (2025-11-25) to 1.6.0 (2026-11-20): roughly one release every 1.2 days on average. [doc]
- 1.0.0 on 2026-10-01; twelve releases in the following 50 days (1.0.1 to 1.6.0). [doc] [gh]
- 53 "Breaking Changes" sections across the changelog. Post-1.0 they appear in 1.0.3, 1.2.0, 1.5.0, 1.5.1 and 1.6.0, that is in minor and patch releases. Pi does not follow strict semver. [doc]
- GitHub: about 123k stars, 15.9k forks, 282 open issues, created 2025-08-09. Top contributors by commits: `badlogic` 4529, `mitsuhiko` 1039, `davidbrai` 423. [gh]
- Contribution gate: "New issues and PRs from new contributors are closed automatically. Maintainers review closed submissions daily." [doc] `README.md`
- The system prompt points the model at Pi's own shipped docs and examples, so Pi can be asked to write its own extensions. [src] `src/core/system-prompt.ts`; [doc] `extensions.md` line 1

---

## 2. Agent loop and context model

### 2.1 Loop

[doc] `how-pi-works.md` "Agent loop", `extensions.md` "Lifecycle Overview".

- A submitted message is appended to the active branch. Pi builds a request from system prompt + active branch + tool definitions + model settings.
- One **turn** = one model response plus execution of its tool calls. Tool calls of one assistant message run **in parallel by default** (`executionMode: "sequential"` opts a tool out).
- The run repeats turns until no tool results or queued messages require another request.
- **Steering** messages enter after the current assistant turn; **follow-up** messages enter after the agent finishes pending work. Abort returns queued messages to the editor.
- `agent_end` is not final (retry, compaction-retry or queued work may follow); `agent_settled` is the final-idle signal.

### 2.2 System prompt assembly

Sections, in order ([src] `src/core/system-prompt.ts` `buildSystemPromptSections`; consistent with [doc] `extensions.md` "before_agent_start"). Each section except the preamble is wrapped in an XML tag of the same name:

1. `preamble` — default: "You are a coding assistant running inside pi, a coding agent harness. Help users inspect files, run commands, and modify code." Replaced entirely by `--system-prompt`, `SYSTEM.md`, or a custom prompt. When replaced, the default `tools`, `rules` and `docs` sections are **not** emitted.
2. `<tools>` — one line per active tool that has a `promptSnippet`.
3. `<rules>` — per-tool `promptGuidelines`, extra `promptGuidelines`, plus two fixed rules ("Be concise in your responses", "Show file paths clearly when working with files").
4. `<docs>` — paths to Pi's own README, docs and examples.
5. `<addendum>` — `APPEND_SYSTEM.md` and `--append-system-prompt` text.
6. `<project_context>` — every loaded context file as `<project_instructions path="...">`.
7. `<skills>` — name, description and path of each skill (not the body).
8. `<cwd>`.
9. Any custom sections added by extensions (`systemPromptOptions.sections`, tag name `^[a-z][a-z0-9_-]*$`).

The prompt is stored **structurally** in the session: the first request persists a system message with all sections and tool declarations; later changes persist as patches (`sections` by name, `toolsAdded`/`toolsRemoved`). Models that accept mid-conversation system messages keep their cached prefix. [doc] `session-format.md` "SessionMessageEntry"

MCP adds an `mcp_servers` section listing servers with `codemode` or `deferred` exposure. [doc] `mcp.md` "Control tool exposure"

### 2.3 Auto-loaded files

**Context files** (instructions) [doc] `configuration.md` "Context files"; [src] `src/core/resource-loader.ts` `loadProjectContextFiles`:

- Candidate names, first match per directory wins: `AGENTS.override.md`, `AGENTS.md`, `AGENTS.MD`, `CLAUDE.md`, `CLAUDE.MD`. Only **one** file per directory is loaded, so a directory with both `AGENTS.md` and `CLAUDE.md` loads only `AGENTS.md`.
- Locations and order: the agent directory (`~/.pi/agent/`) first, then every ancestor from the filesystem root down to the working directory. All are concatenated (not overridden).
- `AGENTS.override.md` replaces `AGENTS.md`/`CLAUDE.md` only in its own directory.
- **Context-file discovery does not require project trust.** Disable with `--no-context-files` / `-nc`.

**System prompt files** [doc] `configuration.md`:

| File | Effect | Precedence |
|---|---|---|
| `~/.pi/agent/SYSTEM.md` / `.pi/SYSTEM.md` | Replaces Pi's default system prompt | Trusted project file wins over the agent-directory file. "Files with the same name are not combined." |
| `~/.pi/agent/APPEND_SYSTEM.md` / `.pi/APPEND_SYSTEM.md` | Appended to the system prompt | Same: project replaces global, no merge |

CLI equivalents: `--system-prompt <text|path>`, `--append-system-prompt <text|path>` (repeatable).

**Agent directory** `~/.pi/agent/` (override with `PI_CODING_AGENT_DIR`) [doc] `configuration.md`, `mcp.md`, `security.md`, `packages.md`:

`settings.json`, `keybindings.json`, `mcp.json`, `mcp-auth.json`, `mcp.log`, `models.json`, `auth.json`, `trust.json`, context file, `SYSTEM.md`, `APPEND_SYSTEM.md`, `extensions/`, `skills/`, `prompts/`, `themes/`, `sessions/`, `npm/` and `git/` (installed packages, [src]), `tmp/extensions/` (`-e` package cache).

**Project directory** `.pi/`: `settings.json`, `mcp.json`, `SYSTEM.md`, `APPEND_SYSTEM.md`, `extensions/`, `skills/`, `prompts/`, `themes/`. All gated by project trust. Also `.agents/skills/` in the working directory and its ancestors (stops at the repository root), also trust-gated.

Settings precedence: "Project settings override agent-directory settings. Resource lists are combined." Some keys are global-only (`defaultProjectTrust`, `httpProxy`, `selfUpdateCommand`, `cacheWarming`). [doc] `settings.md`

### 2.4 Project trust

[doc] `security.md` "Understand project trust".

- A trust decision is required when Pi finds `.pi/settings.json`, `.pi/mcp.json`, `.pi/extensions|skills|prompts|themes`, `.pi/SYSTEM.md`, `.pi/APPEND_SYSTEM.md`, or a project `.agents/skills`. A bare `.pi` directory does not require it.
- Decision order: `--approve` / `--no-approve`; then `project_trust` handlers of user-level or `-e` extensions (first yes/no wins); then saved decision in `~/.pi/agent/trust.json` (closest parent applies); then `defaultProjectTrust` (`"ask"` default, `"always"`, `"never"`).
- Non-interactive modes (print, JSON, RPC) cannot prompt: with `"ask"` or `"never"` the project resources are skipped.
- Not covered by trust: context files (`AGENTS.md` etc. always load) and the project `sessionDir` setting (read before trust).
- Trust "does not limit what tool calls can access or affect."

### 2.5 Compaction

[doc] `compaction.md`, `settings.md` "Compaction".

- Auto-compaction triggers when `contextTokens > contextWindow - reserveTokens` (`compaction.reserveTokens` default 16384). Checked between turns, before a new prompt, and as one overflow recovery attempt.
- Keeps the most recent `compaction.keepRecentTokens` (default 20000) verbatim; summarizes the rest with an LLM call; appends a `compaction` entry. Original entries remain in the file.
- Never cuts at a tool result. Repeated compactions fold the previous summary in.
- Manual: `/compact [instructions]`. Per-model overrides: `compaction.modelOverrides`.
- Extension hooks: `session_before_compact` (cancel, or supply the summary), `session_compact`, `session_compact_failed`; `ctx.compact()`.
- Branch summarization (on `/tree` navigation) is a second, related mechanism with `session_before_tree` / `session_tree` hooks.

### 2.6 Sessions and on-disk format

[doc] `sessions.md`, `session-format.md`.

- Location: `~/.pi/agent/sessions/--<path>--/<timestamp>_<session-id>.jsonl` (path separators and `:` replaced by `-`). Override: `--session-dir`, `PI_CODING_AGENT_SESSION_DIR`, `sessionDir` setting. `--no-session` for ephemeral.
- Format: JSONL, header line `{"type":"session","version":3,"id","timestamp","cwd"[,"parentSession"]}`, then entries with `id` / `parentId` forming a **tree** (in-file branching). Current version 3; older versions auto-migrate on load.
- Entry types: `message` (roles `system`, `user`, `assistant`, `toolResult`, custom), `model_change`, `thinking_level_change`, `usage`, `compaction`, `context_edit`, `branch_summary`, `custom` (extension state, not in LLM context), `custom_message` (extension message, in LLM context), `label`, `session_info`.
- Operations: `/tree` (move within the tree), `/fork` (new file from an earlier user message), `/clone`, `/resume`, `/new`, `/import`, `/export` (HTML or JSONL), `/share`.
- A session records its working directory and always runs there.

---

## 3. Extension mechanisms

Decision guide from the docs ([doc] `quickstart.md` "Choose how to customize Pi"): "Start with the least powerful mechanism that meets your need" — `AGENTS.md` → prompt template → skill → extension → TUI component → custom provider → package.

### 3.1 Extensions (TypeScript API)

[doc] `extensions.md` (3367 lines, read in full except the "Custom Rendering" subsection).

**What they are.** TypeScript (or JavaScript) modules loaded into the Pi process through `jiti`, no compile step. Default export is a factory `(pi: ExtensionAPI) => void | Promise<void>`. Node built-ins and npm dependencies are available.

**Where they live.**

| Location | Scope |
|---|---|
| `~/.pi/agent/extensions/*.ts` or `*.js` | Global |
| `~/.pi/agent/extensions/*/index.ts` | Global, subdirectory |
| `~/.pi/agent/extensions/*/package.json` with `pi.extensions` | Global, with manifest |
| `.pi/extensions/...` | Project, same layouts, trust-gated |
| `settings.json` `extensions: [...]` | Explicit files or directories |
| `settings.json` `packages: [...]` | From installed packages |
| `pi -e <path>` | One invocation |

Discovery "goes one level deep". Auto-discovered extensions hot-reload with `/reload`.

**Minimal example** (verbatim from `extensions.md` "Quick Start"):

```typescript
import { type ExtensionAPI, isToolCallEventType } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

export default function (pi: ExtensionAPI) {
  // React to events
  pi.on("session_start", async (_event, ctx) => {
    ctx.ui.notify("Extension loaded!", "info");
  });

  pi.on("tool_call", async (event, ctx) => {
    if (isToolCallEventType("bash", event) && event.input.command.includes("rm -rf")) {
      const ok = await ctx.ui.confirm("Dangerous!", "Allow rm -rf?");
      if (!ok) return { block: true, reason: "Blocked by user" };
    }
  });

  // Register a custom tool
  pi.registerTool({
    name: "greet",
    label: "Greet",
    description: "Greet someone by name",
    parameters: Type.Object({
      name: Type.String({ description: "Name to greet" }),
    }),
    async execute(toolCallId, params, signal, onUpdate, ctx) {
      return {
        content: [{ type: "text", text: `Hello, ${params.name}!` }],
        details: {},
      };
    },
  });

  // Register a command
  pi.registerCommand("hello", {
    description: "Say hello",
    handler: async (args, ctx) => {
      ctx.ui.notify(`Hello ${args || "world"}!`, "info");
    },
  });
}
```

**Host-provided imports** (must be `peerDependencies` with range `"*"`, never bundled): `@earendil-works/pi-coding-agent`, `@earendil-works/pi-agent-core`, `@earendil-works/pi-ai`, `@earendil-works/pi-tui`, `typebox`.

#### Events (hooks)

| Group | Events | Can it change behavior? |
|---|---|---|
| Startup | `project_trust` | Returns `{ trusted: "yes" \| "no" \| "undecided", remember? }`. User-level and `-e` extensions only |
| Resources | `resources_discover`, `mcp_servers_change` | `resources_discover` returns extra `skillPaths`, `promptPaths`, `themePaths` |
| Session | `session_start`, `session_info_changed`, `session_before_switch`, `session_before_fork`, `session_before_compact`, `session_compact`, `session_compact_failed`, `session_before_tree`, `session_tree`, `session_shutdown` | `session_before_*` can cancel or supply custom summaries |
| Agent | `before_agent_start`, `agent_start`, `agent_end`, `agent_before_settle`, `agent_settled`, `turn_start`, `turn_end`, `ui_prompt_start`, `ui_prompt_end` | `before_agent_start`: inject a message, edit or replace the system prompt. `turn_end` and `agent_before_settle`: append entries and request **one continuation** (`continue: true`) |
| Messages | `message_start`, `message_update`, `message_end` | `message_end` can replace the finalized message (same role) |
| Model request | `context`, `context_with_system`, `before_provider_headers`, `before_provider_request`, `after_provider_response`, `provider_stream_event`, `cache_warming_decision` | `context` rewrites the message list; `before_provider_request` can replace the payload |
| Model | `model_select`, `thinking_level_select` | Notification |
| Tools | `tool_execution_start`, `tool_call`, `tool_execution_update`, `tool_result`, `tool_execution_end` | `tool_call`: **block** (`{ block: true, reason, terminate? }`) or mutate `event.input`. `tool_result`: patch `content`, `details`, `isError` |
| User shell | `user_bash` | Intercept `!` / `!!` commands |
| Input | `input` | `continue`, `transform` (rewrite text), or `handled` (skip the agent) |

Handlers run in extension load order, then registration order. Extension errors are logged and the agent continues, except `tool_call` errors, which block the tool (fail-safe). ([doc] "Handler Composition", "Error Handling")

Tool-call order: `tool_execution_start` → `tool_call` → execute → `tool_result` → `tool_execution_end`. MCP tool calls and nested tool calls go through the same pipeline, so one `tool_call` handler gates everything. ([doc] `mcp.md` "Permissions")

#### `ExtensionAPI` (`pi.*`)

| Area | Methods |
|---|---|
| Events | `on(event, handler)` (returns unsubscribe), `events.on/emit` (inter-extension bus) |
| Tools | `registerTool`, `getActiveTools`, `getAllTools`, `setActiveTools`, `registerToolRenderer` |
| Commands and input | `registerCommand` (with argument completion), `registerShortcut`, `registerFlag` / `getFlag`, `getCommands` |
| Messages | `sendMessage` (custom message; `deliverAs: "steer" \| "followUp" \| "nextTurn"`, `triggerTurn`), `sendUserMessage` |
| State | `appendEntry(customType, data)` (persisted, not in LLM context), `setSessionName`, `getSessionName`, `setLabel` |
| Rendering | `registerMessageRenderer`, `registerEntryRenderer`, `registerMarkdownTransformer` |
| Models | `setModel`, `getThinkingLevel`, `setThinkingLevel`, `registerProvider`, `unregisterProvider`, `registerVirtualModel`, `unregisterVirtualModel` |
| MCP | `registerMcpServer`, `unregisterMcpServer`, `getMcpServers` |
| Process | `exec(command, args, options)` (no shell) |
| Settings | `getSettings()` (read-only copy of effective settings) |

#### Context objects

- `ExtensionContext` (`ctx`): `ui`, `mode` (`"tui" | "rpc" | "json" | "print"`), `hasUI`, `cwd`, `isProjectTrusted()`, `sessionManager` (read-only), `modelRegistry` (including `streamSimple()` / `complete()` for the extension's own LLM calls), `model`, `thinkingLevel`, `signal`, `isIdle()`, `abort()`, `shutdown()`, `getContextUsage()`, `compact()`, `getSystemPrompt()`.
- `ExtensionToolContext` adds `tools` and `executeTool(name, args)` (a tool calling other tools).
- `ExtensionCommandContext` (commands only) adds `waitForIdle()`, `newSession()`, `fork()`, `navigateTree()`, `switchSession()`, `reload()`, `getSystemPromptOptions()`.

#### Custom tools

`registerTool({ name, label, description, parameters, execute, ... })`. Notable fields: `promptSnippet` and `promptGuidelines` (contribute to the system prompt), `outputSchema` / `structuredContent`, `executionMode`, `defaultActive`, `exposure` (`direct`, `model-only`, `codemode`, `deferred`, `hidden`), `namespace`, `annotations` (MCP-style hints), `prepareArguments`, `renderCall` / `renderResult`. Registering a tool with a built-in name **overrides the built-in**. Tools cannot be unregistered, only re-registered as `hidden`. Tools must truncate output (built-in limit 50 KB / 2000 lines; helpers `truncateHead`, `truncateTail`). File-mutating tools should use `withFileMutationQueue()`.

#### Modifying the prompt

Verbatim from `extensions.md` "before_agent_start":

```typescript
pi.on("before_agent_start", async (event, ctx) => {
  return {
    // Inject a persistent message (stored in session, sent to LLM)
    message: {
      customType: "my-extension",
      content: "Additional context for the LLM",
      display: true,
    },
    // Replace the system prompt for this turn (chained across extensions)
    systemPrompt: event.systemPrompt + "\n\nExtra instructions for this turn...",
  };
});
```

The docs recommend mutating `event.systemPromptOptions.sections`, `selectedTools` or `promptGuidelines` instead of returning `systemPrompt`, because Pi then patches only the changed sections and keeps the provider cache; returning `systemPrompt` or setting `forceSystemPrompt` replaces the whole prompt (cache miss when it changes).

#### State

Two documented patterns: (a) store state in tool-result `details` and rebuild from `ctx.sessionManager.getBranch()` on `session_start` and `session_tree` (branch-aware); (b) `pi.appendEntry()` for durable data that must not reach the model. In-memory extension state is lost on `/reload`, `/new`, `/resume`, `/fork` (the extension runtime is torn down and reloaded).

#### UI

`ctx.ui`: `select`, `confirm`, `input`, `editor`, `notify` (dialogs support `timeout` and `signal`); `setStatus`, `setWidget`, `setFooter`, `setHeader`, `setTitle`, `setWorkingMessage`, `setWorkingIndicator`, `setEditorText`, `setEditorComponent` (replace the editor), `addAutocompleteProvider`, `custom()` (full TUI component, optional overlay), `setTheme`. In RPC mode dialogs are forwarded over the protocol and `custom()` returns `undefined`; in print and JSON modes UI methods are no-ops (`ctx.hasUI === false`).

#### What extensions cannot do, or do only with caveats

- Not sandboxed and cannot be: "An extension runs inside the Pi process with the same operating-system permissions." There is no capability model to restrict one extension. [doc]
- `ctx.sessionManager` is read-only; history is changed only through append-only entries (`context_edit`, `compaction`, custom entries). [doc]
- Session-replacement methods exist only on command contexts ("they can deadlock if called from event handlers"). A tool cannot call `ctx.reload()` directly. [doc]
- Project-local extensions cannot participate in `project_trust`. [doc]
- Extension factories "may run in invocations that never start a session": no background processes, sockets, watchers or timers from the factory; start them in `session_start` and close them in `session_shutdown`. [doc]
- One Markdown transformer per extension. [doc]
- No documented API to write `settings.json`, `keybindings.json` or `mcp.json`; `pi.getSettings()` returns a copy. An extension could write those files with `node:fs`, but that is outside the API. [inferred]
- `registerShortcut` adds shortcuts; no documented API for an extension to rebind built-in actions. [unverified]

Shipped examples: about 75 in `examples/extensions/` (catalog in `extensions.md` "Examples Reference"), including `permission-gate.ts`, `protected-paths.ts`, `plan-mode/`, `subagent/`, `todo.ts`, `claude-rules.ts`, `custom-compaction.ts`, `git-checkpoint.ts`, `preset.ts`, `dynamic-resources/`, `event-bus.ts`, `ssh.ts`, `gondolin/`. Only `subagent/README.md` and one agent file were read for this reference.

### 3.2 Skills

[doc] `skills.md`.

- Pi "implements the Agent Skills specification" (agentskills.io). A skill is a directory with `SKILL.md` (frontmatter + instructions) and optional `scripts/`, `references/`, `assets/`.
- Progressive disclosure: only name, description and path enter the system prompt; the model reads `SKILL.md` on demand. "A model might fail to load a relevant skill, so use `/skill:name` when you need to force it."
- Locations: `~/.pi/agent/skills/`, `.pi/skills/` (trusted), `~/.agents/skills/`, project `.agents/skills/` (working directory up to the repository root, trusted), `settings.json` `skills: [...]`, packages, `--skill <path>`, and paths returned from `resources_discover`. Discovered recursively.
- Frontmatter: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` (experimental), `disable-model-invocation`. Name: lowercase letters, digits, hyphens, max 64 chars; description max 1024. Pi does not require the name to match the directory.
- "Name collisions keep the first discovered skill and produce a warning." The discovery order across locations is not stated in the docs read. [unverified]
- Cannot: execute code by itself (it only instructs the model), register tools, or hook events.

Example (verbatim):

```markdown
---
name: pdf-tools
description: Extract text and tables from PDF files. Use when reading, converting, or inspecting PDFs.
---

# PDF tools

Read `references/formats.md` before converting a document. Run scripts relative to this skill directory.
```

### 3.3 Prompt templates and slash commands

[doc] `prompt-templates.md`, `slash-commands.md`.

- A prompt template is a Markdown file; the filename becomes the `/command`. Optional frontmatter `description`, `argument-hint`.
- Substitutions: `$1`, `$2`, `$@`, `$ARGUMENTS`, `${1:-default}`, `${@:-default}`, `${@:N}`, `${@:N:L}`; shell-like quoting.
- Locations: `~/.pi/agent/prompts/`, `.pi/prompts/` (trusted) — direct `.md` children only; `settings.json` `prompts`, packages (may select nested files), `--prompt-template`.
- Expansion happens before the text enters the agent. Order of input handling: extension commands → `input` event → `/skill:name` → prompt templates → `before_agent_start`.
- Four sources of slash commands: built-in (below), extension commands (`pi.registerCommand`, with code and completion), templates, and skills as `/skill:name` (`enableSkillCommands`). Duplicate extension command names get suffixes (`/review:1`, `/review:2`).
- Built-in commands: `/settings`, `/model`, `/thinking`, `/scoped-models`, `/login`, `/logout`, `/llama`, `/new`, `/resume`, `/name`, `/session`, `/tree`, `/fork`, `/clone`, `/compact`, `/import`, `/copy`, `/export`, `/share`, `/bug`, `/trust`, `/mcp`, `/reload`, `/hotkeys`, `/changelog`, `/quit`. Built-ins are interactive-only and are not returned by `pi.getCommands()`.
- Templates cannot run code or bundle files.

Example (verbatim, `~/.pi/agent/prompts/review.md`):

```markdown
---
description: Review staged git changes
argument-hint: "[focus]"
---
Review the staged changes. Focus on ${1:-correctness, security, and error handling}.
```

### 3.4 Packages (unit of distribution)

[doc] `packages.md`, `cli.md` "Package commands"; [src] `src/core/pi-manifest.ts`, `src/core/package-manager.ts`.

"Pi packages install and distribute extensions, skills, prompt templates, and themes as one unit." A package is an ordinary directory or npm package.

**Manifest.** Without a `pi` key, Pi discovers conventional directories `extensions/`, `skills/`, `prompts/`, `themes/`. With it (verbatim):

```json
{
  "name": "my-pi-package",
  "keywords": ["pi-package"],
  "pi": {
    "extensions": ["./src/extension.ts"],
    "skills": ["./resources/skills"],
    "prompts": ["./resources/prompts/*.md"],
    "themes": ["./resources/themes/*.json"]
  }
}
```

The complete set of manifest keys parsed by the loader is `extensions`, `skills`, `prompts`, `themes`, `changelogPath` ([src] `PiManifest`). `pi.image` and `pi.video` are gallery-only. The `pi-package` keyword makes an npm package eligible for the gallery.

**Sources.**

| Source | Example | Behavior |
|---|---|---|
| npm | `npm:@example/pi-tools@1.0.0` | Installed under `~/.pi/agent/npm/` (project: `.pi/npm/`) |
| git | `git:github.com/example/pi-tools@v1` | Cloned under `~/.pi/agent/git/` and reconciled to the ref |
| URL | `https://github.com/example/pi-tools` | Treated as git |
| Local | `./pi-tools` | Loaded in place, not copied, never installed or modified |

**Commands.** `pi install <source> [-l]`, `pi remove|uninstall <source>`, `pi list`, `pi config [-l]` (TUI to toggle individual resources and built-in extensions), `pi update <source>`, `pi update --extensions` (all packages), `pi update --all` (Pi + packages), `pi -e <source>` (try once without installing).

**Pinning.** "Versioned npm specifications are pinned. Git tags and commits are also pinned; package updates reconcile the checkout but do not move a configured ref." Unversioned npm specs and branch refs move on update.

**Scope.** Global install writes `~/.pi/agent/settings.json` `packages`; `-l` writes `.pi/settings.json` (trust-gated). A project entry replaces the global entry for the same package; with `autoload: false` it acts as a filter delta. Identity: npm name, git URL without ref, or absolute local path.

**Filtering by the user** (in `settings.json`, verbatim):

```json
{
  "packages": [
    {
      "source": "npm:@example/pi-tools",
      "extensions": ["extensions/*.ts", "!extensions/legacy.ts"],
      "skills": [],
      "prompts": ["prompts/review.md"]
    }
  ]
}
```

**Dependencies.** Runtime deps go in `dependencies` (installed on `pi install`; `devDependencies` are not). Host packages go in `peerDependencies: "*"`. "Installed packages load with separate module roots" — two packages do not share dependency instances.

**Changelog.** After an update Pi shows the package's `CHANGELOG.md` entries newer than the last seen version (packages with at least one extension only; matched against `package.json` `version`).

**Failure mode.** If a configured package fails to install at startup, Pi warns, skips its resources and keeps running.

**Trust.** Globally installed packages load without any trust prompt. "Packages can execute extension code and can include skills that instruct the model to run programs. Review third-party package source before installing it." Package installation through npm does not pass `--ignore-scripts` ([src] `getNpmInstallArgs`), so lifecycle scripts of a package and its dependencies run at install time. [src, commit 780bf31]

### 3.5 MCP

[doc] `mcp.md`; added in 0.99.0 ([doc] `CHANGELOG.md`).

- **Native**, implemented as the built-in extension `builtin:mcp` (client library `@earendil-works/pi-mcp`). Transports: stdio and streamable HTTP. "The legacy SSE transport is not supported." OAuth (dynamic registration, CIMD, pre-registered clients) with tokens in `~/.pi/agent/mcp-auth.json`.
- Supports tools and resources (`list_mcp_resources`, `list_mcp_resource_templates`, `read_mcp_resource`). MCP Apps (`ui://`) are omitted. MCP prompts are not mentioned in the doc. [unverified whether supported]
- Config files: `~/.pi/agent/mcp.json` (user) and `.pi/mcp.json` (project, trust-gated). A project entry replaces the same-named user entry; a project entry without `command`/`url`/`type` only overrides `enabled`, `exposure`, `toolExposure`.

Format (verbatim; "The format matches other MCP clients"):

```json
{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "."]
    },
    "docs": {
      "url": "https://example.com/mcp",
      "headers": { "Authorization": "Bearer ${DOCS_TOKEN}" },
      "description": "Search and read the product documentation"
    }
  }
}
```

- Fields: stdio `command`, `args`, `env`, `cwd`; HTTP `url`, `headers`, `oauth`; both `timeout`, `enabled`, `exposure`, `toolExposure`, `description`. `env` and `headers` values accept `${VAR}` and whole-value `!command`.
- CLI: `pi mcp add|remove|list|login|logout` (work outside a session); `/mcp` in the TUI; `--no-mcp`.
- **Tool exposure** is the distinctive part. Tools are named `mcp__<server>__<tool>` and reach the model by one of: `codemode` (**default**: not declared to the model; callable only from `codemode` scripts), `deferred` (loaded by `tool_search`), `direct` (declared like a built-in), `hidden`. `toolExposure` overrides per tool with `*` patterns. Consequence: with defaults, an MCP server's tools are not in the model's tool list; the model must write a codemode script or the server must be set to `direct`.
- **From an extension**: `pi.registerMcpServer(name, config)` with the same shape. "Registrations are not saved: register again on every load." A same-named `mcp.json` server takes precedence. `pi mcp` shell commands do not see extension-registered servers.

```typescript
pi.registerMcpServer("jira", { url: "https://mcp.example.com/jira", exposure: "codemode" });
pi.unregisterMcpServer("jira");
```

- The built-in can be replaced: an extension that registers `/mcp` takes over and Pi then does not read `mcp.json` in sessions. Disable with `"extensions": ["-builtin:mcp"]`.
- SDK sessions do not load MCP unless `createMcpExtension()` is added.
- The doc includes a migration table from Claude Desktop / Claude Code / Cursor (copy the `mcpServers` entry), VS Code, Codex (TOML `[mcp_servers.<name>]`) and OpenCode.

### 3.6 Subagents, delegation, background work

- **Not native.** README: "Pi ships with powerful defaults but skips features like sub-agents and plan mode. Ask Pi to build what you want, or install a package that does it your way."
- **Extension-provided reference implementation**: `examples/extensions/subagent/` ([doc] its `README.md`). It registers one tool with three modes — single `{ agent, task }`, parallel `{ tasks: [...] }` (max 8, 4 concurrent), chain `{ chain: [...] }` with a `{previous}` placeholder — and runs each subagent as a **separate `pi` process** (`--mode json -p --no-session`, system prompt passed with `--append-system-prompt`; [src] of the example `index.ts`, lines 389–498).
- Agent definitions in that example are Markdown with frontmatter (`name`, `description`, `tools`, `model`), read from `~/.pi/agent/agents/*.md` and optionally `.pi/agents/*.md`. **This directory convention belongs to the example, not to Pi**: Pi has no "agents" resource type, and the package manifest has no `agents` key. A package that wants agents must ship them as its own files and load them from its extension. [doc + inferred]

Example agent file (verbatim):

```markdown
---
name: my-agent
description: What this agent does
tools: read, grep, find, ls
model: claude-haiku-4-5
---

System prompt for the agent goes here.
```

- Limits stated by the example: output capped at 50 KB / 2000 lines per task; "Child usage is displayed in tool details but is not added to the calling session's usage totals".
- Alternative in-process building blocks: the SDK (`createAgentSession()` inside an extension) and `ctx.modelRegistry.streamSimple()` / `complete()` for direct model calls. The docs do not show an in-process subagent example. [inferred]
- **Background work**: no native background-task or scheduler feature in the docs read. Building blocks: `pi.exec`, Node child processes started from `session_start`, `pi.sendMessage(..., { triggerTurn: true })` to wake the agent (`file-trigger.ts` example), `agent_before_settle` continuation, and the queue (`steer` / `followUp` / `nextTurn`). [doc + inferred]
- Plan mode, todo lists and permission gates are likewise examples, not core (`plan-mode/`, `todo.ts`, `permission-gate.ts`).

### 3.7 SDK, RPC, JSON, print, codemode

| Interface | Use | Evidence |
|---|---|---|
| **Interactive** | TUI (fullscreen by default since 1.0.0) | `cli-integration.md` |
| **Print** `-p` | One-shot; final assistant text on stdout; nonzero exit on error/abort. Auto-selected when stdin or stdout is not a TTY | `cli-integration.md` |
| **JSON** `--mode json` | One-shot; JSONL event stream on stdout. A failed response does not by itself give a nonzero exit | `cli-integration.md`, `json.md` (not read in full) |
| **RPC** `--mode rpc` | Long-lived subprocess; JSONL commands on stdin, responses and events on stdout; extension dialogs forwarded as a subprotocol. Strict LF framing (do not use Node `readline`). Typed `RpcClient` exported | `rpc.md` |
| **SDK** | In-process Node/Bun: `createAgentSession()`, `AgentSession`, `SessionManager`, `DefaultResourceLoader`, `AgentSessionRuntime` | `sdk.md` |

SDK minimal example (verbatim):

```typescript
import { createAgentSession } from "@earendil-works/pi-coding-agent";

const { session } = await createAgentSession();

try {
  await session.prompt("What files are in the current directory?");
  console.log(session.getLastAssistantText());
} finally {
  session.dispose();
}
```

SDK notes: every boundary is replaceable (`modelRuntime`, `settingsManager`, `sessionManager`, `resourceLoader`, `tools`, `customTools`); inline extension factories are supported; **SDK sessions do not load the built-in extensions** (MCP, codemode, tool search must be added explicitly). 14 SDK examples ship in `examples/sdk/`.

Fork and rebrand: a source fork can set `piConfig.name` and `piConfig.configDir` in `package.json` to change the CLI name and config directory. Extensions should use the exported `CONFIG_DIR_NAME` instead of hardcoding `.pi`. ([doc] `cli-integration.md` "Fork and rebrand Pi")

**Codemode** ([doc] `codemode.md`): an optional built-in tool (`builtin:codemode`) where the model writes JavaScript that calls Pi's other tools; "Only the script's output reaches the model". Runs in a QuickJS sandbox with no Node APIs, filesystem, network or timers. Globals: `tools.<name>(args)`, `text`, `image`, `store`/`load`, `searchTools`, `describeTool`, `describeNamespace`, `ALL_TOOLS`, `models` (classifier and image models only). Limits: 256 MB per script, two workers per process, scripts cannot start other codemode scripts. Enable with `"defaultTools": ["+codemode"]`; auto-activated when an MCP server with `codemode` exposure connects. `codemode.mode: "only"` hides the other tools from the model. `tool_search` (`builtin:tool-search`) is the companion for `deferred` tools.

### 3.8 Settings, themes, keybindings, providers, models

- **Settings** ([doc] `settings.md`): `~/.pi/agent/settings.json` and `.pi/settings.json`; schema at `https://pi.dev/schemas/settings.schema.json`. Groups: model and thinking, interaction (`steeringMode`, `followUpMode`, `defaultProjectTrust`), tools (`defaultTools` with `+name` / `-name` deltas, `codemode.*`), sessions and compaction, display (`theme`, `tuiMode`, `quietStartup`), network and retries, shell (`shellPath`, `shellCommandPrefix`, `npmCommand`), resources (`packages`, `extensions`, `skills`, `prompts`, `themes`, `enableSkillCommands`), telemetry (`enableInstallTelemetry` default `true`, `enableAnalytics` default `false`).
- **Built-in extensions** are addressable as `builtin:mcp`, `builtin:llama.cpp`, `builtin:codemode`, `builtin:tool-search`; disable with `-builtin:<name>` in `extensions`.
- **Themes** ([doc] `themes.md`, partially read): JSON files; built-ins `system` (default, derived from the terminal palette), `dark`, `light`; `"theme": "light/dark"` for automatic switching. Distributed in packages (`themes/`).
- **Keybindings** ([doc] `keybindings.md`, partially read): `~/.pi/agent/keybindings.json`, action IDs such as `app.session.new` mapped to keys; user-level only (no project file documented). Not a package resource.
- **Models and providers** ([doc] `models-configuration.md`, `providers.md`, `custom-provider.md`; skimmed): `~/.pi/agent/models.json` adds or overrides providers and models (`baseUrl`, `api` such as `openai-completions`, `openai-responses`, `anthropic-messages`, `google-generative-ai`, `apiKey` as literal / `$ENV` / `!command`). Extensions can do the same at runtime with `pi.registerProvider()` (including OAuth for `/login` and custom streaming) and `pi.registerVirtualModel()` (a selectable model that routes each request to a physical model). Credentials live in `auth.json` (`/login`, `pi auth login`) or environment variables. Local models: llama.cpp built-in extension.
- **Environment variables** ([doc] `environment-variables.md`): `PI_CODING_AGENT_DIR`, `PI_CODING_AGENT_SESSION_DIR`, `PI_OFFLINE`, `PI_SKIP_VERSION_CHECK`, `PI_TELEMETRY`, `PI_CODEMODE_MAX_WORKERS`, `PI_CACHE_RETENTION`, and others. Shell tools expose `PI_SESSION_ID`, `PI_SESSION_FILE`, `PI_PROVIDER`, `PI_MODEL`, `PI_REASONING_LEVEL` to commands.

---

## 4. Packaging answer

**Can one Pi package bundle everything?** Partly by declaration, mostly by code.

| Component | Bundled by the package manifest? | How it can still ship in the same package |
|---|---|---|
| Extensions (tools, commands, hooks, UI) | Yes (`pi.extensions` or `extensions/`) | — |
| Skills | Yes (`pi.skills` or `skills/`) | Also dynamically via `resources_discover` |
| Prompt templates | Yes (`pi.prompts` or `prompts/`) | Also dynamically via `resources_discover` |
| Themes | Yes | — |
| System prompt text | **No.** `SYSTEM.md` / `APPEND_SYSTEM.md` are read only from `~/.pi/agent/` and `.pi/` | Extension: `before_agent_start` (custom `sections`, `promptGuidelines`, or `systemPrompt`); tool `promptSnippet` / `promptGuidelines` |
| Context file (`AGENTS.md`) | **No.** Read only from the agent directory and the working-directory ancestry | Same as above (extension injects text). See `examples/extensions/claude-rules.ts` |
| MCP configuration | **No.** `mcp.json` is read only from `~/.pi/agent/` and `.pi/` | Extension: `pi.registerMcpServer()` on every load. A user `mcp.json` entry with the same name overrides it |
| Agents / subagents | **No such resource type** | Extension implements delegation and reads agent files shipped inside the package |
| Orchestration, permission gates, memory | n/a | Extension code (events, tools, session entries) |
| Providers / models | No (`models.json` is user-level) | Extension: `pi.registerProvider()`, `pi.registerVirtualModel()` |
| Settings (`defaultTools`, compaction, theme choice, …) | **No** | Partly at runtime (`pi.setActiveTools`, `ctx.ui.setTheme`, `pi.setModel`); otherwise user config |
| Keybindings | **No** | `pi.registerShortcut()` for new shortcuts only |
| Credentials (`auth.json`, MCP OAuth) | **No**, and should not be | User runs `/login`, `/mcp login`, sets env vars |
| External programs (MCP server binaries, `uvx`, `npx`, Git Bash, CLIs the skills call) | **No** | npm `dependencies` cover Node libraries only; other runtimes must already be on the machine |

**Install in one command:** `pi install npm:<package>[@version]` or `pi install git:github.com/<owner>/<repo>[@ref]` (add `-l` for project scope). **Update:** `pi update <source>`, `pi update --extensions`, or `pi update --all`. Pinned versions and refs do not move.

**What happens to user edits on update:**

- git packages: the update fetches the ref, then `git reset --hard <ref>` and `git clean -fdx` in the install directory ("extensions should be pristine"). Local modifications and untracked files inside the installed copy are destroyed. On Windows the clean can fail when files are locked by another Pi session; Pi keeps a marker and retries on the next update. [src] `package-manager.ts` `ensureGitRef`, `cleanAndInstallGitDependencies`
- npm packages: reinstalled through the package manager into `~/.pi/agent/npm/`; edits inside `node_modules/<pkg>` are overwritten. [inferred from npm behavior; not stated in docs]
- Local-path packages: loaded in place and never touched by Pi.
- Therefore user customization must live outside the package: `settings.json` package filters and `pi config` toggles, user-level `~/.pi/agent/skills|prompts|extensions`, `mcp.json` entries (which override extension-registered servers of the same name), and extension-owned config files under the agent or project config directory. Which side wins a skill name collision is not documented. [unverified]

---

## 5. Security model

[doc] `security.md`, `index.md` "Work safely"; [src] `SECURITY.md`.

- **No sandbox, no approval prompts by default.** "Pi can read, change, and execute files with the permissions of the account that started it, and it does not ask for approval before every tool call."
- **Project trust** is a load-time gate for project resources only (section 2.4). It "is not a complete startup boundary" and "does not limit what tool calls can access or affect".
- **Extensions** have full filesystem, network, process and credential access: "It can inspect prompts, tool calls, files, credentials, and session history". There are no per-extension permissions.
- **Permissions are an extension concern.** A `tool_call` handler can block or confirm any call, including MCP calls and nested calls; tool `annotations` (`readOnlyHint`, `destructiveHint`, …) support policy decisions; `tool_call` handler errors fail closed. Shipped examples: `permission-gate.ts`, `protected-paths.ts`, `confirm-destructive.ts`.
- **Isolation options** ([doc] `containerization.md`, headings only): plain Docker, Docker Sandboxes, OpenShell, or routing built-in tools into a Gondolin micro-VM via an extension (which leaves Pi and other extensions outside the boundary).
- **Out of scope for the vendor's security policy**: lack of sandbox, behavior of installed extensions and skills, prompt injection, untrusted repositories. [src] `SECURITY.md`
- **Network and telemetry**: version check against `pi.dev` (`PI_SKIP_VERSION_CHECK`), anonymous install/update telemetry on by default (`enableInstallTelemetry`, `PI_TELEMETRY=0`), `--offline` / `PI_OFFLINE=1` disables automatic network activity. `/share` uploads a session (gist or Radius); `/bug` prepares a report for the developers.
- **Secrets**: `auth.json`, `mcp-auth.json`; sessions can contain secrets exposed during a conversation.

---

## 6. Windows specifics

[doc] `windows.md` ("Last updated: October 2026").

- Runs natively on Windows or inside WSL. Installer: `powershell -c "irm https://pi.dev/install.ps1 | iex"`, or `npm install -g --ignore-scripts @earendil-works/pi-coding-agent`.
- The `bash` tool and `!` commands need a Bash: resolution order is `shellPath` setting → Git Bash in `%ProgramFiles%\Git\bin\bash.exe` → `%ProgramFiles(x86)%` → `bash.exe` on `PATH`.
- Optional model-facing `powershell` tool (native Windows only): prefers `pwsh.exe`, falls back to Windows PowerShell; runs with `-NoProfile -NonInteractive -ExecutionPolicy Bypass`. Enable with `"defaultTools": ["-bash", "+powershell"]`. `!` commands keep using Bash.
- Terminal: Windows Terminal recommended. Classic console, mintty (Git Bash), ConEmu, Cmder, Hyper and Windows OpenSSH have known issues (fullscreen-to-regular switch can crash the session; stray escape text). Workaround: a terminal with current conhost, or `--tui-mode regular`.
- WSL path conversion recognizes only `/mnt/<drive>`.
- Session directory names replace `\` and `:` with `-`. The `cwd` section of the system prompt is normalized to forward slashes. [doc] `session-format.md`; [src] `system-prompt.ts`
- Package updates from git can fail to clean locked files on Windows (section 4). [src]
- The subagent example's README installs with `ln -sf` symlinks; that install recipe is POSIX-oriented, and the example spawns a `pi` child process (the Windows spawn path was not reviewed). [doc; Windows behavior unverified]
- Linux and macOS are first-class (Nix flake, Termux and tmux pages exist). [doc]

---

## 7. Limitations and risks of building on Pi

**API stability**

- Breaking changes continue after 1.0, in minor and patch releases. Post-1.0 examples from `CHANGELOG.md`: 1.6.0 component `render()` now returns `readonly string[]`; 1.5.0 tool argument validation moved to `pi-schema` (TypeBox refinements and codecs no longer apply); 1.2.0 `before_agent_start` became a union on `messageType` and the session counts as busy during run start; 1.0.3 provider rename `azure-openai-responses` → `azure`.
- Pre-1.0 history shows larger moves: npm scope and repository rename (0.74), MCP/codemode/tool-search added as built-ins (0.99.0), unified model runtime (0.80.x), session format versions 1 → 3.
- Release pace (about every 1–2 days) means a package must pin and test against Pi versions; there is no documented `engines`-style compatibility field in the Pi manifest. [inferred from `pi-manifest.ts`]
- Mitigations that exist: each release documents breaking changes with migration notes; legacy import names are still mapped; session files auto-migrate; `prepareArguments` supports resuming old sessions.

**Vendor and governance**

- One company (Earendil) and one dominant maintainer (about 4.5k of the top contributors' commits). External contributions are auto-closed and triaged. MIT license and a documented rebrand path (`piConfig`) make a fork feasible. [gh] [doc]
- Some features point at vendor services: `pi.dev` (installer, version check, schemas, gallery, OAuth client metadata), Radius (login, `/share`, `/bug`, an auto-configured MCP server). All are optional per the docs.

**Features absent from core compared with Claude Code** (each is buildable as an extension; none is provided)

| Capability | Pi 1.6.0 | Note |
|---|---|---|
| Permission modes / per-tool approval | None built in | `tool_call` gate extension |
| Sandbox | None | Container or Gondolin extension |
| Subagents / task delegation | None built in | Example extension spawns `pi` subprocesses |
| Plan mode, todo tracking | None built in | Example extensions |
| Declarative hooks (JSON + shell commands) | None | Hooks are TypeScript event handlers (more powerful, less portable) |
| Plugin with declarative MCP/agents/hooks/user config | No | Package manifest covers four resource types; rest is code |
| Background tasks / scheduler | None documented | Build with processes + `sendMessage` |
| Persistent memory | None | Sessions only; build with tools or MCP |
| Web search / fetch tools | Not among built-in tools | MCP or custom tool |
| LSP integration | Not documented | [unverified] |
| MCP SSE transport, MCP Apps | Not supported | stated in `mcp.md` |
| MCP tools visible to the model by default | No (default exposure `codemode`) | Set `exposure: "direct"` |

**Operational**

- An ecosystem delivered as extensions runs fully trusted in-process; a bug in one extension affects the whole session. Extension state is rebuilt on every `/reload`, `/new`, `/resume`, `/fork`.
- Subagents as subprocesses re-pay startup and context cost, and their usage is not added to the parent session totals (per the example).
- Non-interactive modes skip project resources unless trust is pre-saved or `--approve` is passed.
- Model access and cost are whatever the configured provider charges; Pi itself is free. `settings.md` documents a warning "when Anthropic subscription authentication may use paid extra usage" (`warnings.anthropicExtraUsage`). Provider terms for using subscriptions through third-party harnesses were not checked. [unverified]

---

## 8. Cross-agent compatibility

What each agent reads natively. Pi rows are [doc]; the other columns are [web] from each vendor's live docs on 2026-11-20 unless marked.

| | Pi 1.6.0 | Claude Code | Codex | OpenCode |
|---|---|---|---|---|
| Project instruction file | `AGENTS.override.md` > `AGENTS.md` > `CLAUDE.md` (one per directory, all ancestors) | `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md`. Reads `AGENTS.md` **only when no `CLAUDE.md`/`CLAUDE.local.md` exists** in the working directory or above (default `claude-md-or-agents-md`; needs v2.1.277+) | `AGENTS.override.md` > `AGENTS.md` > names in `project_doc_fallback_filenames`; one per directory, root → cwd; 32 KiB total | `AGENTS.md` per directory; `CLAUDE.md` as fallback where no `AGENTS.md` exists |
| Global instruction file | `~/.pi/agent/AGENTS.md` (or `CLAUDE.md`) | `~/.claude/CLAUDE.md` | `~/.codex/AGENTS.md` (`AGENTS.override.md` first) | `~/.config/opencode/AGENTS.md`, fallback `~/.claude/CLAUDE.md` |
| Reads `CLAUDE.md` | Yes (fallback name) | Yes (primary) | Not by default (add to fallback list) | Yes (fallback; disable with `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1`) |
| Skill directories | `~/.pi/agent/skills`, `.pi/skills`, `~/.agents/skills`, `.agents/skills` | `~/.claude/skills`, `.claude/skills`, plugin `skills/`. `.agents/skills` not mentioned on the skills page | `.agents/skills` (cwd, parents, repo root), `~/.agents/skills`, `/etc/codex/skills` | `.opencode/skills`, `~/.config/opencode/skills`, `.claude/skills`, `~/.claude/skills`, `.agents/skills`, `~/.agents/skills` |
| Skill format | Agent Skills spec | Agent Skills spec plus Claude-only fields | `SKILL.md` with `name`, `description` | `name`, `description`, `disable-model-invocation`, `metadata` |
| MCP config | `mcp.json`, key `mcpServers` | `.mcp.json` / `~/.claude.json`, key `mcpServers` | `config.toml` `[mcp_servers.<name>]` (per Pi's migration table; Codex docs not fetched) [unverified] | `opencode.jsonc`, key `mcp.servers`, `type: "local" \| "remote"`, `command` as array |
| Code extensions | TypeScript extensions (events, tools, UI) | Plugins: skills, commands, agents, hooks (JSON + shell), MCP, LSP, output styles | Plugins exist (mentioned on the skills page); contents not verified [unverified] | TS/JS plugins in `.opencode/plugins`, npm via `plugins` array; "tools, hooks, integrations, commands, agents" (hook list not verified) |

**What a "ship `AGENTS.md` / `CLAUDE.md` + skills" layer can carry**

- **Instructions**: a single `AGENTS.md` is read by Pi, Codex and OpenCode. Claude Code reads it only if no `CLAUDE.md` is present in the tree; otherwise a `CLAUDE.md` that imports it (`@AGENTS.md`) is the documented route. Shipping both `AGENTS.md` and `CLAUDE.md` in one directory means Pi and OpenCode load only `AGENTS.md`, Claude Code loads only `CLAUDE.md`, Codex loads only `AGENTS.md` — the two files must then say the same thing.
- **Skills**: `SKILL.md` directories with spec-only frontmatter (`name`, `description`, optional `license`, `compatibility`, `metadata`) are portable. `.agents/skills/` (or `~/.agents/skills/`) is read by Pi, Codex and OpenCode. Claude Code needs `.claude/skills/` (or a plugin); OpenCode also reads `.claude/skills/`. Covering all four therefore needs two locations (or one plus a copy/link step). Skill scripts must not assume a harness-specific tool name.
- **MCP servers**: the server programs are portable; the config is not shared. The `mcpServers` JSON shape is the same for Pi and Claude Code, but each agent reads its own file, and Codex (TOML) and OpenCode (`mcp.servers`, array `command`, `environment`) need conversion.

**What it cannot carry**

- Anything implemented as a Pi extension: event hooks, tool-call gating, custom tools, slash commands with code, TUI, orchestration and subagent logic, memory wiring, `registerMcpServer`, system-prompt section patching.
- A package-level system prompt: in the other agents it would have to be restated in `AGENTS.md` / `CLAUDE.md`.
- Pi prompt templates: each agent has its own command format (Claude Code `commands/` or skills; others not verified here).
- Pi-specific MCP exposure (`codemode`, `deferred`, `toolExposure`).
- Per-agent caveats: Claude Code `CLAUDE.local.md` suppresses `AGENTS.md`; Codex caps instructions at 32 KiB combined; in Pi, context files load even in untrusted projects while `.agents/skills` does not.

Net: an instructions-plus-skills layer gives the other agents the knowledge and procedures, not the harness behavior.

---

## 9. Assessment: is Pi the right base?

**This section is an assessment, not a verified fact.** Criteria: (1) one installable unit carrying harness, skills, prompt, MCP and memory; (2) depth of control over the agent loop; (3) model/provider freedom and cost control; (4) Windows 11 and Linux; (5) stability and maintenance burden; (6) light compatibility with other agents; (7) license and exit path.

| Criterion | Pi package | Claude Code plugin | OpenCode | Custom agent on an SDK |
|---|---|---|---|---|
| 1. One installable unit | One command; skills/prompts/themes declared, MCP/prompt/agents via extension code [doc] | One plugin declares skills, commands, agents, hooks, MCP, LSP [web] | npm plugin for code; skills and MCP configured separately as far as verified [web, partial] | You build the installer |
| 2. Loop control | Highest of the three harnesses: ~40 events, context rewrite, payload access, tool override, continuation [doc] | Hooks at fixed points via shell/JSON; loop is closed [web, partial] | Plugin hooks; depth not verified [unverified] | Total |
| 3. Model freedom | Any provider, local models, custom providers, virtual-model routing [doc] | Anthropic models [not verified here] | Multi-provider [not verified here] | Total |
| 4. Windows + Linux | Native Windows with Git Bash/PowerShell, documented terminal caveats [doc] | Supported [not verified here] | [not verified here] | Yours to solve |
| 5. Stability | Fast-moving; breaking changes in minors [doc] | Not assessed | Not assessed | You own everything |
| 6. Compatibility | Reads `AGENTS.md`, `CLAUDE.md`, `.agents/skills` natively [doc] | Reads `AGENTS.md` conditionally, own skills dir [web] | Reads all three conventions [web] | n/a |
| 7. License / exit | MIT, forkable, rebrandable [doc][src] | Proprietary product [not verified here] | [not verified here] | n/a |

Reading of the evidence:

- **Pi fits this goal well when the point is to own the harness.** It is the only one of the three whose documented extension surface reaches into context construction, provider payloads, tool replacement and loop continuation, and it is designed on the premise that subagents, plan mode, permissions and memory are user-supplied. The cost is that all of those must be written and maintained, in-process and fully trusted, against an API that still breaks in minor releases.
- **A Claude Code plugin is the better base if the goal is declarative bundling with the least code** and the user accepts a closed loop and a single model vendor: its manifest covers MCP, agents and hooks that Pi leaves to extension code. It was not evaluated in depth here.
- **OpenCode** sits between the two and has the broadest native compatibility with other agents' files, but its plugin capabilities were only partially verified; it should be researched to the same depth before being ruled in or out.
- **A custom agent on an SDK** is not needed for control: Pi's own SDK and RPC mode already allow embedding the same runtime later without abandoning the package.

Conclusion (assessment): Pi is a defensible base for a personal, harness-level ecosystem shipped as one package, provided the design accepts three constraints found above — pin Pi versions and budget for API churn, treat MCP, system prompt and agents as extension-supplied rather than declared, and keep the portable layer (`AGENTS.md` + spec-only skills) free of Pi-specific assumptions. No evidence gathered here shows a strictly better base; the comparison against OpenCode is the least certain part.

---

## 10. Not verified

- Docs not read or only skimmed: `json.md`, `rpc-commands.md`, `rpc-extension-ui.md`, `message-types.md`, `tui.md`, `custom-provider.md`, `models.md`, `providers.md` (headings), `containerization.md` (headings), `terminal-setup.md`, `shell-aliases.md`, `usage.md`, `tmux.md`, `termux.md`, llama.cpp pages; `extensions.md` "Custom Rendering" subsection.
- Example sources other than `subagent/README.md`, `subagent/agents/scout.md` and a few lines of `subagent/index.ts`.
- Other monorepo packages (`pi-durable`, `pi-env`, `chord`, apps `p2`/`p3`): descriptions only.
- Skill discovery order across locations and which copy wins on a name collision.
- Whether MCP prompts are supported; LSP support; behavior of the subagent example on Windows.
- npm-package update semantics for local edits (inferred); whether any install path suppresses dependency lifecycle scripts for packages (source at `780bf31` shows none).
- Codex MCP configuration and Codex plugins (not fetched from Codex docs); OpenCode plugin hook list; Claude Code and OpenCode model/provider, Windows and license details in section 9.
- Provider terms and billing implications of using subscription logins through Pi.
- Source observations come from `main` at `780bf31`, not the exact `v1.6.0` tag.
- Local observation: `pi --help` on this machine already lists flags registered by installed extensions, so the installation is not pristine; nothing under `~/.pi/agent` was read.
