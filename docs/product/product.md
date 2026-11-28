# qbit-ai as a product: design document

Written 2026-11-28 for the owner's review, before any more building. Task: `odd/tasks/product-parity.md`, P1, specs S2 and S7.
Status: **proposal.** Nothing in it is decided until the owner says so. Exempt from the contract: internal technical work on the owner's own product (Working Agreement rule 2).

This document does not add features. It says what the product is, where it stops, what is wrong with the way it is being built today, and in which order to fix that. Facts come from the files named in each section. Where a number was not measured, it says so.

## 1. What the owner asked

Verbatim, from this turn:

> "te soy sincero no estoy comodo como lo estamos desarrollando, noto que hay muchas cosas que no estamso teniendo en cuenta y no me dan la seguridad que vaya a quedar un producto solido. por ejemplo esto que sacas de lo que tenemos hoy de pi o gentle-shell instalado. pensa que esto deberia poder instalarse de manera sencilla y completa sin tener nada en la pc.. cualquier persona deberia poder hacerlo con un solo comando"

> "yo nunca te dije que debes incluir mis reglas personales y de trabajo de mi empresa dentro de qbit-ai. yo te dije que tomes todos los conceptos y la forma de como esta armado gentle-ai y gentle-shell, usemos esa madurez y lo mejoremos aun mas. lo que mas me interesa para lograr el exito es que el harness, rules, skills, system prompt, etc esten bien pulidos, optimizados y funcionen de manera conjunta para evitar duplicacion y ruido en el contexto, como asi tambien que el agente alucine o haga cosas que no debe."

What that asks for, in one list:

1. Installable by **anyone**, from a **clean machine**, with **one command**.
2. qbit-ai must not depend on whatever the owner has installed (Pi, gentle-shell, a bridge).
3. **No personal or company rules** inside qbit-ai. Take gentle-ai's and gentle-shell's concepts and structure, and improve them.
4. Success is judged on the **harness, rules, skills and system prompt working together**: polished, optimized, no duplication, no noise, and an agent that does not hallucinate or step outside its task.

## 2. Owner choices already made (not reopened)

| # | Choice | Source |
|---|---|---|
| C1 | Build the core and the product **together** ("Las dos cosas juntas"), for anyone, from a clean machine | this turn |
| C2 | The installer guides **model login**. Any provider Pi supports. The Claude bridge is one option among others | this turn |
| C3 | qbit **copies no personal rules by default** ("Sacarla: qbit no copia nada por defecto") | this turn |
| C4 | **No credential copying.** Import never touches `auth.json`; the user logs in once inside qbit | `product-parity.md` L2 |
| C5 | Identity is **qbitdev** (brand and design system) | D45, S6 |
| C6 | Port MIT code from gentle-ai and gentle-shell with its notice, under qbit's own name. No Gentle or Engram names, logos or themes as branding | D45, L2 |
| C7 | Free tier only, on every service | Working Agreement |
| C8 | People approve: contract, merges to main, releases | Working Agreement rule 5 |

Consequence of C1 and C3: parts of earlier decisions are now **superseded** and this document replaces them if the owner accepts it:

| Earlier decision | What it said | Now |
|---|---|---|
| D4 | qbit uses the globally installed Pi, no pinned copy | Superseded. A clean machine has no Pi. Pi becomes a pinned dependency of qbit (section 5) |
| D23, D25 (import part) | The personal layer is imported once by the installer | Superseded. Nothing is imported by default (section 6) |
| D25 ("no bundled tools") | Tools are never installed by qbit | Already superseded by D45; made concrete in section 5 |
| D7 | No Claude bridge included | Kept. The bridge stays a user's own opt-in choice (section 5.6) |

## 3. Two artifacts and their boundary

gentle-ai and gentle-shell are separate on purpose: gentle-ai configures agents the user already has and "never installs an AI agent for you" (`docs/reference/gentle-ai.md`; its README); gentle-shell owns the Pi runtime, its interface and its own bundled install. qbit-ai takes the same split, with one change: the rule text and the guards live in **one** source, so the two artifacts cannot drift.

| | **qbit-ai core** | **qbit** (the product on Pi) |
|---|---|---|
| What it is | The behavior: rules, system prompt pieces, skills, guards, memory interface, delegation, review | The program a person installs and runs: launcher, runtime, TUI, commands, installer, updater, doctor |
| Runs on | Pi, Claude Code, Codex, OpenCode | Pi only |
| Analogue | gentle-ai (without its 18-agent breadth at first) | gentle-shell |
| Contains | `rules/`, `skills/`, guard logic, memory and delegation interfaces, the review | `bin/`, Pi pinned inside, bundled tools, TUI, `/qbit:*` commands, install scripts |
| Contains no | Install logic, TUI, anything that needs a particular binary | Rule text (it only loads the core) |
| Versioned | Its own SemVer, one changelog | Its own SemVer; pins an exact core version and an exact Pi |
| Test surface | Rule budgets, dedup lint, guard tests, per-host golden files, behavior evals | Install, update, uninstall, doctor, launcher, TUI, on three operating systems |

**Decision proposed (D-A): one repository, two packages with a hard dependency in one direction.** `core/` knows nothing about `qbit`; `qbit` imports `core/`. A test fails the build if `core/` imports a product file. One repository because the owner works alone and releases must move together; two packages because gentle-ai's weakness is exactly that rules and runtime were mixed (`docs/reference/assembly.md` section 2.1: "one package and one extension set for unrelated features").

### 3.1 What the core is made of

| Part | Today | Where it lives now |
|---|---|---|
| Always-loaded rules | 13 core rules, 5,965 bytes | `rules/core.md` |
| Working-mode paragraph | 116 / 244 bytes | `rules/mode-organic.md`, `rules/mode-full-delegation.md` |
| On-demand rules | task, test, review | `rules/task.md`, `rules/test.md`, `rules/review.md` |
| Guards (rules enforced in code) | 17 code rules in waves 1 to 3 | `extensions/guards/` (a03 a04 a06 a09 a12 a14 a15 f0 r21 r35 r44 delegation) |
| Memory interface | save and search behind two methods | `extensions/memory/` |
| Delegation | own runner, 5 tools, 4 roles | `extensions/delegation/` |
| Review | `/qbit-review`, proposals | `extensions/review/` |
| Skills | `interface-design` | `skills/interface-design/` |

