# Assembling an agent ecosystem on Pi: the parts and what each source teaches

Written on 2026-11-24 from the version 5 reference documents in this folder. It is a reading
guide across them, not a design: every statement points to the document and section that holds
the evidence. Decisions belong in `../design/decisions.md`.

Sources: gentle-ai 5.0.0 ([gentle-ai.md](gentle-ai.md)), gentle-shell / gentle-pi 5.0.0
([gentle-shell.md](gentle-shell.md)), Engram 3.7.2 ([engram.md](engram.md)), the methodologies as
shipped ([methodologies.md](methodologies.md)), Pi 1.6.0 ([pi.md](pi.md)).

## 1. The one distinction that explains most of the noise

A rule is either **enforced by code** or **stated as prompt text**. The two cost different things.

| | Enforced by code | Stated as text |
|---|---|---|
| Cost | Written and tested once | Tokens in every session, and in every subagent that loads it |
| Reliability | Holds every time | Holds when the model follows it |
| Failure | A visible refusal with a reason | Silent: the rule is skipped or two rules disagree |
| Where the 45 open contradictions live | None | All of them (`methodologies.md` section 10.4) |

What is code today:

- **In the gentle-ai binary: only the review lifecycle.** Frozen candidate, byte budgets, one
  correction, consent, burn on acknowledgement, the risk tier (`gentle-ai.md` section 2). The ODD
  workflow is text the binary writes into prompts.
- **In gentle-pi: one `tool_call` pipeline.** Writer admission (edit surfaces, a `Spec:` line
  naming a real file), verifier admission (`Risk: item N`), the sensitive-path list, the block on
  waiting while children run, the context backstop, and two test lints (`gentle-shell.md`
  section 3). The checks verify the shape of those lines, not whether they are true.
- **Everything else is text:** task size, the delegation triggers, the evidence budget, test-first,
  when to verify, the 400-line slice, quota recovery for the verifier.

The gentle-pi source states the lesson itself: admission moved into code because "prompt rules
alone did not stop small-task delegation" (`methodologies.md` section 11.1).

## 2. The parts

### 2.1 Harness (the runtime around the model)

How it is built in gentle-pi (`gentle-shell.md` sections 2 and 3):

- A Pi package: extensions loaded in-process, no fork of Pi.
- One large extension holds the harness (`gentle-ai.ts`, 14,023 lines); a second holds the
  subagent runner (`gentle-agents.ts`, 3,728 lines).
- The Pi events that carry it: `before_agent_start` (prompt), `tool_call` (guards and admission),
  `tool_result`, `agent_settled` (continuation and model fallback), `session_start` and
  `session_shutdown` (state).
- The same package also carries a terminal UI, voice, music, a desktop feed and a web view.

To take: a harness can be small if it is only the two things that matter, injecting the prompt
and guarding tool calls. To avoid: one package and one extension set for unrelated features, and
reaching into unexported Pi modules.

### 2.2 Rules and the system prompt

Two delivery models exist side by side:

| | Claude Code (gentle-ai) | Pi (gentle-pi) |
|---|---|---|
| Mechanism | Managed blocks written into `CLAUDE.md` by `sync` | Appended in memory from `before_agent_start` |
| Always loaded | 89,701 managed bytes, about 22,400 tokens | 9,159-byte core; assembled fixture 33,993 bytes |
| On demand | Almost nothing | 11 lazy files, 74,948 bytes, read by absolute path |
| Subagents | Load the whole file again | Get the agent body only; orchestrator blocks filtered out |
| Size control | Drift tests between 12 variants | Byte budgets enforced by tests |
| User text | Shares a file with the managed blocks | `AGENTS.md` stays user-owned |

Evidence: `gentle-ai.md` section 3, `gentle-shell.md` section 4, `methodologies.md` section 1.

To take: the Pi model (small core, lazy files, budget test, user file untouched). To avoid: rule
text in Go string literals, twelve per-agent variants, and text that only makes sense when a
specific binary is present.

