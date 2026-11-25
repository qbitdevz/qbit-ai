# Pi through the Claude bridge: what the model actually receives

Written on 2026-11-25. Subject: a Pi session whose provider is `claude-bridge`, which runs the
model through the Claude Agent SDK and the user's signed-in Claude Code session.

## How this was established

Three sources, kept apart because they differ in strength:

- **[O] Observed.** The session that wrote this document runs on this exact setup
  (`PI_PROVIDER=claude-bridge`, `CLAUDE_AGENT_SDK_VERSION=0.3.321`, gentle-shell 5.0.0, Pi 1.6.0).
  The assistant described the instructions it received. This is a first-hand reading of one
  session, not a byte capture: sizes were not measured and wording is summarized.
- **[S] Source.** gentle-shell 5.0.0 at its release tag.
- **[D] Documentation.** Claude Code's public documentation, read on 2026-11-25
  (`code.claude.com/docs/en/memory`, `.../output-styles`).

- **[B] Bridge source.** The installed `pi-claude-bridge` 0.13.0, read on 2026-11-25 with the
  owner's permission by a read-only explorer; line numbers are the explorer's.
- **[M] Measured.** Token counters from this session's own Pi session file, and the hook names in
  `~/.claude/settings.json`, both read with the owner's permission. No values were printed.

Sections 1 to 6 were written before the bridge source was read. Section 7 holds what the source
and the measurements added, and closes several of the unknowns in section 6.

## 1. The layers, in the order the model receives them [O]

| # | Layer | Author | Content |
|---|---|---|---|
| 1 | Claude Code preset | Anthropic, through the SDK | Identity as Claude Code; security policy; harness notes; confirmation before irreversible actions; faithful reporting; model identity; environment; context management; "finishing work"; memory and notes; "do not create planning documents unless asked" |
| 2 | Pi base prompt | Pi | "A coding assistant running inside pi"; a text list of tools; one rule block per tool; pointers to Pi's documentation |
| 3 | Appended harness text | gentle-pi and other extensions | Persona and identity; work continuity; the ODD steps; orchestrator core; the review contract; design and todo guidance; an "effective skills" table; the memory protocol |
| 4 | Project context | The user | `~/.pi/agent/AGENTS.md` (design-skill priorities and the Working Agreement) |
| 5 | Skills catalog | Pi | About 70 skills, each with name, description and path |
| 6 | Working directory and MCP server list | Pi | |
| 7 | Tool declarations | Pi tools exposed through the bridge | Every tool as a schema with a long description, named `mcp__custom-tools__<tool>` |
| 8 | Per-turn additions | Claude Code and gentle-pi | The user's email as a reminder; an environment block; harness notices |

Not present in the session [O]:

- The content of `~/.claude/CLAUDE.md` (the gentle-ai managed blocks). The bridge did not load it.
- Claude Code's built-in tools. Every tool available is a Pi tool behind the `mcp__custom-tools__`
  prefix.
- A Claude Code memory directory.

Whether Claude Code's own hooks, settings or skills run in bridge mode could not be observed from
inside the session.

Why layer 3 arrives at all [S]: gentle-pi appends to `systemPromptOptions.appendSystemPrompt`
instead of returning a system prompt, because the bridge "drops a handler-returned
`systemPrompt`" and forwards only the structured options after its own preset
(`gentle-shell/lib/append-system-prompt.ts:1-4`; `tests/append-system-prompt-route.test.ts:11-14`).

## 2. Repeated content [O]

| What | Where it appears | Times |
|---|---|---|
| Who the assistant is | "Claude Code" (layer 1), "a coding assistant running inside pi" (2), the persona (3) | 3 |
| The review lifecycle | The tool rule block (2), the review contract (3), the tool descriptions (7) | 3 |
| The list of tools | Text list (2) and schemas (7) | 2 |
| Per-tool usage rules | Rule block (2) and each tool's description (7) | 2 |
| "Prefer file tools over shell" | Layer 1 and layer 2 | 2 |
| "Keep working, do not stop to ask needlessly" | "Finishing work" (1) and "Authorized work continuity" (3) | 2 |
| Confirm before destructive or outward actions | Layers 1, 3 and 4 | 3 |
| Ten skills | Once in the "effective skills" table (3), again in the catalog under a `gentle-ai-` name with a second path (5) | 2 |
| Environment facts (directory, platform, model, date) | Layer 1, layer 6, layer 8 | 2 to 3 |

