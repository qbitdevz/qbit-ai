# qbit-ai reference documentation

Research completed on 2026-11-20, before any design or code. Its purpose is to let qbit-ai, a
single-package agent ecosystem built on Pi, be designed with full knowledge of the tools it
replaces and of the platform it runs on.

Updated on 2026-11-24 to the version 5 releases of gentle-ai and gentle-shell. The 4.x documents
are kept unchanged under `reference/v4/`. Sections 3, 4 and 7 below were written for 4.x; where
version 5 differs, section 8 says so.

Nothing here is a design decision. Section 6 lists the decisions that were open after the first
research; the ones taken since are in [design/decisions.md](design/decisions.md).

## 1. Documents

| Document | Subject | Version studied | Lines |
|---|---|---|---|
| [reference/assembly.md](reference/assembly.md) | Reading guide: the parts of an ecosystem and what each source teaches | all of the below | 231 |
| [reference/pi.md](reference/pi.md) | Pi, the platform qbit-ai will run on | `@earendil-works/pi-coding-agent` 1.6.0 | 702 |
| [reference/gentle-ai.md](reference/gentle-ai.md) | gentle-ai, the configurator and review engine | 5.0.0 (tag) | 417 |
| [reference/gentle-shell.md](reference/gentle-shell.md) | gentle-shell / gentle-pi, the Pi distribution and harness | 5.0.0 (tag) | 487 |
| [reference/engram.md](reference/engram.md) | Engram, persistent memory, and its Pi package | 3.7.2 (tag) | 487 |
| [reference/methodologies.md](reference/methodologies.md) | ODD, RDD, test-first, verification, BCDD, Working Agreement | as shipped in version 5 | 852 |
| [reference/codex.md](reference/codex.md) | OpenAI Codex CLI: built-in prompts per model, instruction and enforcement channels | rust-v0.172.0 (tag) | 477 |
| [reference/opencode.md](reference/opencode.md) | OpenCode: built-in prompts, agents, plugins, the Claude Agent provider | v2.4.1 (tag) | 368 |
| [reference/deepseek.md](reference/deepseek.md) | DeepSeek as a model provider: limits, price, caching, Anthropic-format compatibility | API documentation of 2026-11-25 | 127 |
| [reference/claude-bridge.md](reference/claude-bridge.md) | What the model receives in Pi through a Claude subscription bridge: layers, repeats, conflicts with Claude Code's own prompt, measured cost, Anthropic's terms | bridge 0.13.0, SDK 0.3.321 | 300 |

Design documents, kept apart from the evidence:

| Document | Content |
|---|---|
| [design/decisions.md](design/decisions.md) | Decisions the owner has stated (D1 to D16) |
| [design/rules-classification.md](design/rules-classification.md) | The 50 existing rules sorted into keep, merge, change and drop, plus 13 to add; approved as the base of the design |
| [design/rules-design.md](design/rules-design.md) | The complete design of all methodologies as one flow, revision 3, with the draft of the always-loaded core |
| [design/rules-design-checks.md](design/rules-design-checks.md) | Paper checks of the design: first draft (sections 1 to 7) and revision 2 (section 8) |
| [design/pending.md](design/pending.md) | Topics the owner raised for later |
| [design/proposal-rules-and-harness.md](design/proposal-rules-and-harness.md) | The assistant's proposal for the rules and the harness; nothing in it is decided |

Read `assembly.md` first: it is the short path through the rest. Then `pi.md` for what is
possible and `methodologies.md` for what the current workflow costs.

## 2. Licensing

All four projects are MIT. Code and prompt text may be reused if the copyright notice is kept.

gentle-ai, gentle-shell and Engram each ship a `TRADEMARKS.md` that reserves their names. A
derived work must use its own name and branding. "qbit-ai" satisfies that; do not reuse the
names `gentle-ai`, `gentle-shell`, `gentle-pi` or `engram` for packages, commands or agents.

## 3. Answers to the questions asked

### Is Pi the right base?

Yes, with known risks. Assessment from `pi.md`, criteria listed there.

- Pi exposes about 40 extension events that reach context construction, provider payloads, tool
  override and loop continuation. That is what "owning the harness" requires.
