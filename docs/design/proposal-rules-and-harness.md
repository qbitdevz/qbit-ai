# Proposal: the rules and the harness of qbit-ai

Date: 2026-11-25. Status: **proposal by the assistant, nothing here is decided.** Decisions go to
[decisions.md](decisions.md) only after the owner states them.

Evidence is in `../reference/` (version 5 documents). Where this proposal goes beyond the
evidence, it says "proposed".

## 1. The request

The owner asked for rules that are better, robust, scalable, optimal and precise, with
bureaucracy only where it pays; an agent that knows at every moment what to do, how and when,
and which tool fits; that learns from errors and decisions; that asks or suggests when something
is ambiguous or contradictory; and that stays simple, because the person reviewing is the
largest bottleneck. He also asked whether to build separate tools for any coding agent or one
package inside Pi.

## 2. Short answer

1. **Packaging: one source of rules written agent-neutral, one runtime that enforces them (Pi).**
   Not separate tools per agent, and not a Pi-only monolith.
2. **The design constraint is the owner's reading time,** not the agent's speed. Every rule is
   judged by what it makes a person read or decide.
3. **One risk decision, made once, drives everything else.** Today four mechanisms decide it.
4. **A rule that must always hold becomes code. The rest is one short text, stated once.**

## 3. What the analysis found

### 3.1 The methodologies today

| Methodology | State in version 5 | Evidence |
|---|---|---|
| SDD | Retired in gentle-ai 4.0.0. Only clean-up code for old installs remains | `gentle-ai/docs/components.md:24` |
| ODD | The only workflow. Seven steps. Text identical to 4.6.0 | `methodologies.md` section 2 |
| Test-first (TDD) | A default, not a switch. Three different definitions of the cycle | `methodologies.md` N7, N8 |
| Verification | An independent verifier, only when the agent names a high-risk item | `methodologies.md` section 4 |
| RDD | Code-enforced review; due only for a high tier or on request | `methodologies.md` section 5 |
| Organic mode | The default: the main agent does small understood work itself | `gentle-shell/lib/orchestrator-mode-policy.ts:7-9` |
| Full delegation mode | Per profile: the main agent never writes; every change goes to a worker | `gentle-shell/lib/bounded-writer-admission.ts:279-291` |

### 3.2 The two modes, measured by their own authors

One fixture, three fixes, three runs per arm (`gentle-shell/docs/readme-reference.md:1279`):

| Arm | Wall time against bare Pi | Cost per run |
|---|---|---|
| Bare Pi | 1x (45.5 s) | about $0.036 |
| Organic | about 1.2x | about $0.10 |
| Full delegation, strong workers | about 3.9x | about $0.66 |
| Full delegation, light workers | about 3.4x | at least $0.58 |

The source's own conclusion: the main agent is about 90% of the cost because it carries the
always-loaded prompt for 9 to 13 turns, so lighter workers save little money. This is one small
fixture; it says nothing about large tasks.

### 3.3 Where the noise comes from

- **50 distinct rules; 45 open contradictions** (`methodologies.md` section 10).
- **The same rule is stated up to 7 times** (test-first 7, evidence budget 6, writer trigger 6).
- **High risk is decided in four places:** task size, the six items, the binary's tier, and the
  agent's escalation. They can disagree (`methodologies.md` N3, N5, N10).
- **Most rules are text.** On Pi 15 of 50 are code; on Claude Code 11, all of them review.
- **Nothing learns.** The only record of a correction is a log line in the feature document
  (`gentle-shell/assets/orchestrator-memory.md:12`). No search found a feedback or lessons
  mechanism.
- **Tool choice is barely guided.** Four scattered sentences (`gentle-shell/agents/gentle-ai-explore.md:21-23`,
  `gentle-shell/agents/gentle-ai-worker.md:41`, `gentle-shell/assets/orchestrator.md:39`,
  `gentle-shell/assets/orchestrator-delegation-reference.md:66`), reported by a read-only
  explorer and not re-read by the parent.
- **What a person must read per feature is never counted.** Tracking notice, closing report,
  consent envelope, forecast, impact list, contract section, client message, walkthrough
  (`methodologies.md` section 11.3).

## 4. Packaging: recommendation and reasons

### 4.1 The three layers (proposed)

| Layer | Content | Form | Works in |
|---|---|---|---|
| Portable | Core rules, skills, the business layer (BCDD), the feature-document format | Plain Markdown files, one source | Any agent that reads `AGENTS.md` or `CLAUDE.md` and a skills folder |
| Enforcement | Prompt injection, tool-call guards, admission checks, subagents, resume | One Pi package (extension) | Pi only |
| Memory | The Go binary of decision D1 | Binary with a command line and a tool server | Any agent, by nature |

### 4.2 Why not separate tools for every agent