Sizes were not measured. gentle-shell's own budget document covers the default provider only and
excludes "provider serialization" (`gentle-shell/docs/prompt-budget.md:26`); no budget exists for
the bridge [S].

## 3. Instructions that disagree [O]

| # | Claude Code preset says | The harness says | Effect seen |
|---|---|---|---|
| 1 | Do not create planning, decision or analysis documents unless the user asks | Create `odd/tasks/<feature>.md` automatically for large work, without asking | The assistant has to pick one each time |
| 2 | Save to memory only what is durable and changes future behavior; do not keep records of completed work or task status | Mirror the task document to memory and refresh it at each task transition | Same |
| 3 | Refers to an Edit tool whose description requires a prior read, and to a "Memory section" | No such tool description and no such section exist in the session | Dead text |
| 4 | A message arriving mid-turn is "a message the user sent while you were working" | The harness delivers its own notices (todo list, budgets) through that same channel | A harness notice is framed as the user's words. gentle-pi adds a note to counter it for the reply language |
| 5 | You are Claude Code | You are "el Gentleman", not a generic assistant | Two identities in one prompt |

Rows 1 and 2 are the kind of conflict that makes behavior vary from one session to the next.

Related, from source [S]: under this provider gentle-pi wakes the parent with a real user message
(`pi.sendUserMessage(..., { deliverAs: "steer" })`) where other providers get a hidden message
(`gentle-shell/extensions/gentle-agents.ts:1742-1749`). That is the mechanism behind row 4.

## 4. What Claude Code says about its own instruction channels [D]

- `CLAUDE.md` "is delivered as a user message after the system prompt, not as part of the system
  prompt itself"; it is treated "as context, not enforced configuration", with "no guarantee of
  strict compliance, especially for vague or conflicting instructions".
- Target size: under 200 lines per file; "longer files consume more context and reduce adherence".
- An output style changes the system prompt; a custom one leaves out Claude Code's built-in
  software-engineering instructions unless `keep-coding-instructions` is set.
- `--append-system-prompt` appends without removing anything.
- For "something that has to happen every time", the documentation points to hooks.

## 5. What changes without notice

- **The Claude Code preset (layer 1).** It belongs to Anthropic and ships with the SDK. It can
  change with any SDK or Claude Code release, and it contains model-specific paragraphs, so it can
  also differ by model.
- **Pi's base prompt and tool descriptions (layers 2 and 7).** Pi releases every one or two days.
- **The bridge's own preset and forwarding rules.** External package; gentle-shell mentions
  versions 0.9.3 and 0.12.0 [S].

A rule set written against today's layer 1 can become a duplicate or a contradiction after an
update, with no error anywhere.

## 6. Unknown before the bridge was read, and what would settle each

| Unknown | How to settle |
|---|---|
| The exact bytes and tokens of each layer | Read the session file's usage records, or capture one request |
| Whether the bridge uses Claude Code's full preset, a shorter one, or its own text | Read the installed `pi-claude-bridge` source |
| Whether Claude Code settings, hooks, skills or memory load in bridge mode | Same |
| Whether Pi's `before_provider_request` event sees the final prompt under the bridge | Same, plus one test session |
| Whether prompt caching holds across turns | gentle-shell records 17 cache prefix breaks before a fix and 0 after, in a task note only (`gentle-shell/odd/tasks/cost-speed-painpoints.md:182`) |
| Whether Anthropic's terms allow this use of a subscription | Read the current terms; not checked here |

## 7. The bridge from its source, and the measurements

### 7.1 Identity [B]

`pi-claude-bridge` 0.13.0, MIT, repository `elidickinson/pi-claude-bridge`. It calls
`@anthropic-ai/claude-agent-sdk` pinned to exactly 0.3.321, the same version the session reports
in `CLAUDE_AGENT_SDK_VERSION`. A second package, `pi-claude-bridge-askclaude` 0.1.2, only registers
the `AskClaude` tool.