The cost of a lazy file is stated in the source: the model must choose to read it, so a rule that
must never be absent cannot be lazy.

### 2.3 Skills

- Format: a directory with `SKILL.md`; name equals directory; a one-line trigger description of
  at most 160 characters is the only routing signal (`gentle-ai.md` section 4).
- Resolution: a registry file indexes skills by trigger and path; the parent passes exact
  `SKILL.md` paths to subagents, which report what they resolved (`gentle-shell.md` section 6).
- A Pi package declares its skills in the manifest; nothing else is needed to ship them
  (`pi.md`).

To take: skills as plain files, exact paths, a lint for the description. To avoid: shipping
maintainer-only skills in the user catalog, and silent drops on name collisions.

### 2.4 Hooks

- **Claude Code:** five hook entries from gentle-ai. Two start the Go binary at every turn end,
  one per subagent stop, and a shell plus the binary run on every prompt. Latency was not
  measured (`gentle-ai.md` section 5).
- **Pi:** no process hooks. Extensions subscribe to events in-process (`gentle-shell.md`
  section 3.1, `pi.md`).
- State written by the Claude stop hook is never pruned: 2,840 files on this machine.

To take: in-process event handlers. To avoid: a process per turn, and state without a pruning
rule.

### 2.5 Subagents and what happens when one is cut off

This is the part behind "workers start again" (`gentle-shell.md` section 5):

- A subagent is a separate `pi --mode rpc` process with its own session file.
- **Automatic recovery exists only when a fallback chain is configured for the profile.** On
  quota, auth, rate limit, outage, timeout or network errors, the same child and conversation move
  to the next model with a prompt to continue from where it stopped. The failed model cools down
  for 30 minutes (quota, auth) or 2 minutes (the rest).
- **Without a chain there is no retry and no switch.** The parent receives a failed task.
- **Manual continuation** needs a finished task with a recorded session file. It starts a new task
  on the old session. A child that died before its first state reply has no session file and
  cannot be continued.
- A queued, running or waiting task cannot be continued, only steered or cancelled.
- Quota recovery for the verifier is prompt text only.

So work restarts from zero in two cases: no fallback chain, or the parent launches a fresh task
instead of continuing the finished one. Neither was observed in a session here; both are read
from the source.

### 2.6 Review (RDD)

- A typed state machine in the Go binary, about 59,000 lines; the agent only relays tokens
  (`gentle-ai.md` section 2).
- The Pi side receives it as a versioned, hash-locked data bundle, contract version 1.6.0, whose
  content changed in 5.0.0 without a version bump (`gentle-ai.md` section 6).
- 5.0.0 removed the blocking pre-delivery gate after nine issues in five days and replaced it
  with a warning; size no longer makes a review due, only a high-risk tier does
  (`gentle-shell.md` changes section, `methodologies.md` changes item 3).
- Always-loaded cost: 18,113 bytes on Claude Code, 11,369 on Pi, dropped on Pi when the switch is
  off (`methodologies.md` section 11.2).

To take: evidence-only risk tiers, a user-owned off switch, one decision function that the rest
only reads. To weigh: the lifecycle is the largest single block of text and code in the stack and
is entered only on high risk or on request.

### 2.7 Memory

From `engram.md`:

- The store and search core is about 5,000 of 81,724 non-test Go lines. Identity, ownership and
  sync are about 35,000.
- Retrieval is lexical only: trigram full-text search with three column weights and small boosts.
  Terms are combined with AND by default, a term shorter than three characters turns the whole
  query into a scan, and the cap is 20 results. The context call is plain recency, not relevance.
- Duplicates are prevented only by a topic key the agent supplies and keeps stable.
- A session that owns one project, with the project taken from the launch directory, is what
  caused the cross-project refusal seen in this project's earlier research.
- The Pi integration is its own package (`gentle-engram` 0.8.0, in the Engram repository). It
  injects one 5,978-byte protocol, registers 23 tools, and the model cannot choose the session.