- gentle-shell is itself a Pi package plus a launcher, not a fork. The approach is proven.
- No strictly better base was found. The comparison with OpenCode is the weakest part of the
  research and was not done at equal depth.

Risks to design around:

- Breaking changes land in minor and patch releases: 5 of the 12 releases after 1.0, with a
  release every one or two days. qbit-ai needs a pinned Pi version and a thin layer between its
  own logic and Pi's API.
- Pi core has no permission system, subagents, background tasks, plan mode or memory. Each one
  is extension work.
- Extensions run in-process with the user's full permissions. There is no sandbox.
- MCP tools are hidden from the model by default (exposure `codemode`).
- One company with one dominant maintainer.

### Can everything ship as one package?

Almost. A Pi package manifest declares only `extensions`, `skills`, `prompts` and `themes`.

| Wanted in the package | How |
|---|---|
| Skills, commands, themes | Declared in the manifest |
| Harness and orchestration | An extension |
| System prompt text | An extension, through the `before_agent_start` event |
| MCP servers | An extension, through `pi.registerMcpServer()` |
| Subagents | An extension that provides its own delegation tool |
| Credentials, sign-ins, `settings.json`, keybindings | Cannot be bundled; they stay with the user |
| External binaries (for example a memory server) | Cannot be bundled; separate install |

Install is `pi install npm:<pkg>` or `pi install git:<repo>@<ref>`; update is
`pi update --extensions`. For git packages the update resets and cleans the installed copy, so
anything the user edits must live outside the package directory.

### Is a `CLAUDE.md` or `AGENTS.md` enough for other agents?

For instructions and plain skills, yes. For behavior, no.