### 7.2 How the prompt is built [B]

- The bridge passes `systemPrompt: { type: "preset", preset: "claude_code", append: <Pi's whole
  system prompt> }` (`src/index.ts:2021-2022`). Pi's text is forwarded untouched
  (`src/index.ts:1879`; `src/transcript.ts:7-10`).
- So the model always receives Claude Code's full preset **and** Pi's full prompt. This is by
  design, not an accident.
- The bridge removes two things from the preset: the git instructions
  (`includeGitInstructions: false`) and any output style (`outputStyle: "default"`). The owner's
  Claude Code output style "Gentleman" is therefore not applied in Pi.
- A configuration key, `provider.systemPromptPreset` in `~/.pi/agent/claude-bridge.json`, set to
  `false` or `null`, sends Pi's text alone without the preset (`src/config.ts:34`). The bridge's
  own code warns that Anthropic may then classify the prompt as a third-party application
  (`src/index.ts:331,347-348`, `THIRD_PARTY_SUSPECT`). On this machine the key is not set.

### 7.3 What the bridge already prevents [B]

| Possible duplicate | Setting | Result |
|---|---|---|
| `CLAUDE.md`, `AGENTS.md` and `.claude/rules` loaded by Claude Code as well as by Pi | `claudeMdExcludes` (`src/cc-child.ts:89`) | Excluded; Pi is the only source |
| Claude Code's built-in tools next to Pi's | `tools: []` (`src/index.ts:1998`) | Off |
| Claude Code's automatic memory | `autoMemoryEnabled` default `false` (`src/config.ts:48-49`) | Off |
| MCP servers from the Claude configuration | `strictMcpConfig` default `true` (`src/index.ts:1967`) | Ignored |
| Two compactions | `DISABLE_AUTO_COMPACT=1` (`src/cc-child.ts:12-13`) | Claude Code's is off |

### 7.4 What the bridge does not prevent

- **User hooks run.** The bridge loads `settingSources: ["user"]` (`src/index.ts:2005`), and its
  README says hooks in `~/.claude/settings.json` fire on bridge turns and can duplicate guidance
  [B]. That file holds 28 hook entries on this machine [M]:

  | Event | Entries | Commands |
  |---|---|---|
  | `UserPromptSubmit` | 4 | CodeGraph prompt hook; `gentle-ai skill-registry` through PowerShell; `qbit-vault`; Orca |
  | `Stop` | 3 | `gentle-ai review stop-hook`; `gentle-ai telemetry runtime`; Orca |
  | `SessionStart` | 2 | `gentle-ai review stop-hook`; Orca |
  | `SubagentStop` | 2 | `gentle-ai telemetry runtime`; Orca |
  | `PreToolUse`, `PostToolUse` | 7 | `qbit-vault` on Claude Code tool names; Orca on every tool |
  | Other events | 10 | Orca |

  Not observed: which of them actually ran in this session. The `qbit-vault` matchers name
  Claude Code's tools (`Bash`, `Read`, `Write`), and in bridge mode tools are named
  `mcp__custom-tools__<tool>`, so those matchers probably do not match. If so, the credential
  guard does not cover Pi sessions through that path.
- **The same job done twice.** gentle-pi maintains the skill registry in-process, and the
  `gentle-ai skill-registry` hook does the same for Claude Code. In bridge mode both are eligible.
  Likewise the review reminder exists in gentle-pi and as the `Stop` hook.
- **Plugins.** 13 are enabled in the user settings [M]. Whether they load in bridge mode was not
  found in the bridge's code.
- **Claude Code's own skills list.** The provider path does not set `skills: []`; the AskClaude
  path does, with a comment that Claude Code would otherwise list every skill under `~/.claude`
  [B]. In this session no such list was seen [O]. 67 skill directories exist there [M].

### 7.5 Harness messages delivered as user messages [B]