This bears on decision D1: "better saving and retrieval" has concrete, located limits to improve
on (lexical only, AND default, recency-only context, quality dependent on the agent's titles).

### 2.8 Installer and updates

- gentle-ai: marker blocks, a hash ledger of owned files, a snapshot before every write,
  idempotent writes, and an asset digest that makes review refuse to run after the binary changes
  until a sync (`gentle-ai.md` sections 3 and 8).
- gentle-shell: a launcher of 1,472 lines with three home modes and take-over logic; a compiled
  companion binary installed at `postinstall`, with a local Go build on Windows
  (`gentle-shell.md` section 7).
- A locally edited managed file is skipped silently and dropped from the ledger in both tools.
  That is what froze the ten agent files on this machine.

To take: ledger, snapshot, idempotent write, a diagnostic command. To avoid: silent skipping, and
mutual version pinning between a binary and a package.

### 2.9 Tests of the harness itself

- gentle-shell: 617 test files, about 10,000 cases. 117 files spawn processes, 78 create Git
  repositories, 105 use timers. No duration is published and the suite was not run
  (`gentle-shell.md` section 9).
- Much of the suite pins text: byte budgets, hash fixtures, drift between variants. Those tests
  protect consistency, not that agents follow the text (`gentle-ai.md` section 8.1).

## 3. Whether the methodologies work together

From `methodologies.md` sections 10 and 11:

- **46 contradictions tracked, 45 open.** Of the 36 recorded for 4.x, 1 is resolved, 7 changed and
  28 are unchanged; 10 are new.
- **Version 5 did not change the ODD text.** In gentle-ai it is byte-identical to 4.6.0. The
  release removed legacy review code and de-duplicated; it is not a methodology release.

The five problems that matter most:

1. **Ordinary work is never checked against business rules.** A verdict per spec exists only for
   a named high-risk item; review says requirement compliance is not its job; the BCDD
   walkthrough reads code and must be invoked by the user.
2. **High risk is defined twice.** The agent's six items decide the verifier; the binary's tier
   decides the review. Since 5.0.0 an agent's escalation also makes the review due, which puts a
   consent prompt in front of the user.
3. **The two repositories disagree on the same rules.** The 400-line figure is a hard limit in
   two gentle-ai skills and advisory in gentle-shell; Judgment Day replaces the four-lens review
   in one and is independent of it in the other.
4. **Test-first has three cycle definitions,** and gentle-ai documents a strict switch while the
   Pi prompt says no toggle exists.
5. **Working Agreement rules 1 and 2 have no slot in ODD.** Nothing in either repository mentions
   the contract, and the feature document has no field for a requirement or business rule.

Structural causes, each visible in the sources:

- The same rule is authored in two repositories and rendered for 18 agents.
- Most rules are text, so nothing detects when two of them disagree.
- Each methodology was added for a different audience (a contributor community, a team with
  reviewers) and none was removed.

## 4. What changed in version 5, in one table

| Area | Change | Document |
|---|---|---|
| gentle-ai rule text | Only the two review contract files and one line of `routing.go` | `methodologies.md` changes |
| gentle-ai code | 129 files really differ; legacy review authority and its repair commands deleted | `gentle-ai.md` changes |
| Review due | Only for a high tier; 400 changed lines no longer trigger it | `methodologies.md` changes item 3 |
| Escalation | An agent-named high-risk item adds a verifier and makes review due | `methodologies.md` changes item 2 |
| Pre-delivery gate | Blocking gate removed, replaced by a warning | `gentle-shell.md` changes |
| Pins | gentle-pi pins gentle-ai 5.0.0 and Pi 1.6.0 | `gentle-shell.md` changes |
| Sensitive paths | One shared list, now including `auth.json` | `gentle-shell.md` section 3 |
| Engram | No new release; the document was corrected against the tag | `engram.md` changes |

## 5. Limits of this guide

- Nothing here was observed in a running session. Enforcement and recovery behaviour are read
  from source at the release tags.
- Token figures are bytes divided by four.
- The parent session re-measured thirteen claims against the clones on 2026-11-24; results are in
  `../README.md` section 5. Line-level citations inside the four documents were checked by their
  writers, not all by the parent.
- Each source document has its own "Not verified" section, which takes precedence over this
  summary.

## 6. The same rule set on different hosts (added 2026-11-25)

Every coding agent already carries a harness and rules of its own. A rule set appended to it can
repeat or contradict them. Evidence: [claude-bridge.md](claude-bridge.md),
[codex.md](codex.md), [opencode.md](opencode.md), [deepseek.md](deepseek.md), [pi.md](pi.md).

### 6.1 What each host gives the model before any added rule

| Host | Built-in prompt | Varies by model | Opinions that collide with added rules |
|---|---|---|---|
| Pi 1.6.0 | Short: tool list and per-tool rules | No | Few; the least opinionated host studied |
| Claude Code (through the bridge, SDK 0.3.321) | Long preset, 19 items | Has model-specific paragraphs | 6 conflicts, 4 tensions (`claude-bridge.md` section 9) |
| Codex rust-v0.172.0 | One template per model, 14 entries, 17,766 to 25,959 bytes | Yes, by model name | The newest templates tell the model that stopping to ask frustrates the user, and not to add approval flows or checklists |
| OpenCode v2.4.1 | 1,035-byte base; five model-family variants replace it | Yes, by model name | Depends on the variant: one says never commit and answer in under four lines, another to ask before every git change, another never to create files |
| DeepSeek (a model, not a host) | None of its own | Not applicable | None; the host's prompt applies |

### 6.2 Where an added rule lands

| Host | `AGENTS.md` arrives as | A stronger channel | Can the built-in prompt be replaced |
|---|---|---|---|
| Pi | Context file in the system prompt | An extension appending to the system prompt | Yes, by an extension |
| Claude Code | A user message after the system prompt | Output style, `--append-system-prompt`, hooks | Partly, with an output style |
| Codex | A user message, behind a marker; 32 KiB shared limit | `developer_instructions`; hook context arrives as a developer message | Yes (`instructions`, `model_instructions_file`), discouraged in the source |
| OpenCode | Part of the system prompt, after the base | A plugin `context` hook; an agent's own `system` | Yes, per agent |

### 6.3 Can a rule be enforced in code

| Host | Block a tool call before it runs | Inject text at the right moment |
|---|---|---|
| Pi | Yes, `tool_call` event in an extension | Yes |
| Claude Code | Yes, hooks (per its documentation) | Yes, hooks |
| Codex | Yes, a `PreToolUse` command hook | Yes, hook `additionalContext` |
| OpenCode | Yes, a plugin's `tool.execute.before` | Yes, plugin `context` and synthetic messages |

All four hosts can enforce a rule in code. Section 4.2 of the design proposal said this had not
been verified for Codex and OpenCode; it now is, from source. The mechanisms are four different
programs to write, one per host.

### 6.4 What this changes

- **The prompt depends on the model as well as on the host.** Codex and OpenCode pick the built-in
  text by model name. A rule set checked against one model's template is not checked against
  another's. The profile to keep is per host **and** per model family.
- **The same instruction means opposite things on different hosts.** "Ask before you commit" is a
  duplicate on one OpenCode variant, a contradiction on another, and runs against the newest
  Codex templates' "do not stop to ask".
- **The "ask when it is ambiguous" principle of the proposal meets resistance** on Claude Code
  (item 15) and on Codex's newest templates. Where it matters, it should be a code-level stop, not
  a sentence.
- **`AGENTS.md` is the weakest channel on Claude Code and Codex** (a user message) and a strong one
  on OpenCode and Pi (system prompt). One file, four different weights.
- **A Claude subscription inside OpenCode has the same shape as the Pi bridge**: Claude Code's
  preset replaces OpenCode's prompt and the added rules arrive appended after it.

### 6.5 Limits

Nothing was run on Codex or OpenCode. Prompts were read from source at the release tags; what a
model actually receives was not captured. DeepSeek was read from its API documentation only.