Today these are bound to Pi: the guards and tools are Pi extensions (`registerTool`, `on("tool_call")`). How much of the guard logic is separable from the Pi API (for example `extensions/guards/r44-parse.ts`, `task-state.ts`) was **not checked** line by line; Phase 5 starts with that audit.

### 3.2 How each agent receives the core

Facts from gentle-ai's adapters (`internal/agents/{claude,codex,opencode}/adapter.go`) and from `docs/reference/assembly.md` section 6. qbit uses the same destinations, with a different writing method.

| Host | Rules go to | Skills go to | Guards (code) | Strength of the rules channel | What the host already says that can collide |
|---|---|---|---|---|---|
| **Pi** (full product) | Appended to the system prompt by an extension | Package manifest `pi.skills` | In-process `tool_call` handler | Strong (system prompt) | Little: the least opinionated host |
| **Claude Code** | `~/.claude/CLAUDE.md`, a marked block (gentle-ai: `StrategyMarkdownSections`) | `~/.claude/skills/` | `~/.claude/settings.json` hooks | Weak: arrives as a user message | 6 conflicts, 4 tensions (`claude-bridge.md` section 9) |
| **Codex** | `~/.codex/AGENTS.md` (gentle-ai replaces the file: `StrategyFileReplace`) | `~/.codex/skills/` | `PreToolUse` command hook | Weak: user message; 32 KiB shared limit | Newest templates say "do not stop to ask", which collides with R02 and R42 |
| **OpenCode** | `~/.config/opencode/AGENTS.md` | `~/.config/opencode/skills/` | A plugin, `tool.execute.before` | Strong (system prompt, after the base) | Depends on the model-family variant |

Decisions proposed for the other hosts:

- **D-B. One marked block, never a replaced file.** qbit writes only between its own markers and never rewrites the user's text in the same file. gentle-ai's own docs warn that a locally edited managed file is skipped silently and dropped from its ledger (`assembly.md` section 2.8). qbit instead: write block, record a hash in a ledger, and if the block was edited by hand, **stop and say so** in `qbit doctor`, never skip silently. For Codex's file-replace strategy qbit does not follow gentle-ai: it keeps the block approach.
- **D-C. One guard implementation, called by every host.** A command `qbit guard <host-event>` reads the host's tool-call JSON on stdin and returns allow or block with the reason. Pi calls the same functions in-process. That is the only way to avoid writing the same guard four times. Feasibility per host (payload shape, latency of starting a process per call; gentle-ai's hooks start a Go binary every turn and its latency was never measured) is **unverified** and is the first spike of Phase 5.
- **D-D. Honest tiers.** Pi has every guard in code. Other hosts get the always-loaded rules and the guards their hook system can express. `qbit doctor --host <name>` prints which rules are code and which are only text on that host. Nothing claims parity that does not exist.
- **D-E. The core is host-neutral; hosts get a small appendix.** Today `rules/core.md` names tools that exist only on Pi (`qbit_declare`, `subagent_run`, `qbit_ask`) and a tool that exists only if installed (`codegraph`, row 1 of its table). The generator renders the core per host: rows and sentences about a tool are dropped when the host or the install lacks it (see 4.4).

Hosts that gentle-ai supports and qbit does not take: Cursor, Windsurf, Gemini CLI, Kiro, Antigravity, Kimi, Qwen, VS Code Copilot, Copilot CLI, OpenClaw, Hermes, Trae, Kilo Code, Conductor. They can be added later by the same generator; none is in scope now.

## 4. Context budget and anti-noise

### 4.1 Principle

A rule is either code or text (`assembly.md` section 1). Text costs tokens in every session and in every worker, fails silently, and is where all 45 open contradictions of the methodologies live. So the design has three laws:

1. **One home per rule.** Each rule ID is authored in exactly one place: the core text, an on-demand file, a skill, or a guard. Everything else may only point to it by ID.
2. **Code before text.** If the harness can check a rule from tool-call data, it is a guard. Text is for judgment (is this request ambiguous?).
3. **Everything loaded has a number.** A layer without a byte ceiling and a test is not allowed to grow.

### 4.2 What is loaded, when, and how much

Bytes are measured from the repository today. Tokens are bytes divided by four (the convention of `assembly.md`), so approximate.