- A mid-turn message is pushed as a real `user` message (`src/index.ts:1584-1622`).
- The bridge creates synthetic `user` messages of its own: after a rewrite, after a resume
  ("[Your session was interrupted and resumed. ...]"), and `"[continue]"` when there is no text
  (`src/index.ts:1669,1676-1677,1940`).
- It disables two of Claude Code's own nudges ("Continue from where you left off", "The user
  hasn't heard from you") (`src/cc-child.ts:21-29`).

This confirms row 4 of section 3: under the bridge, a harness notice and the person's words
arrive through the same channel.

### 7.6 Measured cost of this session [M]

| Measure | Value |
|---|---|
| Tokens written to the cache by the first request, before any work | 61,446 |
| Model calls so far | 35 |
| Tokens read from the cache, total | 3,986,866 |
| Tokens written to the cache, total | 489,274 |
| Uncached input tokens, total | 88 |
| Output tokens, total | 66,605 |

- The fixed cost of opening a session on this setup is about 61,000 tokens. The first user
  message was five words, so nearly all of it is instructions, the skills catalog and tool
  declarations.
- gentle-shell's own budget for its assembled system text is 40,000 bytes, about 10,000 tokens,
  and it states that it excludes other extensions, skills, project instructions and provider
  serialization (`gentle-shell/docs/prompt-budget.md:26`). The remaining 50,000 or so tokens are
  the Claude Code preset, the tool declarations of every installed extension, the skills catalog
  and the project context. That remainder was not broken down by layer.
- Caching works: almost all input is read from the cache. The prefix is still re-read on every
  call, so its size is paid, at the cached rate, 35 times so far.

### 7.7 When the preset changes [B]

The SDK version is pinned exactly by the bridge, so the Claude Code preset changes when the
bridge is updated to a new SDK, not on its own. The bridge already hashes the system prompt it
sends (`promptDigest`, `src/index.ts:1902`) and starts a new session when it changes. Nothing
compares the new preset with the rules appended after it.

### 7.8 Still unknown

- The size of each layer separately.
- Which hooks and plugins actually run in a bridge session.
- Whether Pi's `before_provider_request` event sees the final prompt under the bridge.
- Whether Anthropic's terms allow this use of a subscription. The bridge's README says "Yes, as
  far as I can tell" and mentions a billing change that was announced and withdrawn [B]. The
  terms themselves were not read.

## 8. What Anthropic's published terms say (read on 2026-11-25)

This is a reading of public pages, not legal advice. Anthropic can change them and states that it
may enforce "without prior notice".

| Source | What it says |
|---|---|
| Claude Code "Legal and compliance", authentication section (`code.claude.com/docs/en/legal-and-compliance`) | Sign-in with a subscription "is intended exclusively for purchasers of" the plans "and is designed to support ordinary use of Claude Code and other native Anthropic applications" |
| Same | Developers building products or services, "including those using the Agent SDK, should use API key authentication" |
| Same | "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users"; developers "may not collect, store, or intermediate Claude.ai credentials or session tokens" |
| Same | This does not "prevent an end user from signing in to the unmodified Claude Code binary with their own Claude subscription" |
| Same, usage policy | Plan limits "assume ordinary, individual usage of Claude Code and the Agent SDK" |
| Agent SDK overview (`code.claude.com/docs/en/agent-sdk/overview`) | "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK" |
| Help Center, "Use the Claude Agent SDK with your Claude plan" | Update of 2026-06-15: previously announced changes are paused; "Claude Agent SDK, `claude -p`, and third-party app usage still draw from your subscription limits" |
| Consumer Terms of Service | Prohibits access "through automated or non-human means" except through an API key "or where we otherwise explicitly permit it"; access may be suspended or terminated without notice for a material breach |
| Help Center, "Monthly API credits for Max, Ultra, and Team plans" | Max includes 100 USD of API credits a month, usable for the Claude API and the Agent SDK with an API key; no payment method needed; "API requests stop" when they run out unless credits were bought |

How the bridge relates to these lines, from its README: it "runs Claude Code through the official
Agent SDK" and uses the subscription quota; its author writes "Is this allowed? Yes, as far as I
can tell". Pi's own maintainers publish a separate provider, `pi-claude-code`. Not verified:
whether the bridge stores any credential (`~/.pi/agent/claude-bridge/accounts.json` was not
opened), and whether the SDK runs an unmodified Claude Code binary in this setup.