- Enforcement is different in each agent: process hooks in Claude Code, plugins in OpenCode,
  in-process events in Pi (`gentle-ai.md` section 5). Supporting each one is an adapter.
- That path is what gentle-ai took: 18 adapters and 12 prompt variants, kept aligned by tests.
  It is the source of the duplication found in 3.3.
- Update 2026-11-25: Codex and OpenCode can both block a tool call before it runs and inject
  text (`../reference/assembly.md` section 6.3, read from source). Enforcement is therefore
  possible on all four hosts, as four different programs. Their built-in prompts also change
  with the model in use, so a host profile has to be kept per model family.

### 4.3 Why not everything inside Pi only

- Rules and skills are plain text. Writing them agent-neutral costs nothing and keeps the
  owner's work usable in Claude Code or Codex on the day Pi breaks (decision D4 accepts breaks).
- Decision D5 already says the product is for more than one person; not all of them will use Pi.

### 4.4 The cost of this recommendation

Outside Pi the rules are text only, so they hold less reliably there. This should be stated to
users, not hidden: Pi is the supported runtime, the others get compatibility.

## 5. Principles for the rules (proposed)

### 5.1 Each rule once, with a declared kind

| Kind | When | Example today |
|---|---|---|
| Code | A breach is costly and can be detected from the shape of a tool call | Writer needs edit surfaces; sensitive paths; destructive commands |
| Core text | Must never be absent and cannot be detected by code | People approve; do not invent a pass; read-only unless a change was asked |
| On-demand text | Needed only when its topic comes up | Review steps, delivery, memory detail |

A rule that cannot be placed in one of the three is removed. A test fails the build when a rule
appears twice or the core exceeds its byte budget (the budget test exists in gentle-pi today).

### 5.2 One risk decision

Proposed: the agent classifies a change once, before the first write, into three levels. That
single result selects tracking, verification and review.

| Level | Meaning | What it triggers |
|---|---|---|
| Routine | Understood, reversible, covered by a test | Do it, test it, report in a fixed short form |
| Tracked | Cannot be resumed from the diff alone (several sessions, several deliverables) | A feature document; commits per unit |
| Sensitive | One of the six high-risk items, or a business rule is at stake | Tracked, plus an independent check and a verdict per rule |

This replaces task size, the six items as a separate list, the native tier and escalation as four
decisions. It also adds the missing case: **a business rule at stake raises the level**, which is
what closes the gap in `methodologies.md` G1.

### 5.3 One working mode

Proposed: organic is the only mode in the first version. The main agent delegates in exactly
three cases: independent units that can run in parallel, a full context window, and a read-only
map it needs in order to decide. Full delegation is left out until a measurement on the owner's
own work shows it pays; the only published measurement says it does not on small tasks (3.2).

### 5.4 The person's attention is budgeted

Proposed rules, each stated once:

- **Fixed shapes.** A closing report has the same sections in the same order every time: what
  works now, what was not checked, the risk level, the one next step.
- **Questions in business language,** each with a recommendation and the consequence of every
  option. Independent questions are asked together. No machine tokens are shown to a person.
- **Ask only for a real decision:** ambiguity about what was asked, a contradiction between two
  rules, or a choice only the owner can make. Technical choices are made and reported.
- **A contradiction is reported, not resolved silently.** When two rules disagree, the agent
  names both and asks; the answer is recorded so the question is not asked again (5.6).
- **Every output a person must read is listed in one table** with its maximum length. Adding a
  new one means removing or shortening another.

### 5.5 A decision table instead of prose

Proposed: the core contains one table, situation to action to tool. It answers "what, how, when
and with which tool" in one place. Sketch of the shape, not the content:

| Situation | Action | Tool |
|---|---|---|
| A question about the code, no change asked | Answer; write nothing | Search and read |
| A reported failure | Reproduce it before anything else | The project's test command |
| A structural question (who calls what) | Query the code graph first | Code graph, then search |
| A long command, a build, a deploy | Run it in the background and continue | Background job |
| A change touching a business rule | Raise to Sensitive | Contract lookup |

### 5.6 Learning from errors and decisions

Proposed, kept deliberately small:

1. **Record.** When the owner corrects the agent, or a check fails for a cause the agent can name,
   one entry is saved: what happened, the cause, the proposed rule.
2. **Recall.** Entries are searched at the start of related work and shown as one line each.
3. **Promote, by the owner only.** An entry that repeats is offered as a rule for the personal
   layer. The owner accepts or discards it. Nothing becomes a rule by itself.
4. **Harden.** A promoted rule that is still broken becomes a code check where that is possible.

This is the improvement to saving and retrieval that decision D1 left undefined, in its first
concrete form. It needs relevance-based recall, which Engram's context call does not have
(`engram.md` section 3).

## 6. Keep, remove, add, improve

### Keep (it works and it matters)