- `AGENTS.md` plus plain skills under `.agents/skills` works in Pi, Codex and OpenCode.
- Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`, and looks for skills under
  `.claude/skills`.
- Nothing an extension does (hooks, tools, orchestration, memory wiring) carries over.

So the compatibility layer can carry the rules and the skills, and nothing else. Details for
Codex and OpenCode were only partly verified; see `pi.md`.

### Does gentle-shell read the Working Agreement added to Pi today?

Yes. `"home": "link"` makes gentle-shell use `~/.pi/agent`, and Pi loads `AGENTS.md` from there
for the main session and for subagents. It does not load in isolated mode or when an
`AGENTS.override.md` exists. Concluded from source; no session was started to confirm it.

## 4. What the research found

### Worth keeping, as ideas

- **Managed blocks with an ownership ledger** (gentle-ai): markers around owned text, a hash
  ledger of owned files, a snapshot before every write, idempotent writes, a dry run and a
  doctor command. The mechanism is small; the tool around it is not.
- **A small core prompt plus files loaded on demand** (gentle-pi): 9 KB always loaded, the rest
  lazy. Compare with about 22,000 tokens always loaded on Claude Code.
- **Engram's core model**: four tables and two full-text indexes, with topic keys for updates.
- **Satellite sessions** (gentle-engram): the fix for writing memory to a second project from a
  session that started elsewhere.
- **The ODD feature document**: specs that quote the user verbatim, tasks, and a log.
- **BCDD**: the only piece that addresses the client and the business rules.

### Worth dropping

- Per-agent adapters and prompt variants: gentle-ai maintains 18 adapters and 12 orchestrator
  variants. qbit-ai targets one agent.
- Always-loaded review protocol text: about 4,465 tokens for a lifecycle that, as installed,
  is entered only on high risk or on request.
- Rules stated several times: delegation triggers, the evidence budget and the review contract
  each appear two to four times.
- Telemetry that is on by default, and per-session state that is never pruned (2,732 files
  found on this machine).

### The gap nobody covers

Ordinary work is never checked against the business rules. RDD defers to verification,
verification runs only for the six high-risk items, and the BCDD walkthrough only reads code.
This is the user's stated bottleneck: understanding and explaining what was built, and
validating that it meets the business rules. See `methodologies.md` and the BCDD design proposal
at `D:/Proyectos/Propios/BCDD/odd/briefs/diseno-deuda-de-comprension.md`.

### Contradictions in the current rules

`methodologies.md` recorded 36 for 4.x and tracks 46 for version 5, 45 of them open (section 8).
The ones that mattered for design in 4.x:

- Who selects review lenses: "never select lenses" against "choose the lenses yourself".
- The 400 changed-lines figure: advisory in ODD, a hard limit in two skills.
- Questions: "one at a time" against "batch independent decisions".
- Extras: allowed by the Working Agreement, against test-first "add no other cases" and against
  the verification method "flag every behavior outside scope".
- "Delivered": by ODD evidence in one place, only by a person in another.
- Working Agreement rule 2 (traceability) has no slot in the ODD document format.

A single-package ecosystem can state each rule once. That is its main structural advantage.

## 5. Verification of the research

Each document separates verified from inferred claims. The parent session re-checked these
against the sources on 2026-11-20:

| Claim | Result |
|---|---|
| All four projects are MIT; three have `TRADEMARKS.md` | Confirmed in the cloned repositories |
| Engram rejects writes to a second project from a session bound to the first | Confirmed: error text and hook found in source |
| Pi manifest keys are `extensions`, `skills`, `prompts`, `themes` | Confirmed in the installed `docs/packages.md` |
| `pi.registerMcpServer()` exists | Confirmed in the installed `docs/extensions.md` |
| Git package updates reset and clean the installed copy | Found in `package-manager.ts`; the exact conditions were not traced |
| gentle-shell links to `~/.pi/agent`; Pi loads `AGENTS.md` there | Confirmed in the launcher and in Pi's resource loader |
| gentle-pi orchestrator core is about 9 KB | Confirmed: 9,160 bytes |
| gentle-ai managed blocks are 587 lines and 89 KB | Confirmed: 587 lines, 89,430 bytes |
| 2,730 stop-hook files accumulated | Confirmed: 2,732 at the time of the check |
| The lens contradiction | Confirmed: both sentences are in the installed file |
| No private data or credentials in the documents | Confirmed by pattern search |

Known limits of the research:

- Token counts are estimates (bytes divided by four), not tokenizer output.
- Source was read from each repository's main branch, not from the exact installed tags.
- No interactive session of Pi or gentle-shell was started, and no review was run.
- Engram Cloud was studied from documentation and code only; nothing was contacted.
- The OpenCode comparison is shallow.
- Several Pi documents were only skimmed: `json.md`, `rpc-commands.md`, `tui.md`,
  `custom-provider.md`, `providers.md`.

Re-measured by the parent session against the release-tag clones on 2026-11-24:

| Claim | Result |
|---|---|
| gentle-pi core prompt is 9,159 bytes | Confirmed |
| 11 lazy prompt files total 74,948 bytes | Confirmed |
| `routing.go` is 46,661 bytes | Confirmed |
| Embedded assets: 128 files, 670,674 bytes | Not re-counted the same way; 108 Markdown files, 603,734 bytes measured. `gentle-ai.md` now states both |
| The review contract version is 1.6.0 | Confirmed in `contracts/review-provider-contract/CONTRACT_SEMVER` |
| gentle-shell has 617 test files | Confirmed |
| The Pi memory package is in the Engram repository, version 0.8.0 | Confirmed |
| The harness `tool_call` handler starts at `gentle-ai.ts:13296` | Confirmed |
| `before_agent_start` is used in `gentle-ai.ts` | Confirmed (6 occurrences) |
| The ODD shared sections are byte-identical between 4.6.0 and 5.0.0 | Confirmed with `diff` |
| Engram has 81,724 non-test Go lines | Confirmed |
| The pre-delivery gate is gone from gentle-shell 5.0.0 | Consistent: 1 file mentions it in 4.9.0 `lib`/`extensions`, none in 5.0.0 |
| Model fallback sends a "continue from where it stopped" prompt | Confirmed at `gentle-shell/lib/model-fallback-notice.ts:32` (the document cites lines 24-26) |

Limits of the version 5 update: no session of Pi, gentle-shell or gentle-ai was started; no test
suite and no review was run; `sync` was not run, so what 5.0.0 writes to this machine was read
from source; line-level citations were checked by each document's writer, not all by the parent.

## 6. Open decisions before design

These belong to the project owner. The research informs them and does not make them.

1. **Memory.** Depend on the Engram binary, embed a smaller store, or write one. Engram is about
   82,000 lines, most of it project identity and sync; its core is four tables.
2. **Scope of the first version.** Which pieces go in first. The earlier recommendation in this
   project was: rules in one place, then BCDD and the status brief, then task tracking, then
   memory, then review.
3. **Pi version policy.** Which Pi version to pin and how often to move it.
4. **Methodology.** Which rules of ODD, RDD and test-first survive, each stated once.
5. **Distribution.** npm or git, and where user-owned configuration lives so that updates do
   not destroy it.
6. **Compatibility layer.** Whether to generate `AGENTS.md` and `CLAUDE.md` from one source, and
   for which agents.
7. **Repository.** This folder is not a git repository yet.

## 7. Findings about this machine

Not about qbit-ai, but found during the research and worth acting on:

- The ten agent files in `~/.pi/agent/agents` were edited by hand on 2026-11-04, dropped out of
  the managed-assets ledger, and are skipped by every refresh since. The worker contract there
  is older than the 4.9.0 orchestrator prompt.
- Three copies of gentle-pi 4.9.0 are installed (npm global, `~/.pi/agent/npm`, and a bundled
  prefix under the local application data folder). Which one a launch runs was not determined.
- gentle-ai telemetry is on by default.
- The Working Agreement now exists in four instruction files that must be kept identical by hand.

## 8. Version 5 update (2026-11-24)

What changed between the versions studied first (gentle-ai 4.6.0, gentle-pi 4.9.0) and 5.0.0.
Detail is in the "Changes" section that opens each reference document.

- **It is a clean-up release, not a methodology release.** The ODD text in gentle-ai is
  byte-identical to 4.6.0. The real changes are in the review code: legacy review authority and
  its repair commands were deleted.
- **A review is due only for a high-risk tier.** Reaching 400 changed lines no longer triggers
  one. This resolves one of the 36 contradictions.
- **An agent can now escalate.** Naming a high-risk item adds the independent verifier and also
  makes the review due, which puts a consent prompt in front of the user.
- **The blocking pre-delivery gate was removed** from gentle-pi and replaced by a warning, after
  nine issues in five days.
- **Contradictions: 46 tracked, 45 open.** One resolved, 7 changed, 28 unchanged, 10 new.
- **Engram has no new release.** Its document was corrected against the 3.7.2 tag (18
  corrections) and extended on retrieval and on the Pi package.

Statements in sections 3, 4 and 7 that version 5 changes:

| Earlier statement | Now |
|---|---|
| Review protocol text is about 4,465 tokens always loaded | 18,113 bytes on Claude Code (about 4,500 tokens); 11,369 bytes on Pi, dropped when the switch is off |
| gentle-pi core is 9,160 bytes | 9,159 bytes, with a test budget of 9,347 |
| Managed blocks on Claude Code: 587 lines, 89,430 bytes | 89,701 managed bytes measured from 5.0.0 source; this machine still has the 4.x layout because no sync was run |
| 2,732 stop-hook files | 2,840 on 2026-11-24, still never pruned |
| The 400 changed-lines figure is advisory in ODD and a hard limit in two skills | Still so, and it no longer triggers a review |
| Go reads `~/.pi/gentle-ai/models.json` | Wrong in the 4.x document: no Go file mentions it in either tag |

Facts new to this update that bear on the owner's stated problems:

- **Workers that start again.** Automatic recovery after a quota or provider failure exists only
  when a model fallback chain is configured for the profile; without one the task fails and
  nothing retries it. A finished task can be continued by hand on its old session
  (`reference/gentle-shell.md`, section 5).
- **Slow tests.** gentle-shell's suite is 617 files and about 10,000 cases; 117 files spawn
  processes and 78 create Git repositories. No duration is published and it was not run here.
- **Bureaucracy.** Outside the review lifecycle and a handful of admission checks in gentle-pi,
  every workflow rule is prompt text (`reference/assembly.md`, section 1).