Reports of accounts suspended in January 2026 for using subscription tokens in third-party
clients come from secondary sources (press and issue trackers) and were not verified here.

## 9. The Claude Code preset, item by item, and where it meets a harness

Source: the assistant's own reading of the preset it received in this session [O] (model
Fable 5.2, SDK 0.3.321, bridge 0.13.0, git instructions and output style removed by the bridge,
built-in tools off). Summarized, not quoted. Another model or SDK version may receive a
different text.

| # | What the preset tells the model | Relation to a harness appended after it |
|---|---|---|
| 1 | It is Claude Code, an agent that works toward the user's goals using its own judgment | **Conflict** with a second identity or persona; "own judgment" pulls against a fixed protocol |
| 2 | Security policy: help with authorized security work, refuse destructive or evasive uses | Fixed. No rule should try to change it |
| 3 | Output is shown as Markdown in a terminal; reference code as `path:line` | Compatible; restating it is duplication |
| 4 | A denied tool call means the user declined: adjust, do not retry the same call | Compatible, and useful to a harness that blocks calls |
| 5 | System messages can arrive mid-conversation; hook output is treated as feedback from the user | **Risk**: a hook's text, or a harness notice, carries the user's authority |
| 6 | A message arriving mid-turn is a message the user sent while the model was working | **Conflict** when the harness sends its own notices through that channel (section 7.5) |
| 7 | Prefer dedicated file and search tools over shell commands; run independent calls in parallel | Duplicate of Pi's per-tool rules |
| 8 | Use they/them when a person's pronouns are unknown | Compatible |
| 9 | Confirm before actions that are hard to reverse or face outward; an approval does not carry over to the next context; look before deleting | Duplicate of harness safety rules. **Tension** with "make work-unit commits without asking" and with session-wide grants |
| 10 | Report outcomes faithfully: failed tests, skipped steps | Duplicate of the honesty rules |
| 11 | Which model it is; prefer the newest Claude models when building AI applications | **Tension** with a personal rule such as "free tier only" or a project on another provider |
| 12 | Context is summarized automatically; do not wrap up early or hand off because of context | **Conflict** with a context limit that tells the agent to delegate |
| 13 | Act once there is enough information; do not re-open settled decisions; give a recommendation, not a survey | **Tension** with "explore first" steps; **conflict** with relaying every option without a recommendation |
| 14 | A content rule about games that recreate existing ones | Fixed |
| 15 | Do not stop while work is owed; work through ordinary obstacles; do not invite the user to redirect or offer to wait; leave deliberate blockers alone | Duplicate of work-continuity rules. **Tension** with any rule that says stop and ask |
| 16 | A note about an Edit tool and a "Memory section" | Dead text here: neither exists in bridge mode |
| 17 | Memory: save only what is durable and changes future behavior; no records of completed work or status; weigh soft feedback lightly; question old cautions | **Conflict** with mirroring task state to memory |
| 18 | Do not create planning, decision or analysis documents unless the user asks | **Conflict** with creating a task document automatically |
| 19 | Per turn: the user's email as a reminder; an environment block; downloaded files are untrusted | Duplicate of the environment facts Pi sends |

By kind (an item can be in two groups): conflicts 1, 6, 12, 13, 17, 18; tensions 9, 11, 13, 15;
risk 5; duplicates 3, 7, 9, 10, 15, 19; fixed content rules 2, 14; dead text 16; compatible 4, 8.

What was seen to happen in this session when two instructions disagreed [O]: for items 17 and 18
the assistant followed the harness (it created the task documents and the memory mirror); for
item 15 it followed the preset. No rule in either text says which wins, so the outcome can differ
between sessions.

A pattern that removes several conflicts without fighting the preset: items 17 and 18 contain
their own exception ("unless the user asks", "what the user would otherwise restate"). A rule
written as the user's standing request ("I ask for a task file for work that spans sessions")
fits inside the exception instead of contradicting the item. This is a proposal, not tested.