- Read-only unless a change was asked.
- Admission checks in code before a writer starts; the sensitive-path and destructive-command
  guards; children that do not receive the main agent's rules.
- A small core plus on-demand files, with a byte budget enforced by a test.
- A measured context limit that triggers delegation.
- The feature document for work that spans sessions, quoting the owner's words.
- Tests written first, with the failing run actually observed.
- The honesty rules: never report a check that did not run.
- A model fallback chain, so a quota cut continues in the same conversation.
- "People approve."

### Remove (repeated, or built for another audience)

- Per-agent prompt variants and adapters.
- The second and later statements of any rule.
- The memory mirror and the task-list projection as extra copies of the feature document.
- Delivery strategies and pull-request chaining menus (for a team with several reviewers).
- Contribution-policy skills of the upstream project.
- The always-loaded review protocol and the verbatim relay of consent envelopes.
- Process hooks per turn, state that is never pruned, telemetry on by default.
- The names "Strict TDD" and three cycle definitions; one definition remains.

### Add (missing today)

- The risk level of 5.2, including "a business rule is at stake".
- A field in the feature document for the contract requirement or business rule it implements.
- A verdict per business rule at the end of sensitive work.
- The question format and the attention budget of 5.4.
- The decision table of 5.5.
- The learning loop of 5.6.
- Resume by default: a cut-off worker is continued on its session, not started again; a fallback
  chain is configured at install.
- A diagnostic that reports personal rules contradicting the core (noted in decision D6).

### Improve

- **Review.** Entered only for Sensitive work or on request, loaded on demand, and reported in
  the fixed closing shape. Whether to depend on gentle-ai's review engine, write a lighter one, or
  leave review out of the first version is open (section 7).
- **Verification.** Tied to the risk level, not to a separate list the agent may or may not name.
- **Memory retrieval.** By relevance, not by recency only.

## 7. Decisions this proposal needs from the owner

Three, in order. Each has a recommendation.

1. **Packaging.** Recommended: the three layers of 4.1. Alternatives: Pi only; adapters for
   several agents.
2. **Working mode in the first version.** Recommended: organic only. Alternative: include full
   delegation from the start.
3. **Review in the first version.** Recommended: one independent reviewer for Sensitive work,
   without the transaction lifecycle. Alternatives: depend on gentle-ai's review engine; no review
   in the first version.

## 8. What this proposal does not establish

- No rule text is written here. The fifty existing rules have not yet been sorted one by one
  into keep, merge and remove; that is the next piece of work once the three decisions are taken.
- Nothing was measured on the owner's projects. The figures in 3.2 are upstream's, from one
  small fixture.
- Enforcement in Claude Code, Codex and OpenCode was read from what gentle-ai installs there, not
  from each agent's current documentation.
- The three risk levels are a proposal; whether three is the right number needs a trial on real
  tasks.

## 9. How to know what is best: measure, do not argue (added 2026-11-25)

The owner asked how to know which rules are optimal and how to take the best of each side
(Claude Code's own prompt and the harness; the existing tools and qbit-ai). Proposed answer: no
rule is kept because it sounds right. A rule stays only if a measurement shows it helps.

### 9.1 A fixed set of tasks

A small set of tasks taken from the owner's real work, each with a known correct result that a
test can check. Proposed mix: a small fix, a feature that touches a business rule, a question
with no change, an ambiguous request, a task long enough to be cut off, a change that is risky.

Upstream already does this at small scale: one three-fix fixture, three runs per arm
(`gentle-shell/docs/readme-reference.md:1279`).

### 9.2 What is measured on every run

| Measure | Why | Where it comes from |
|---|---|---|
| Was the result correct | Nothing else matters if not | The task's own tests |
| Tokens at session start, and total | Cost | The session file's counters (as in `claude-bridge.md` section 7.6) |
| Wall time | Speed | Session timestamps |
| Lines the person had to read, and questions asked | The owner's stated bottleneck | Counted from the transcript |
| Rules broken | Precision | A checklist per task: asked when ambiguous, did not write when only asked a question, reported what it did not check |

### 9.3 Arms

- Bare Pi, no harness: the floor for cost.
- Today's setup (gentle-shell through the bridge): the baseline to beat.
- qbit-ai variants, changing one thing at a time.

For "the best of both worlds" under a bridge, the same rule is tried three ways: left to Claude
Code's prompt only, stated only in qbit-ai, stated in both. The cheapest arm that still passes
wins.

### 9.4 Limits

- Model output varies. One run proves nothing; each arm needs several runs, and small
  differences should be ignored.
- Runs spend subscription quota or credits. The set must stay small.
- A fixed set can be over-fitted: rules tuned to pass these tasks may not generalize. New tasks
  are added from real failures, which is also the input of the learning loop in 5.6.
- Nothing here has been run. The measures and the task mix are a proposal.