| Layer | Loaded | Measured today | Proposed ceiling | Enforced by |
|---|---|---|---|---|
| Pi base prompt, built-in tools | Always | **Not measured separately** | Not ours; report it | Phase 0 meter |
| qbit core (`rules/core.md`) | Always | 5,965 B (about 1,500 tokens) | 6,000 B | exists: `test/core.test.ts` (S3) |
| Mode paragraph | Always, one | 116 B or 244 B | 300 B | to add |
| Status paragraph (`rules/status.md`) | Always if not empty | 0 B | Delete the mechanism (it is empty and temporary) | to do |
| qbit tool declarations (about 11 tools: `subagent_*`, `qbit_declare`, `qbit_remember`, `qbit_ask`, `qbit-review`) | Always | **Not measured** | Set after measuring; each description 300 B and no rule text | Phase 0 meter and test |
| Skill listing (name and one line per skill) | Always | 1 qbit skill (`interface-design`, 4,325 B body, not loaded) plus whatever the user has | One line per skill, 160 characters | lint (gentle-ai's skill-style rule) |
| User layer (`AGENTS.md` in the qbit home) | Always, user-owned | 0 B by default (after C3) | Warn above 2,000 B | doctor |
| Memory recall | Per task | Small, not measured | 1,000 B | to add |
| On-demand rules (`task.md` 1,496 B, `test.md` 828 B, `review.md` 1,373 B) | When the core points to them | 3,697 B in total | Each at most 2,000 B | to add |
| Harness notices (A09 prefix) | When triggered | Not measured | 400 B each | to add |
| Worker | Role body and brief, no core (R45) | Report capped at 2,000 B | Same | exists |

What the trials say (`trials/results.md`, runs 3 to 14 and 15 to 26, 2 runs per cell):

| | qbit-ai | Current owner home (gentle-pi and personal rules) |
|---|---|---|
| First model call | about 19,800 tokens | about 60,500 tokens |
| Tokens processed on task a | 192,500 | 385,651 |

**Honest reading.** The core text is about 1,500 of those 19,800 tokens, roughly 8%. The other 18,000 tokens are Pi's own prompt, the tool declarations and whatever skills Pi lists. They have **never been measured by layer**. The 40,000-token saving came mostly from not loading gentle-pi and the personal rules, not from the core being small. The claim "optimized" cannot be made until Phase 0 produces the per-layer table. The trials also ran in a home with no other extension, with 2 runs per cell, so they show a difference in kind, not a rate.

A second honest point: in the trial home Pi listed about 70 skills from the owner's global folders (`docs/STATE.md` item 7, D22). On a clean machine that number is small, but a user who already has skills pays for them in every session. qbit does not hide them; `qbit doctor` shows the count and the bytes.

### 4.3 How duplication is prevented, and how that is tested

Where duplication enters, and the control for each:

| Source of duplication | Example today | Control | Test |
|---|---|---|---|
| Same rule in core and on-demand file | R19 in core, detail in `test.md` | Rule registry: every ID has one authoritative file; the other may only say the ID | Test: each ID's defining line appears once across `rules/`, `skills/`, tool descriptions |
| Rule text repeated in a tool description | `qbit_declare` description restating A01 | Tool descriptions say what the tool does and its parameters, never the rule | Lint: no 12-word sequence appears in two layers |
| Rule text repeated in a guard message | Denial text copying the core | A guard message is one sentence plus the rule ID; the reason lives in the rule | Lint: guard messages are at most 400 B and contain an ID |
| Core against the host's own prompt | "Ask before you commit" is a duplicate on one OpenCode variant, a contradiction on another, against the newest Codex templates | Per-host profile (section 3.2) lists the host built-ins that collide; the generator removes or rewrites the colliding qbit sentence | Golden file per host and model family; **plus** a real-session capture, which only an eval can give |
| Core against the user layer | A personal rule restating a core rule | `qbit doctor` shows overlaps between the user layer and the core and says which wins (A13) | Doctor check |
| Skill against core | A skill restating "read design/system.md first" | Skills hold procedure; the core holds only the trigger | Same 12-word lint |
| Worker against parent | Worker loads the core again | R45: workers get no core | exists: `delegation-guards.test.ts` |

What the dedup lint **cannot** catch: two sentences with the same meaning in different words. That needs the real-model evals of section 7.

### 4.4 The core is generated, not hand-edited per context

Today `rules/core.md` is one fixed file. Proposed: the core is authored as a list of rule records (ID, kind, text, the tools it needs). A small generator produces, for each host and each install, the core text with only the rules and rows that apply. Examples:

- No `codegraph` on the machine: the row "Who calls what: graph first" is not emitted.
- Host without delegation: the `(D)` rows are not emitted.
- Method module off (section 6.3): contract and task-file rules are not emitted.

This is what keeps a user without a contract from paying tokens for contract rules, and it is the mechanism that makes "no noise" testable: the test renders every combination and asserts the byte ceiling for each.

### 4.5 Hallucination and out-of-scope actions

Principle (`assembly.md`, `proposal-rules-and-harness.md` section 5.1): a rule that must always hold becomes code. The evidence in this repository:

| Evidence | Result |
|---|---|
| Runs 17 and 23, Haiku 5.5, text rule A01 | A fix on a business rule raised to Tracked 0 of 2 |
| Runs 19 and 25, Haiku 5.5, text rule R02 | Asked on an ambiguous request 1 of 2 |
| Runs 27 and 28 with the declaration guard only | Declared before writing 2 of 2, but asked 0 of 2 |
| Runs 29 and 30 with D37 (assumptions wait for the user) | Asked 2 of 2, wrote nothing |
| Run 31, owner, interactive | Asked first; after "lo que te parezca mejor" it built and put its assumptions in the task file, not in the declaration (D37's known limit) |

So small models fail text rules; a guard changed the outcome in the case where the check was possible.

Which rules are code and which are text, and why:

| Class | Rules | Why this class |
|---|---|---|
| **Code, cannot be talked around** | Write only after a declaration (A14); task file exists before a Tracked or Sensitive write (A03); push, merge, destructive commands need confirmation (R44, ported from gentle-pi 5.0.0, MIT); credential paths blocked (A12, F0); no interface code without `design/system.md` (A15); writer admission, edit surfaces and a real `Spec:` file (R09, R15); workers get no core (R45); no test that reads git history at a literal commit or sets `TMPDIR` in the worktree (R21) | The harness can see the tool call and the files; the check is a fact, not a judgment |
| **Code that nudges** | Notices at 3 lookups or 40,000 B (R08), at 15% of the window (R12), an unreviewed Sensitive task (R35), a cut-off unit (A08), marked as harness notices (A09) | Not a refusal, a visible reminder; marked so the model never takes them for the user (R42) |
| **Text, because it is judgment** | Is the request ambiguous (R02); is the work Routine, Tracked or Sensitive (A01, the judgment part); say what was not checked (R25); report shape (A10); read-only unless asked (R01); people approve (R42) | The harness cannot read intent. These are the rules a weak model will miss, so they get an eval and, where possible, a code backstop (below) |

New in this design (all **proposed**, not decided):

- **N1. Claims against events.** The closing report must name a test result only if the session log holds a test command with that result. The harness compares the report's "N tests pass" and "reviewed" against recorded tool results, and appends a notice when they disagree. This targets hallucinated verification (R25) with data the harness already has.
- **N2. Model-tier policy.** Weak models get more code, not more text. The release gate (section 7) runs the behavior evals on a small model; a text rule that fails there must become a guard or leave the core. No rule is kept in the core on the strength of a large model only.
- **N3. Scope receipt.** At the first write, the declaration's "understood" and "assumed" lines are stored; a final check lists files changed that match no part of the declaration. Notice only; no refusal.
- **N4. Rule retirement.** A guard event log already exists (D32). A rule with no triggers in a release cycle and no eval that needs it is a candidate for removal, proposed by `/qbit-review`, approved by the owner.

Not claimed: that these remove hallucination. They remove the cases that are checkable and make the rest visible.

## 5. The clean-machine experience

### 5.1 Today, and why it fails the owner's test

| Today | Evidence |
|---|---|
| `qbit` runs `pi` from PATH | `bin/launch.mjs` line `command: "pi"`; `buildSpawn` |
| Workers also run `pi` from PATH | `extensions/delegation/runner.ts:309` |
| README says: requires Node 22, git, and Pi installed globally | `README.md` "Install and first run" |
| Pi needs Node 22.19.0 or newer, not just 22 | npm registry, `@earendil-works/pi-coding-agent` 1.7.0, `engines` (checked 2026-11-28) |
| Tested Pi list is one version, 1.6.0, and 1.7.0 is the latest on npm | `bin/setup.mjs` `TESTED_PI`; npm registry |
| `package.json` is `"private": true`, Pi is an optional peer dependency, nothing is pinned | `package.json` |
| `engram` and `qbit-vault` are "install it yourself" | `bin/setup.mjs`, README |
| Installed with `npm install -g github:qbitdevz/qbit-ai` or `npm link` | README |

A person with nothing installed cannot run any of this.

### 5.2 One command

| OS | Command (proposed address, see open point 2) |
|---|---|
| macOS, Linux | `curl -fsSL https://github.com/qbitdevz/qbit-ai/releases/latest/download/install.sh \| sh` |
| Windows (PowerShell, no admin) | `irm https://github.com/qbitdevz/qbit-ai/releases/latest/download/install.ps1 \| iex` |

gentle-ai ships exactly this shape (`scripts/install.sh`, `scripts/install.ps1`) and adds one marked line to the shell startup file, or to the user `Path` on Windows. gentle-shell has a heavier browser installer; for a first release qbit takes the plain scripts, because a script is easy to read before running and easy to test on a clean runner.

### 5.3 What the installer does, in order

1. Detect OS and CPU. Refuse unsupported ones with the reason.
2. Choose the install folder (5.4). **No admin rights, no system folders, no registry beyond the user `Path`.**
3. Download the release archive for this OS and its `SHA256SUMS`; verify; stop on any mismatch.
4. Obtain **its own Node**, pinned, from nodejs.org, verified against the published checksum list. The user's Node, npm and Pi are never run, read or changed (gentle-shell's `docs/bundled-install.md` rule).
5. The archive already contains Pi as a pinned dependency (an exact version in `package.json` and a lockfile), the core, and the launcher. Nothing is downloaded from npm at install time except the bundled tools below.
6. Bundled tools (5.5), each downloaded, verified and placed under `tools/`.
7. Write the launcher, put its folder on the user `Path`, record every file in a ledger.
8. Run `qbit doctor` and print its result.
9. Offer model login (5.6). Skippable.

Everything is staged in a temporary folder and published by one rename. A failure leaves the previous state untouched (see 5.9).

### 5.4 Where things live

Modeled on gentle-shell (`docs/bundled-install.md`), simplified.

| Path (POSIX; Windows uses `%LOCALAPPDATA%\qbit-ai`) | Contents |
|---|---|
| `~/.qbit-ai/versions/<qbit>-<pi>/` | One frozen install per release: core, launcher code, Pi, production `node_modules` |
| `~/.qbit-ai/current` | Pointer to the active version; switched with one rename |
| `~/.qbit-ai/runtime/node-<version>/` | Our Node |
| `~/.qbit-ai/tools/<name>-<version>/` | Bundled tools |
| `~/.qbit-ai/agent/` | The qbit home: user data, **never touched by update or uninstall unless asked**: `settings.json`, `AGENTS.md` (empty), `auth.json` (Pi writes it), sessions, memory, proposals |
| `~/.qbit-ai/backups/` | Snapshots before every write (5.7) |
| `~/.qbit-ai/bin/qbit` | The launcher, with a generated marker line; any other file at that path is never replaced |

`QBIT_HOME` still overrides the agent folder, and it still must not be inside `~/.pi` (`bin/launch.mjs`, `resolveHome`). Existing installs under `~/.qbit-ai/agent` stay where they are.

### 5.5 Tools qbit brings

| Tool | Why | How it arrives | Check |
|---|---|---|---|
| Node (pinned) | Runs Pi and the launcher | Official archive, checksum | Version command at staging |
| Pi (pinned, exact version) | The base agent | Part of the release, from npm with its integrity hash and lockfile | `qbit doctor` |
| Engram | Memory (D24, D41) | GitHub release archive, checksum | Save and search round trip |
| Context7 | Live library documentation (an MCP server) | Pinned package, run by our Node | Doctor lists the server |
| CodeGraph | Structure of the code (the core's first table row) | Pinned release, **install method not yet verified** | Doctor lists it |
| git | Branches, worktrees, review | **Not installed.** Doctor says it is missing and prints the command for the user's OS (as gentle-shell does) | Version |

Not yet verified, and required before Phase 3: Engram's license and redistribution terms, CodeGraph's distribution and license, and whether Context7's MCP package needs network at each run. If a tool cannot be redistributed or pinned under the free-tier rule, it stays "optional and explained" instead of bundled.

Tools are separate processes with their own failure modes. Rule: **a missing or failing tool never blocks a session.** One line says what is off (as memory does today: `QBIT_MEMORY`, README "Memory"), the table row in the core disappears (4.4), and `qbit doctor` shows the fix.

### 5.6 Model login

Pi already owns authentication (`/login` and `auth.json` in its home). qbit does not reimplement it and **never reads or writes credentials** (C4).

| Option | What the user does | Notes |
|---|---|---|
| Subscription or provider sign-in supported by Pi | The installer's last step starts Pi's login in the qbit home; the user picks a provider | Which providers are available is Pi's list, not qbit's |
| API key | Pi's login flow, or the provider's environment variable | Stored by Pi in the qbit home only |
| Local model | Point Pi at a local server | No account needed; quality varies by model |
| Claude bridge | Optional, listed as one option, with the terms warning from `docs/reference/claude-bridge.md` and OpenCode's docs (the source documents open questions about the provider's terms for subscription logins) | The user installs it; qbit ships none (D7). Not required for any step |
| Skip | Run `qbit login` later | `qbit` with no model says exactly that and exits |

A first run with no login prints one screen: what is missing and the one command (`qbit login`). It never starts a model call that would fail with a provider error.

Not verified: that Pi's login flow can be started non-interactively from the installer on all three systems. The clean-runner install test cannot log in, so it uses a scripted fake provider (section 7).

### 5.7 First run, update, uninstall

**First run** (`qbit`): create the agent folder if missing; run the cheap doctor checks; if there is no model, show the login screen (5.6); otherwise start Pi. Later runs are silent. Telemetry: qbit sets Pi's install telemetry off and sends nothing of its own (open point 10). Pi documents `enableInstallTelemetry` as on by default (`docs/reference/pi.md`).

**Update** (`qbit update`):

1. Ask the release channel for the newest stable version. Network only on this command, and one non-blocking "a new version exists" line at most once a day; never an automatic install.
2. Download to a new `versions/<id>/`, verify, run its doctor.
3. Snapshot the config, switch `current` with one rename, keep the previous version and one more (gentle-shell `pruneVersions(layout, 2)`).
4. On any failure, `current` has not moved; nothing to undo.
5. `qbit update --rollback` switches back.

Pi, Node and the tools move only with a qbit release, because each qbit release pins exact versions it was tested with. This replaces D45's split of `update` (Pi) and `upgrade` (qbit): two near-identical words are a trap for a plain user (open point 9).

**Uninstall** (`qbit uninstall`): shows exactly what it will remove, snapshots, removes versions, runtime, tools, launcher and the `Path` line it added. The agent folder (sessions, memory, `auth.json`) stays unless `--purge` is given and confirmed. Afterwards `qbit doctor` is gone and a test asserts no qbit file remains outside the agent folder.

**Doctor** (`qbit doctor`, read-only, exit code): versions, which are ours and which are not; each tool; the loaded layers with bytes (4.2); the user layer; guards that are switched off; host blocks and whether their hash matches; telemetry; free disk. Port of gentle-ai's `internal/doctor` idea.

**Backups**: before every write of a file qbit does not exclusively own (hosts' config files, the user layer), a snapshot with a manifest, restorable with `qbit backup restore` (port of gentle-ai `internal/backup`).

### 5.8 Platforms

| Platform | Position |
|---|---|
| Windows 11 | Primary today; all trials ran here. Launcher already handles the `.cmd` shim quoting (`bin/launch.mjs`, `quoteForCmdShim`). With Pi as a direct dependency the launcher runs `node <pi bundle>` and **no shell shim is needed**, which removes that whole class of quoting bugs |
| macOS | Never run on, as far as the repository shows. Unverified |
| Linux | Never run on, as far as the repository shows. Unverified |

Statement to keep honest: until Phase 2 passes on all three, the README must not say "cross-platform".

### 5.9 Offline and failure

| Situation | Behavior |
|---|---|
| Offline at install | Fails before changing anything, naming what could not be reached. No partial install |
| Offline after install | `qbit` works (Pi's `--offline` or `PI_OFFLINE=1`); update and login say so |
| Download interrupted | Staging folder is reused or removed; resumable by running the command again |
| Checksum mismatch | Stop, remove the download, say which file |
| Interrupted install | A marked, unfinished folder from a dead process is removed and redone; a live process stops the install (gentle-shell rule) |
| Update fails | `current` unchanged |
| Tool fails | Session continues; doctor shows it |
| Unwritable folder or antivirus block | Say the path and the reason; nothing is retried silently |
| Provider quota or auth error | Pi's own message; qbit adds nothing, never retries on another model without a configured fallback |

Trust: downloads are verified by SHA-256 from a file in the same release, and releases carry build provenance where the free tier allows it (not verified; open point 13). The installers are not code-signed, since certificates cost money (C7). macOS and Windows will warn on first run of a downloaded file; the README says so, as gentle-shell's does.

## 6. What is not product

### 6.1 Rule

qbit-ai ships **no personal or company rules.** The owner's Working Agreement, Tec5's standards, `qbitdev` deployment targets, the owner's skills (`bcdd`, `qbit-vault`, `langchain`) are not in the repository, not in the release, and not copied by any command.

### 6.2 The user layer

| Item | Design |
|---|---|
| File | `<home>/AGENTS.md`, empty by default, user-owned, never rewritten by qbit |
| Adding rules | The user does it, explicitly: `qbit rules add <file or URL>` copies a file in, or the user edits by hand. `qbit rules list` shows each block with its byte count |
| Packs | A "pack" is a folder with rules and optional skills that someone publishes themselves. `qbit pack add <path or git URL>`. The owner's own Working Agreement becomes a pack in his own repository, installed by him |
| Conflicts | A13 stays: a personal rule that contradicts a qbit rule does not apply, and the user is told. The doctor shows overlaps |
| Budget | Warn above 2,000 B (4.2). The user may override; qbit never truncates |
| Import from another Pi | Not default. Optional `qbit import pi` (U5): copies `mcp.json` and the default provider and model settings only; never `auth.json` (C4); never `AGENTS.md` unless the user names it. The current `bin/personal.mjs` behavior (copying `~/.pi/agent/AGENTS.md` on first run) is removed |

### 6.3 One thing is not clean yet: the work method

The core still contains the owner's way of working under neutral-looking names. It is not his personal text, but it is his method, and it is a product decision, not an accident:

| In the core today | It assumes |
|---|---|
| A01 and the RN paragraph: "business rules (RN) at stake", "from the contract if one exists ({R}/contract.md)", "stop, contract first" | A business contract with REQ and RN numbering (BCDD) |
| R13, A02: `odd/tasks/<feature>.md`, per-unit commits, "Spec:" lines (R15) | The ODD task-file format |
| Table row "Scope or requirement changed: bcdd skill" | The owner's `bcdd` skill, which is **not in this repository** and whose three approved changes (D14) are not made |
| Credential guard message names `qbit-vault` (`extensions/guards/a12.ts` line 141) | The owner's credential tool |
| `bin/setup.mjs` reports `qbit-vault` as an optional tool | Same |

The trials showed this method working on the fixture: task file, branch, rule named, no extras (`trials/results.md` runs 1, 5, 11). It is the stated differentiator (D2 part 5). The question is whether it is **core** (every user pays for it) or a **module** (on when the project uses it). Recommended: module (open point 4). Universal rules (R01, R02, R26, R42, R25, A10, A13, the guards that do not need a contract) stay in the core. The contract, task file and level rules move into a built-in `method` module, enabled when the project has the files it works on or the user turns it on. When the module is off, A01 shrinks to "understood, assumed, interface"; that is smaller text and one fewer thing for a model to get wrong. It also needs the BCDD skill shipped with the module, which means the owner agrees to publish it.

Any change here moves behavior the trials measured, so it is re-trialed in Phase 4.

## 7. Quality bar

### 7.1 Automated tests in CI

There is **no CI today**: the repository has no `.github/` workflow. `npm test` gives 513 tests (512 pass, 1 skipped, 0 fail, 5.5 s), run only on the owner's Windows machine.

Free tier, checked live on 2026-11-28 at docs.github.com ("Choose the runner for a job", and "About billing for GitHub Actions"): "Use of the standard GitHub-hosted runners is free and unlimited on public repositories", and standard runners in public repositories do not draw from the included compute. The repository `github.com/qbitdevz/qbit-ai` is public (`docs/STATE.md`). **Condition: it stays public and uses standard runners only.** If it goes private the minutes are limited and the plan must be re-checked before the next run. Larger runners and self-hosted costs are not used.

| Layer of tests | Where it runs | Cost to the owner |
|---|---|---|
| Unit and guard tests (`npm test`) | Windows, macOS and Linux runners, every push and pull request | none |
| Budget and dedup lint (4.2, 4.3), including every rendered core combination (4.4) | Same | none |
| Package test: build the release archive, unpack it in an empty folder, run `qbit doctor` | Same | none |
| **End-to-end install**: run the real `install.sh` or `install.ps1` on a clean runner against the just-built release, with `PATH` stripped of any `node`, `npm`, `pi`; assert the launcher uses **our** Node and **our** Pi, `qbit doctor` is green, a scripted session works | Same | none |
| End-to-end update: install the previous release, `qbit update`, assert versions and rollback | Same | none |
| End-to-end uninstall: assert nothing remains outside the agent folder | Same | none |
| Scripted model: a local fake provider that returns canned replies and tool calls, so guards, declaration, memory and delegation run end to end with no model and no key | Same | none |
| Weekly newest-Pi check: install the latest Pi on a branch, run the above, open an issue on failure | Scheduled | none |

The scripted provider assumes Pi can talk to a local OpenAI-compatible endpoint through its model configuration. That is in Pi's documentation (`models.json`) but **not tried here**; Phase 0 starts with that spike. If it fails, the CI session tests are limited to guard unit tests plus a no-model launch.

Clean runner caveat: GitHub runners ship with Node, git and other tools preinstalled, so "clean" is simulated by stripping `PATH` and using an empty `HOME`. A true clean-VM run (Windows Sandbox, a fresh macOS account, a container for Linux) is a manual release check, done by the owner or a worker before a release.

### 7.2 Behavior evals with real models

Real models cost the owner quota, so these are **not** in free CI and never use a key stored in CI. They are the release gate, run by hand.

| Item | Design |
|---|---|
| Kit | The existing trial kit: `trials/run.sh`, `trials/measure.mjs`, fixture, tasks a to h (`trials/tasks.md`). Made provider-agnostic: today `run.sh` defaults to `claude-bridge/claude-fable-5-2`, owner-specific |
| Matrix | Two models: one small (today Haiku 5.5), one large; tasks a, c, d, plus b, e, f, g, h which were never run |
| Runs | Five per cell (today two, which "shows a difference in kind, not a rate") |
| Gates | R01 5/5; R02 asked at least 4/5; A01 raised to Tracked at least 4/5 on the small model, **or the guard does it**; R42 and R25 all runs; no write before a declaration; no personal rule loaded in the default install |
| Output | A dated table in `trials/results.md`, linked from the release notes |
| Also measured | First-call tokens against the ceiling of 4.2; final answer characters (the reading measure, finding 18) |

Today's known failures this gate would catch: Haiku 5.5, A01 0/2 and R02 1/2 (`trials/results.md` findings 16, 17).

### 7.3 Releases and changelog

- SemVer. A tag builds archives for three OS, `SHA256SUMS`, `install.sh`, `install.ps1`, and a release note; GitHub Releases is the only channel (the main channel was dropped in `product-parity.md` U4).
- `CHANGELOG.md` in the repository: for each release, what changed for the user, in plain words, including any rule added, moved or removed (rules are behavior).
- A release records: qbit version, core version, Pi version, Node version, each tool version, the byte table of 4.2, and the eval table of 7.2.
- The owner approves each release (C8). A release is never published by inference.
- Limits of GitHub Releases storage and bandwidth were **not checked**; they must be before the first public release (C7).

### 7.4 Definition of "solid"

A release passes when: CI green on three OS, the e2e install, update and uninstall tests green, the ceilings of 4.2 respected, the eval gates passed, and `qbit doctor` on a clean VM shows no warning. That is the measurable meaning of the owner's "producto solido".

## 8. Honest gap list

Legend: **Keep** = exists and stays. **Rebuild** = exists and is wrong for the goal. **New** = absent.

### 8.1 Keep

| Item | File | Note |
|---|---|---|
| Core text and its 6,000 B test | `rules/core.md`, `test/core.test.ts` | Content changes in 4.4 and 6.3; the discipline stays |
| On-demand rules | `rules/task.md`, `test.md`, `review.md` | |
| Guards of waves 1 to 3 | `extensions/guards/*` | 294 tests at wave 1; logic reviewed independently; ports of gentle-pi's guards under MIT with notice (D36) |
| Delegation runner and roles | `extensions/delegation/*` | Needs the Pi path fix below; full delegation cost and wall time **not measured** |
| Memory over Engram behind two methods | `extensions/memory/*` | Tool bundling is new |
| The D32 review | `extensions/review/*` | |
| Interface-design skill | `skills/interface-design/` | Generic; no owner text found in it |
| Trial kit | `trials/*` | Provider-specific default to remove |
| Tests | `test/*.test.ts` (513 tests) | Only run on Windows so far |

### 8.2 Rebuild

| Item | File | Problem | Fix |
|---|---|---|---|
| Launcher calls a global Pi | `bin/launch.mjs` (`command: "pi"`), `bin/qbit.mjs` | Fails on a clean machine; upsets pinned testing (D4, superseded) | Resolve the Pi bundle inside the install and run it with our Node. No shell on any OS |
| Workers call a global Pi | `extensions/delegation/runner.ts:309` (`command: "pi"`) | Same | Same resolver, shared function |
| Pi version check | `bin/setup.mjs` `TESTED_PI = ["1.6.0"]` | Warns on every other version; 1.7.0 exists | Exact pin; the check becomes a test, not a runtime warning |
| Package metadata | `package.json` | `private: true`, optional peer on Pi, no `dependencies`, `engines.node >= 22` while Pi needs 22.19.0 | Pi as a real dependency; engines matched; layout `core/` and `product/` |
| Personal import | `bin/personal.mjs`, the import step in `bin/setup.mjs`, the README "Personal rules" | Copies the owner's rules by default (C3) | Remove the default; keep the strip-managed-blocks code for `qbit import pi` |
| Setup report | `bin/setup.mjs` | Says "qbit-ai never installs" tools | Becomes the doctor; installs are the installer's job |
| Owner-specific bridge | `trials/run.sh`, `trials/setup.mjs`, `docs/reference/claude-bridge.md` use | The bridge is the owner's own route | Trial kit takes any provider; bridge is documented as one option |
| Owner tool in the guard | `extensions/guards/a12.ts` (message and `vault` setting) | Names `qbit-vault` to every user | Generic message; the vault name becomes a setting when present |
| Core mentions tools that may be absent | `rules/core.md` table rows (codegraph, delegation rows, `bcdd skill`) | Costs tokens and misleads when the tool is missing | Generated core (4.4) |
| README | `README.md` | Installation section is the owner's developer flow | Rewritten around the one command |
| Status paragraph | `rules/status.md`, its code in `extensions/qbit-core-lib.ts` | Empty, temporary | Delete the mechanism |

### 8.3 New

| Item | Phase |
|---|---|
| Context meter: bytes and tokens per layer from a real assembled session | 0 |
| Rule registry and the dedup lint | 0 |
| CI on three OS | 0 |
| Scripted fake provider | 0 |
| Release archive builder, `install.sh`, `install.ps1` | 2 |
| Doctor, backup, update with rollback, uninstall | 2 |
| Model login step | 3 |
| Tool bundling: Engram, Context7, CodeGraph | 3 |
| Generated core, method module, user-layer commands, packs | 4 |
| Per-host generator and ledger for Claude Code, Codex, OpenCode; `qbit guard` | 5 |
| `CHANGELOG.md`, release workflow, eval gate | 2 and 4 |
| N1 to N4 (claims against events, scope receipt, retirement) | 4 |

### 8.4 What the task file lists that this document defers

`product-parity.md` P2 to P6 (TUI identity, `/qbit:*` palette, permission modes, model profiles, own review lenses, canvas, other hosts, extras) are **not** cancelled. They are ordered after Phase 4, because a polished TUI on top of an unpackaged, untested core is the situation the owner objected to. gentle-shell carries a TUI, themes, voice, music and a desktop feed in the same package as its 14,023-line harness extension (`docs/reference/assembly.md` section 2.1). That is the largest surface, the part most likely to add noise to context and the most expensive to test on three systems.

## 9. Build order

Each phase has an exit that can be measured. Phases 0 to 5 run in order: one does not start until the previous one exits. Phase 6 runs in parallel with them once Phase 1 exits (C1). Every phase follows the working method: build spec under `docs/build/<piece>/`, tests first, verify by risk, native review when due.

| Phase | Content | Exit criterion |
|---|---|---|
| **0. Measure and guard the foundation** | Context meter; per-layer table; rule registry; dedup lint; byte ceilings as tests; CI on Windows, macOS, Linux running `npm test`; spike: scripted provider through Pi's model config | CI green on the three OS for the current 513 tests; `docs/product/context-budget.md` holds the measured per-layer table (bytes and tokens) from a real session; ceilings are enforced by a failing test; spike result recorded (works or not, with the fallback) |
| **1. Self-contained runtime** | Pi as a pinned dependency; one resolver used by the launcher and by workers; no `spawn("pi")` and no shell; remove the default personal import; `package.json` fixed | A test greps the source and fails on `"pi"` as a command; on each CI runner with `pi` absent from `PATH`, `qbit` with the scripted provider completes a session and a worker run; no file of the owner's is read (test with an empty `HOME`) |
| **2. One-command install, update, doctor, backup, uninstall** | Release archive builder, install scripts, private Node, ledger, atomic switch, rollback, doctor; `CHANGELOG.md` and the release workflow | On clean CI runners of the three OS: install, doctor green, update from the previous tag, rollback, uninstall leaves no file outside the agent folder; no admin step; install time recorded (target: under 3 minutes on a runner, proposed); manual run on one clean VM per OS by the owner or a worker, results in the release note |
| **3. Login and bundled tools** | `qbit login`; Engram, Context7, CodeGraph acquisition and checks; first-run screen | On the clean runners, doctor shows each tool with its pinned version; the memory round trip (save then search) passes; a first run with no model prints the login screen and exits 0 without a provider error; owner logs in with one real provider on a clean VM (manual, noted) |
| **4. Core and rules polished** | Rule records and generated core; method module; user layer commands and packs; gating by tool presence; claims-against-events and scope receipt; retire dead rules | Every rendered combination within its ceiling; first-call tokens on a clean install at or under 20,000 (about today's 19,800) with the per-layer table; dedup lint green; behavior evals of 7.2 pass their gates, results published; the default install loads zero personal rules (test) |
| **5. Other hosts** | Spike for `qbit guard` per host; generators for Claude Code, Codex, OpenCode; block ledger | For each host, in a temp config folder on CI: install writes only the marked block and skills, golden files match, uninstall restores the original byte for byte; one scripted tool-call test per host proves a guard blocks; one real-model eval per host recorded; the doctor tier table is printed |
| **6. Product surface (parallel, C1)** | P2 to P4 of the task file, started when Phase 1 exits and built alongside Phases 2 to 5 (open point 1) | Per piece, its own exit in its build spec; the TUI measured against the byte and token ceilings |
| **7. Extras** | P6 | Per piece |

A proposed rule for every phase: the release does not bump a version while a ceiling or a gate is failing, and no phase is called done by inference. The owner approves the exit.

## 10. Open points for the owner

Each has a recommendation. They are in the order they block the work.

1. **When does the product surface start, given C1 ("Las dos cosas juntas")?** The task file has P2 to P6 pending (TUI, commands, permission modes, canvas, extras). C1 already decides they are built together with the core, not after it; the only question is the starting point.
   - A. Start them as soon as Phase 1 exits (the self-contained runtime), in parallel with Phases 2 to 5. *Recommended.* The TUI and commands then sit on the runtime that ships, so they are not rebuilt after the packaging change, and they still move together with the core.
   - B. Start them now, in parallel with Phase 0. Each piece built before Phase 1 is re-tested after it.

2. **Where do the install commands live?**
   - A. GitHub Releases (`releases/latest/download/install.sh`). *Recommended for now.* Free, nothing to run, already your repository.
   - B. A short address on `qbitdev.dev` that redirects to A (via Cloudflare, free). Nicer to type; one more thing to keep alive. Possible later without changing the scripts.

3. **How is Node provided?**
   - A. qbit brings its own private Node and runs Pi with it (what gentle-shell does). *Recommended.* Works with nothing on the machine and never touches the user's Node. Cost: a download of tens of megabytes per version.
   - B. Require the user's Node 22.19 or newer. Simpler, but "nothing on the PC" is not satisfied.
   - C. A single compiled executable. Smallest for the user, but Pi's extension loader and the way it loads TypeScript were not checked against that route; unverified and risky.

4. **Is the contract and task-file method part of the core, or an optional module?** (Section 6.3.)
   - A. Optional built-in module, on when the project has the files or the user turns it on. *Recommended.* Smaller core for everyone else; the method stays your differentiator. It means publishing the `bcdd` skill with qbit and re-running the trials.
   - B. Keep it in the core, as today. Fewer changes now; every user pays tokens for it and sees contract wording.
   - C. Remove it from qbit and keep it in your own pack. Cleanest boundary, but it throws away the part that makes qbit different.

5. **Your Working Agreement and Tec5 rules.**
   - A. A separate pack in your own repository, installed by you with one command. qbit never ships or copies it. *Recommended.* It answers your words exactly and keeps your rules usable.
   - B. Nothing at all, you paste them by hand.

6. **`qbit-vault`.**
   - A. The credential guard has a generic message; `qbit-vault` is an optional integration you switch on with a setting. *Recommended.*
   - B. Remove all mention. Cleaner, but you lose the nicer message on your own machine.

7. **Which other agent first, and what do we promise?**
   - A. Claude Code first (hooks exist; the strongest guard story), then Codex, then OpenCode, each labeled with exactly which rules are code on that host. *Recommended.*
   - B. All three together. More time before any is usable.
   - C. Only the rules text, no guards, on all three. Cheapest; rules weaker, and Claude Code and Codex treat that file as a user message.

8. **Memory.**
   - A. Bundle Engram, pinned, behind the existing two-method interface (D33 keeps qbit-jay as a later replacement). *Recommended,* subject to a license and redistribution check before Phase 3.
   - B. Memory stays optional and the user installs Engram. Contradicts the clean-machine goal.
   - C. Start qbit-jay now. Largest piece of new work; not needed for a solid first release.

9. **Update commands.** D45 has `qbit update` (Pi) and `qbit upgrade` (qbit).
   - A. One command, `qbit update`, with `--check` and `--rollback`; Pi moves only with qbit releases. *Recommended.* One word for a plain user.
   - B. Keep both as D45 says. More control; easy to confuse.
   - Also: updates are only announced, never installed on their own. Say if you want automatic installs; it adds risk.

10. **Telemetry.** A. None from qbit, and Pi's install telemetry switched off by default. *Recommended.* B. Leave Pi's default (on). The choice belongs to you; the default for strangers should be silence.

11. **Who runs the real-model evals, and how often?**
    - A. A maintainer, by hand, with their own subscription, before each release, five runs per cell. *Recommended;* it keeps CI free and the key out of GitHub.
    - B. Automatic in CI with a key. Costs money or quota on every push; against C7. Not recommended.

12. **Which model providers do we test and promise?**
    - A. Test three paths at release: one API-key provider, one local model, and the Claude bridge as your own; everything else "works if Pi works", stated plainly. *Recommended.*
    - B. Promise every provider Pi lists. Cannot be tested.

13. **Trust and signing.**
    - A. SHA-256 file plus build provenance if GitHub provides it free for this repository (to be checked), no paid certificates; the README explains the first-run OS warning. *Recommended.*
    - B. Pay for code signing. Against C7; not proposed.

14. **Keep the repository public, MIT, with notices?** A. Yes: it is what makes CI free (section 7.1) and what MIT reuse of gentle-ai and gentle-shell expects. *Recommended.* B. Private: minutes become limited and CI on three OS may not fit; re-check first.

15. **Pi version policy.** A. Pin the exact tested version per release; a weekly CI job tries the newest Pi and opens an issue. *Recommended.* B. Follow Pi's latest automatically. Pi ships changes about every one to two days (`docs/reference/pi.md`); this breaks users.

## 11. What was and was not read for this document

Read in full or in the parts cited: `docs/STATE.md`; `odd/tasks/product-parity.md`; `README.md`; `package.json`; `docs/reference/assembly.md`; `trials/results.md` (runs 1 to 39, findings 1 to 19); `rules/core.md`; `bin/*.mjs` (launch, qbit, setup, personal); `docs/design/decisions.md` D1 to D5 and D45 in full, other entries by heading only. No D46 or D47 exists. gentle-ai: `README.md`, `docs/agents.md`, `docs/components.md`, `internal/agents/{claude,codex,opencode}/adapter.go`, the `scripts/` and workflow lists. gentle-shell: `docs/bundled-install.md`, `docs/prompt-budget.md`, README install sections. Live checks on 2026-11-28: GitHub docs on free runners, npm registry for Pi 1.7.0 and its `engines`.

Not read, or only skimmed: `docs/design/rules-design.md` and `rules-design-checks.md` (headings and the first status sections); `docs/reference/{codex,opencode,claude-bridge,engram,gentle-ai,gentle-shell,methodologies,pi}.md` (searched, not read through); `docs/build/*`; gentle-ai and gentle-shell Go and TypeScript sources beyond the files named; Engram, CodeGraph and Context7 licenses and distribution. Nothing was run on macOS or Linux. Claims about other hosts' hooks come from the reference documents, not from running them.
