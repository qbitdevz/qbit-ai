# qbit-ai and qbit-shell as products: design document

**Status: approved by the owner on 2026-11-28 with the answers of D49.**

Written 2026-11-28 for the owner's review, before any more building. Task: `odd/tasks/product-parity.md`, P1, specs S2 and S7.
Revised 2026-11-28 for D48 (two products in two repositories: qbit-ai and qbit-shell; `docs/design/decisions.md`). Sections 3, 5, 7, 8, 9 and 10 changed; the rest is as first written.
Status: **proposal.** Nothing in it is decided until the owner says so, except what is marked as an owner choice in section 2. Exempt from the contract: internal technical work on the owner's own product (Working Agreement rule 2).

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
| C9 | **Two products in two repositories.** qbit-ai (engineering: rules, skills, guards, memory interface, delegation, review, evals, its own installer for each agent) and qbit-shell (the product on Pi, `github.com/qbitdevz/qbit-shell`, public). qbit-shell pins a qbit-ai version; qbit-ai never depends on qbit-shell. qbit-vault (secrets) and qbit-jay (memory) are optional integrations offered by qbit-shell's installer; Engram stands behind the memory interface until qbit-jay is ready ("Engram por ahora, después qbit-jay") | D48 |

Consequence of C1 and C3: parts of earlier decisions are now **superseded** and this document replaces them if the owner accepts it:

| Earlier decision | What it said | Now |
|---|---|---|
| D4 | qbit uses the globally installed Pi, no pinned copy | Superseded. A clean machine has no Pi. Pi becomes a pinned dependency of qbit (section 5) |
| D23, D25 (import part) | The personal layer is imported once by the installer | Superseded. Nothing is imported by default (section 6) |
| D25 ("no bundled tools") | Tools are never installed by qbit | Already superseded by D45; made concrete in section 5 |
| D7 | No Claude bridge included | Kept. The bridge stays a user's own opt-in choice (section 5.6) |

Sections 5 to 9 below describe qbit-shell's install, tests and phases unless they say qbit-ai. This document's first draft proposed one repository with two packages (its old D-A); D48 replaces that with two repositories (section 3).

## 3. Two products, two repositories, and their boundary

gentle-ai and gentle-shell are separate on purpose: gentle-ai configures agents the user already has and "never installs an AI agent for you" (`docs/reference/gentle-ai.md`; its README); gentle-shell owns the Pi runtime, its interface and its own bundled install. D48 (decided by the owner) takes the same split and makes it two repositories, two products and two release lines.

| | **qbit-ai** (this repository) | **qbit-shell** (`github.com/qbitdevz/qbit-shell`, public) |
|---|---|---|
| What it is | The engineering: how the agent has to work. Rules, system prompt pieces, skills, guards, memory interface, delegation, review, behavior evals | The product on Pi: the program a person installs and runs |
| Runs on | Pi, Claude Code, Codex, OpenCode | Pi only |
| Analogue | gentle-ai (without its 18-agent breadth at first) | gentle-shell |
| Contains | `rules/`, `skills/`, `extensions/guards/`, `extensions/memory/`, `extensions/delegation/`, `extensions/review/`, `trials/`, and its own installer for agents (3.6) | Launcher, its own Node and pinned Pi, one-command install scripts, TUI with the qbitdev identity, `/qbit:*` commands, doctor, backup, update, uninstall, login, extras |
| Contains no | Launcher, runtime, TUI, anything that needs a particular binary, any mention of qbit-shell, qbit-vault or qbit-jay | Rule text of its own: it installs and loads a pinned qbit-ai |
| Installer | Puts the core into an agent the user already has; never installs the agent | Installs everything, from a clean machine, including a pinned qbit-ai |
| Versioned | Its own SemVer and `CHANGELOG.md` | Its own SemVer and `CHANGELOG.md`; pins an exact qbit-ai, an exact Pi and an exact Node |
| Test surface | Rule budgets, dedup lint, guard tests, per-host golden files, behavior evals | Install, update, uninstall, doctor, launcher, TUI, on three operating systems |

**Dependency direction: qbit-shell depends on qbit-ai; qbit-ai never depends on qbit-shell.** A test in qbit-ai fails the build if any file of it imports or names a qbit-shell file or an integration (qbit-vault, qbit-jay). The cost of two repositories is real and worth stating: a fix in qbit-ai reaches qbit-shell users only after qbit-shell raises its pin and releases (3.4), and the owner has two pipelines to keep green. The gain is the one gentle-ai's own docs point to: rules and runtime were mixed there (`docs/reference/assembly.md` section 2.1: "one package and one extension set for unrelated features"), and the split makes that mixing impossible to do by accident.

### 3.1 What the core is made of (qbit-ai)

Everything in this table stays in qbit-ai.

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
- **D-C. One guard implementation, called by every host.** A command `qbit-ai guard <host-event>` (qbit-ai's own command line, 3.6) reads the host's tool-call JSON on stdin and returns allow or block with the reason. Pi calls the same functions in-process. That is the only way to avoid writing the same guard four times. Feasibility per host (payload shape, latency of starting a process per call; gentle-ai's hooks start a Go binary every turn and its latency was never measured) is **unverified** and is the first spike of Phase 5.
- **D-D. Honest tiers.** Pi has every guard in code. Other hosts get the always-loaded rules and the guards their hook system can express. `qbit-ai doctor --host <name>` prints which rules are code and which are only text on that host. Nothing claims parity that does not exist.
- **D-E. The core is host-neutral; hosts get a small appendix.** Today `rules/core.md` names tools that exist only on Pi (`qbit_declare`, `subagent_run`, `qbit_ask`) and a tool that exists only if installed (`codegraph`, row 1 of its table). The generator renders the core per host: rows and sentences about a tool are dropped when the host or the install lacks it (see 4.4).

Hosts that gentle-ai supports and qbit-ai does not take: Cursor, Windsurf, Gemini CLI, Kiro, Antigravity, Kimi, Qwen, VS Code Copilot, Copilot CLI, OpenClaw, Hermes, Trae, Kilo Code, Conductor. They can be added later by the same generator; none is in scope now.

### 3.3 What qbit-shell is made of, and where each file goes

Today everything is in this repository. D48 moves the product half out. Moves happen only after the owner approves this document (D48).

| Piece | Today | Goes to |
|---|---|---|
| Launcher | `bin/qbit.mjs` (and `bin/launch.mjs`, which it uses; not named by D48, follows from the launcher) | qbit-shell |
| Setup report, to become the doctor | `bin/setup.mjs` | qbit-shell |
| Personal import | `bin/personal.mjs` | qbit-shell; the default copy is removed, the strip code stays for `qbit import pi` (6.2) |
| One-command install scripts (U7, D46) | Held branch `feat/p1-install` | qbit-shell |
| Doctor, backup, update, upgrade (U1 to U4, D47) | Held branch `feat/p1-commands` | qbit-shell |
| Rules, skills, guards, memory, delegation, review, trials | `rules/`, `skills/`, `extensions/guards/`, `extensions/memory/`, `extensions/delegation/`, `extensions/review/`, `trials/` | **Stay in qbit-ai** |
| TUI, `/qbit:*` commands, permission modes, model profiles, canvas, extras (P2 to P4, P6) | Not built | qbit-shell |

D46 and D47 live on those held branches, not on main; they move with the branches. Not checked: which other root files (for example the Pi extension entry that loads the core, and `extensions/qbit-core-lib.ts`) are core and which are product. That split is the first task of the move.

One boundary needs a decision in code, not only in words: workers (`extensions/delegation/runner.ts:309`) start `pi`, and that file stays in qbit-ai. Proposed: the runner reads the Pi command from one setting that the host provides. qbit-shell sets it to its pinned Pi; a plain Pi user gets `pi` from `PATH`. qbit-ai then never knows where Pi came from. Not built or tested.

### 3.4 Release flow

1. A change to rules, guards, skills or the installer is made, tested and evaluated in qbit-ai. The owner approves; qbit-ai is tagged and released with its changelog (7.3).
2. qbit-shell raises its pin to that qbit-ai version in its own change; its CI runs the whole install, update and uninstall suite against it; the owner approves; qbit-shell is released.
3. A change that needs both ships **qbit-ai first**, then qbit-shell raises its pin. Never the reverse.
4. A change only to the shell (TUI, installer, doctor) releases without touching qbit-ai.
5. A qbit-shell release records the exact qbit-ai, Pi, Node and tool versions it contains. A qbit-ai release is never forced onto a shell user: they get it when they update qbit-shell.

### 3.5 Optional integrations (offered by qbit-shell's installer)

The owner's words, recorded in D48: qbit-shell would bring qbit-ai integrated, "con la opcion de instalar qbit-vault para secretos y el sistema de memoria que estoy armando que es qbit-jay". Both are optional and neither is part of qbit-ai.

| Integration | What it is | How it works |
|---|---|---|
| **qbit-vault** | Secrets and credentials | The installer asks; the user may say no. The core's credential guard has a generic message and names no tool; when the integration is present it sets the vault name through a setting (today `extensions/guards/a12.ts` names qbit-vault, which is rebuilt in 8.1) |
| **qbit-jay** | The owner's memory system, being built | Not ready; this document knows nothing of its state beyond D48. Until it is, memory is **Engram behind the existing save and search interface** (D33, D24, D41). When qbit-jay is ready, the implementation behind the interface is swapped and the installer then offers qbit-jay. The core names neither |
| Engram | Memory for now | Bundled by qbit-shell's installer, pinned. Its license and redistribution terms are **not verified** and must be before Phase 3 (5.5) |

### 3.6 qbit-ai's own installer, for agents you already have

Like gentle-ai: it configures an agent the user already has and never installs the agent. It is qbit-ai's second way of reaching a user, next to qbit-shell (5.10).

| Target | What the installer does | Guard strength |
|---|---|---|
| **Pi, as a plain package** | Installs qbit-ai as an ordinary Pi package: extensions, skills and rules through the package manifest (`pi.skills` and the extension entry). No launcher, no private Node, no pinned Pi: it uses the user's Pi | Strong: all guards in code, in process |
| **Claude Code** | Marked block in `~/.claude/CLAUDE.md`, skills in `~/.claude/skills/`, guard hooks in `~/.claude/settings.json` | Rules weak, hooks for what the host can express |
| **Codex** | Marked block in `~/.codex/AGENTS.md`, skills, a `PreToolUse` hook | Same |
| **OpenCode** | Block in `~/.config/opencode/AGENTS.md`, skills, a plugin | Strong for rules, plugin for guards |

Destinations and the rules D-B to D-E of section 3.2 apply as written: a marked block never a replaced file, a hash ledger, one `qbit-ai guard`, honest tiers per host. Proposed commands, none built: `qbit-ai install --host <name>`, `qbit-ai doctor --host <name>`, `qbit-ai uninstall --host <name>`, `qbit-ai guard`. The exact command to install it as a Pi package was not checked against Pi's documentation. Also **not decided**: how a user gets the qbit-ai installer itself (it is a program, and a user with only Claude Code may have no Node); candidates are `npx` or a small release download. Phase 5 starts by choosing one.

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

This section is **qbit-shell's install**: the path for a person with nothing on the machine. In it, `qbit` is qbit-shell's launcher (the command name is unchanged unless the owner says otherwise). qbit-ai's own install into an agent the user already has is the second path (5.10).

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

The files in this table are qbit-shell's (3.3); `feat/p1-install` and `feat/p1-commands` already hold install scripts and commands, not yet reviewed against this document. A person with nothing installed cannot run any of this.

### 5.2 One command

| OS | Command (proposed address, see open point 2) |
|---|---|
| macOS, Linux | `curl -fsSL https://github.com/qbitdevz/qbit-shell/releases/latest/download/install.sh \| sh` |
| Windows (PowerShell, no admin) | `irm https://github.com/qbitdevz/qbit-shell/releases/latest/download/install.ps1 \| iex` |

gentle-ai ships exactly this shape (`scripts/install.sh`, `scripts/install.ps1`) and adds one marked line to the shell startup file, or to the user `Path` on Windows. gentle-shell has a heavier browser installer; for a first release qbit takes the plain scripts, because a script is easy to read before running and easy to test on a clean runner.

### 5.3 What the installer does, in order

1. Detect OS and CPU. Refuse unsupported ones with the reason.
2. Choose the install folder (5.4). **No admin rights, no system folders, no registry beyond the user `Path`.**
3. Download the release archive for this OS and its `SHA256SUMS`; verify; stop on any mismatch.
4. Obtain **its own Node**, pinned, from nodejs.org, verified against the published checksum list. The user's Node, npm and Pi are never run, read or changed (gentle-shell's `docs/bundled-install.md` rule).
5. The archive already contains Pi as a pinned dependency (an exact version in `package.json` and a lockfile), the pinned qbit-ai core, and the launcher. Nothing is downloaded from npm at install time except the bundled tools below.
6. Bundled tools (5.5), each downloaded, verified and placed under `tools/`. Then the optional integrations (3.5) are offered, qbit-vault and memory; each can be declined.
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
| Engram | Memory (D24, D41), behind the save and search interface until qbit-jay is ready (D48) | GitHub release archive, checksum | Save and search round trip |
| qbit-vault (optional) | Secrets; offered by the installer, may be declined (D48) | Its own release, if the user accepts; not verified here | Doctor lists it when present |
| qbit-jay (optional, later) | The owner's memory system; replaces Engram behind the same interface when ready (D48) | Offered once it exists | Same round trip |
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

**First run** (`qbit`): create the agent folder if missing; run the cheap doctor checks; if there is no model, show the login screen (5.6); otherwise start Pi. Later runs are silent. Telemetry: qbit sets Pi's install telemetry off and sends nothing of its own (open point 8). Pi documents `enableInstallTelemetry` as on by default (`docs/reference/pi.md`).

**Update** (`qbit update`):

1. Ask the release channel for the newest stable version. Network only on this command, and one non-blocking "a new version exists" line at most once a day; never an automatic install.
2. Download to a new `versions/<id>/`, verify, run its doctor.
3. Snapshot the config, switch `current` with one rename, keep the previous version and one more (gentle-shell `pruneVersions(layout, 2)`).
4. On any failure, `current` has not moved; nothing to undo.
5. `qbit update --rollback` switches back.

Pi, Node and the tools move only with a qbit release, because each qbit release pins exact versions it was tested with. This replaces D45's split of `update` (Pi) and `upgrade` (qbit): two near-identical words are a trap for a plain user (open point 7).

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

Trust: downloads are verified by SHA-256 from a file in the same release, and releases carry build provenance where the free tier allows it (not verified; open point 11). The installers are not code-signed, since certificates cost money (C7). macOS and Windows will warn on first run of a downloaded file; the README says so, as gentle-shell's does.

### 5.10 The second path: qbit-ai into an agent you already have

| | qbit-shell install (this section) | qbit-ai installer (3.6) |
|---|---|---|
| For | Someone with nothing installed, or who wants the whole product | Someone who already uses Pi, Claude Code, Codex or OpenCode and wants the rules and guards |
| Brings | Node, Pi, qbit-ai, tools, launcher, TUI | Only the core, into the agent's own files |
| Touches | Its own folder under `~/.qbit-ai` and the user `Path` | The agent's config, only inside marked blocks, with backups |
| Removes | `qbit uninstall` | `qbit-ai uninstall --host <name>`, byte for byte |

A user may have both. Whether the two coexist without one reading or changing the other is **not tested**; Phase 5 includes that case.

## 6. What is not product

### 6.1 Rule

qbit-ai ships **no personal or company rules.** The owner's Working Agreement, Tec5's standards, `qbitdev` deployment targets, the owner's skills (`bcdd`, `qbit-vault`, `langchain`) are not in the repository, not in the release, and not copied by any command.

### 6.2 The user layer

The pack format and the loader are qbit-ai's; the commands below (`qbit rules`, `qbit pack`, `qbit import pi`) are qbit-shell's, working over that format.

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

### 7.1 Automated tests in CI (both repositories)

There is **no CI today**: this repository has no `.github/` workflow, and qbit-shell has none yet. `npm test` gives 513 tests (512 pass, 1 skipped, 0 fail, 5.5 s), run only on the owner's Windows machine.

Free tier, checked live on 2026-11-28 at docs.github.com ("Choose the runner for a job", and "About billing for GitHub Actions"): "Use of the standard GitHub-hosted runners is free and unlimited on public repositories", and standard runners in public repositories do not draw from the included compute. The repository `github.com/qbitdevz/qbit-ai` is public (`docs/STATE.md`) and `github.com/qbitdevz/qbit-shell` was created public (D48). **Condition: both stay public and use standard runners only.** If it goes private the minutes are limited and the plan must be re-checked before the next run. Larger runners and self-hosted costs are not used.

| Layer of tests | Repository | Where it runs | Cost to the owner |
|---|---|---|---|
| Unit and guard tests (`npm test`, 513 today) | qbit-ai | Windows, macOS and Linux runners, every push and pull request | none |
| Budget and dedup lint (4.2, 4.3), including every rendered core combination (4.4) | qbit-ai | Same | none |
| Dependency test: nothing in qbit-ai imports or names qbit-shell or an integration | qbit-ai | Same | none |
| Per-host install tests: temp config folders for the Pi package, Claude Code, Codex, OpenCode; golden files; uninstall restores bytes; a scripted tool call proves a guard blocks | qbit-ai | Same | none |
| Package test: build the qbit-shell release archive, unpack it in an empty folder, run `qbit doctor` | qbit-shell | Same | none |
| **End-to-end install**: run the real `install.sh` or `install.ps1` on a clean runner against the just-built release, with `PATH` stripped of any `node`, `npm`, `pi`; assert the launcher uses **our** Node and **our** Pi, the pinned qbit-ai is loaded, `qbit doctor` is green, a scripted session works | qbit-shell | Same | none |
| End-to-end update: install the previous release, `qbit update`, assert versions and rollback | qbit-shell | Same | none |
| End-to-end uninstall: assert nothing remains outside the agent folder | qbit-shell | Same | none |
| Pin bump: when the qbit-ai pin is raised, the whole qbit-shell suite runs against the new version | qbit-shell | Same | none |
| Scripted model: a local fake provider that returns canned replies and tool calls, so guards, declaration, memory and delegation run end to end with no model and no key. Both repositories need it; where the one copy lives is decided in Phase 0 | both | Same | none |
| Weekly newest-Pi check: qbit-shell installs the latest Pi on a branch and runs the above; qbit-ai runs its plain-package test on the latest Pi; each opens an issue on failure | both | Scheduled | none |

The scripted provider assumes Pi can talk to a local OpenAI-compatible endpoint through its model configuration. That is in Pi's documentation (`models.json`) but **not tried here**; Phase 0 starts with that spike. If it fails, the CI session tests are limited to guard unit tests plus a no-model launch.

Clean runner caveat: GitHub runners ship with Node, git and other tools preinstalled, so "clean" is simulated by stripping `PATH` and using an empty `HOME`. A true clean-VM run (Windows Sandbox, a fresh macOS account, a container for Linux) is a manual release check, done by the owner or a worker before a release.

### 7.2 Behavior evals with real models (qbit-ai)

The behavior evals belong to qbit-ai, because they test rules and guards. qbit-shell's release gate adds one short scripted-model smoke session and the install tests above; it does not repeat the evals. Real models cost the owner quota, so these are **not** in free CI and never use a key stored in CI. They are the release gate, run by hand.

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

- Each repository has its own SemVer, tags, release notes and `CHANGELOG.md`. Order: qbit-ai first, then qbit-shell raises its pin (3.4).
- A qbit-shell tag builds archives for three OS, `SHA256SUMS`, `install.sh`, `install.ps1`, and a release note; GitHub Releases is the only channel (the main channel was dropped in `product-parity.md` U4). A qbit-ai tag builds the package and the installer for agents (3.6) and its release note.
- `CHANGELOG.md` in each repository: for each release, what changed for the user, in plain words. In qbit-ai that includes any rule added, moved or removed (rules are behavior).
- A qbit-shell release records: its version, the qbit-ai version, Pi, Node, each tool version. A qbit-ai release records: its version, the byte table of 4.2, and the eval table of 7.2.
- The owner approves each release in either repository (C8). A release is never published by inference.
- Limits of GitHub Releases storage and bandwidth were **not checked**; they must be before the first public release (C7).

### 7.4 Definition of "solid"

A qbit-ai release passes when: CI green on three OS, the ceilings of 4.2 respected, the eval gates passed, and the per-host install tests green. A qbit-shell release passes when: CI green on three OS, the e2e install, update and uninstall tests green with the pinned qbit-ai, and `qbit doctor` on a clean VM shows no warning. That is the measurable meaning of the owner's "producto solido".

## 8. Honest gap list, per repository

Legend: **Keep** = exists and stays. **Rebuild** = exists and is wrong for the goal. **New** = absent. **Move** = exists here and goes to qbit-shell (3.3).

### 8.1 qbit-ai

**Keep**

| Item | File | Note |
|---|---|---|
| Core text and its 6,000 B test | `rules/core.md`, `test/core.test.ts` | Content changes in 4.4 and 6.3; the discipline stays |
| On-demand rules | `rules/task.md`, `test.md`, `review.md` | |
| Guards of waves 1 to 3 | `extensions/guards/*` | 294 tests at wave 1; logic reviewed independently; ports of gentle-pi's guards under MIT with notice (D36) |
| Delegation runner and roles | `extensions/delegation/*` | Needs the Pi-command fix below; full delegation cost and wall time **not measured** |
| Memory over Engram behind two methods | `extensions/memory/*` | The interface stays; qbit-jay is a later swap (D33, D48) |
| The D32 review | `extensions/review/*` | |
| Interface-design skill | `skills/interface-design/` | Generic; no owner text found in it |
| Trial kit | `trials/*` | Provider-specific default to remove |
| Tests | `test/*.test.ts` (513 tests) | Only run on Windows so far; the ones that cover the launcher move with it |

**Rebuild**

| Item | File | Problem | Fix |
|---|---|---|---|
| Workers call a global Pi | `extensions/delegation/runner.ts:309` (`command: "pi"`) | Fails on a clean machine; ties the core to one Pi location | The Pi command comes from one host-provided setting (3.3) |
| Owner tool in the guard | `extensions/guards/a12.ts` (message and `vault` setting) | Names `qbit-vault` to every user; D48 says the core names no tool | Generic message; the vault name becomes a setting when the integration is present |
| Core mentions tools that may be absent | `rules/core.md` table rows (codegraph, delegation rows, `bcdd skill`) | Costs tokens and misleads when the tool is missing | Generated core (4.4) |
| Owner-specific bridge | `trials/run.sh`, `trials/setup.mjs`, `docs/reference/claude-bridge.md` use | The bridge is the owner's own route | Trial kit takes any provider; bridge is documented as one option |
| Status paragraph | `rules/status.md`, its code in `extensions/qbit-core-lib.ts` | Empty, temporary | Delete the mechanism |
| Package metadata | `package.json` | `private: true`, optional peer on Pi | Becomes the qbit-ai package; Pi is the user's, or qbit-shell's pin |
| README | `README.md` | Installation section is the owner's developer flow | Rewritten for qbit-ai alone: what it is, the agent installer, a pointer to qbit-shell |

**New**

| Item | Phase |
|---|---|
| Context meter: bytes and tokens per layer from a real assembled session | 0 |
| Rule registry and the dedup lint | 0 |
| CI on three OS; dependency test (qbit-ai never names qbit-shell) | 0 |
| Scripted fake provider (shared with qbit-shell) | 0 |
| Generated core, method module, user-layer format and packs | 4 |
| N1 to N4 (claims against events, scope receipt, retirement) | 4 |
| `CHANGELOG.md`, release workflow, eval gate | 4 |
| The agent installer: Pi plain package, Claude Code, Codex, OpenCode; ledger; `qbit-ai guard`; how users get the installer | 5 |

### 8.2 qbit-shell

**Move** (from this repository, after approval)

| Item | From | Note |
|---|---|---|
| Launcher | `bin/qbit.mjs`, `bin/launch.mjs` | Calls a global `pi` today (`command: "pi"`); rebuilt in Phase 1 |
| Setup report | `bin/setup.mjs` | Says "qbit-ai never installs" tools and carries `TESTED_PI = ["1.6.0"]`; becomes the doctor and an exact pin tested in CI |
| Personal import | `bin/personal.mjs`, the import step of `bin/setup.mjs`, README "Personal rules" | The default copy is removed (C3); strip code kept for `qbit import pi` |
| Install scripts (U7, D46) | Branch `feat/p1-install` | Not yet reviewed against this document |
| Doctor, backup, update, upgrade (U1 to U4, D47) | Branch `feat/p1-commands` | `update` and `upgrade` may merge into one (open point 7) |

**New**

| Item | Phase |
|---|---|
| Repository set-up, CI on three OS, release workflow, `CHANGELOG.md` | 0 |
| Pi as a pinned dependency; one resolver; no `spawn("pi")` and no shell; `package.json` and layout | 1 |
| Release archive builder, private Node, ledger, atomic switch, rollback | 2 |
| Model login step | 3 |
| Tool bundling: Engram, Context7, CodeGraph; optional qbit-vault and qbit-jay offer | 3 |
| TUI with the qbitdev identity, `/qbit:*` commands, permission modes, model profiles, canvas | 6 |
| Extras | 7 |

### 8.3 What the task file lists that this document defers

`product-parity.md` P2 to P6 (TUI identity, `/qbit:*` palette, permission modes, model profiles, own review lenses, canvas, other hosts, extras) are **not** cancelled. The product surface (P2 to P4) is qbit-shell's and, per C1, is built in parallel from the end of Phase 1 (section 9, Phase 6), on the runtime that ships. The rules for other agents (P5) are qbit-ai's Phase 5. Extras (P6) come last. gentle-shell carries a TUI, themes, voice, music and a desktop feed in the same package as its 14,023-line harness extension (`docs/reference/assembly.md` section 2.1). That is the largest surface, the part most likely to add noise to context and the most expensive to test on three systems, which is one more reason it lives in its own repository.

## 9. Build order, per repository

Each phase has an exit that can be measured and belongs to one repository. Phase numbers are shared so the rest of this document can refer to them. Inside a repository phases run in order; one does not start until the previous one exits. Across repositories the only link is the pin: qbit-shell Phase 1 pins a qbit-ai release, and the tag from Phase 0a is enough. Phase 6 runs in parallel once Phase 1 exits (C1). Every phase follows the working method: build spec under `docs/build/<piece>/`, tests first, verify by risk, native review when due.

| Phase | Repo | Content | Exit criterion |
|---|---|---|---|
| **0a. Measure and guard the foundation** | qbit-ai | Context meter; per-layer table; rule registry; dedup lint; byte ceilings as tests; dependency test; CI on Windows, macOS, Linux running `npm test`; spike: scripted provider through Pi's model config; first tagged release | CI green on the three OS for the current 513 tests (minus those that move); `docs/product/context-budget.md` holds the measured per-layer table (bytes and tokens) from a real session; ceilings enforced by a failing test; spike result recorded (works or not, with the fallback); a tag a shell can pin |
| **0b. Set up the product repository** | qbit-shell | Move the launcher, setup, personal import and the two held branches (after the owner approves this document); CI on three OS; release workflow skeleton | CI green on the three OS for the moved tests; no core rule text in the repository (test) |
| **1. Self-contained runtime** | qbit-shell | Pi as a pinned dependency; one resolver used by the launcher and handed to the workers' setting (3.3); no `spawn("pi")` and no shell; remove the default personal import; `package.json` fixed; pin of qbit-ai | A test greps the source and fails on `"pi"` as a command; on each CI runner with `pi` absent from `PATH`, `qbit` with the scripted provider completes a session and a worker run; no file of the owner's is read (test with an empty `HOME`) |
| **2. One-command install, update, doctor, backup, uninstall** | qbit-shell | Release archive builder, install scripts (D46), private Node, ledger, atomic switch, rollback, doctor and commands (D47) | On clean CI runners of the three OS: install, doctor green, update from the previous tag, rollback, uninstall leaves no file outside the agent folder; no administrator step; install time recorded (target: under 3 minutes on a runner, proposed); manual run on one clean VM per OS by the owner or a worker, results in the release note |
| **3. Login, bundled tools, optional integrations** | qbit-shell | `qbit login`; Engram, Context7, CodeGraph acquisition and checks; the installer's offer of qbit-vault and, when it exists, qbit-jay; first-run screen | On the clean runners, doctor shows each tool with its pinned version; the memory round trip (save then search) passes; declining each integration leaves a working install; a first run with no model prints the login screen and exits 0 without a provider error; owner logs in with one real provider on a clean VM (manual, noted) |
| **4. Core and rules polished** | qbit-ai | Rule records and generated core; method module; user-layer format and packs; gating by tool presence; generic credential message; claims-against-events and scope receipt; retire dead rules; `CHANGELOG.md` and release workflow | Every rendered combination within its ceiling; first-call tokens on a clean install at or under 20,000 (about today's 19,800) with the per-layer table; dedup lint green; behavior evals of 7.2 pass their gates, results published; the default install loads zero personal rules (test); qbit-shell raises its pin and its suite stays green |
| **5. qbit-ai installer for agents** | qbit-ai | Choose how users get the installer; spike for `qbit-ai guard` per host; Pi plain package; generators for Claude Code, Codex, OpenCode; block ledger | For each host, in a temp config folder on CI: install writes only the marked block and skills (or the Pi package), golden files match, uninstall restores the original byte for byte; one scripted tool-call test per host proves a guard blocks; one real-model eval per host recorded; the doctor tier table is printed; the coexistence case of 5.10 is tested |
| **6. Product surface (parallel, C1)** | qbit-shell | P2 to P4 of the task file, started when Phase 1 exits and built alongside Phases 2 and 3 and qbit-ai's Phases 4 and 5 (open point 1) | Per piece, its own exit in its build spec; the TUI measured against the byte and token ceilings |
| **7. Extras** | qbit-shell | P6 | Per piece |

A proposed rule for every phase: a release does not bump a version while a ceiling or a gate is failing, and no phase is called done by inference. The owner approves the exit.

## 10. Open points for the owner

**All 13 answered on 2026-11-28: see D49 in `docs/design/decisions.md`.** Where an answer differs from the recommendation below (point 4 adds independent verification, work-unit commits and every gentle-ai methodology to the core; point 5 is no pack; point 6 is all three agents at once), D49 wins.


Each has a recommendation. They are in the order they block the work. Two points of the first draft are closed by D48 and removed: `qbit-vault` (now an optional integration offered by qbit-shell's installer; the core names no tool) and memory (Engram now behind the save and search interface, qbit-jay later). The rest are renumbered.

1. **When does the product surface start, given C1 ("Las dos cosas juntas")?** The task file has P2 to P6 pending (TUI, commands, permission modes, canvas, extras). C1 already decides they are built together with the core, not after it; the only question is the starting point.
   - A. Start them as soon as Phase 1 exits (the self-contained runtime), in parallel with Phases 2 to 5. *Recommended.* The TUI and commands then sit on the runtime that ships, so they are not rebuilt after the packaging change, and they still move together with the core.
   - B. Start them now, in parallel with Phase 0. Each piece built before Phase 1 is re-tested after it.

2. **Where do the install commands live?**
   - A. GitHub Releases of qbit-shell (`releases/latest/download/install.sh`). *Recommended for now.* Free, nothing to run, already your repository.
   - B. A short address on `qbitdev.dev` that redirects to A (via Cloudflare, free). Nicer to type; one more thing to keep alive. Possible later without changing the scripts.

3. **How is Node provided?**
   - A. qbit brings its own private Node and runs Pi with it (what gentle-shell does). *Recommended.* Works with nothing on the machine and never touches the user's Node. Cost: a download of tens of megabytes per version.
   - B. Require the user's Node 22.19 or newer. Simpler, but "nothing on the PC" is not satisfied.
   - C. A single compiled executable. Smallest for the user, but Pi's extension loader and the way it loads TypeScript were not checked against that route; unverified and risky.

4. **Is the contract and task-file method part of the core, or an optional module?** (Section 6.3.)
   - A. Optional built-in module, on when the project has the files or the user turns it on. *Recommended.* Smaller core for everyone else; the method stays your differentiator. It means publishing the `bcdd` skill with qbit-ai and re-running the trials.
   - B. Keep it in the core, as today. Fewer changes now; every user pays tokens for it and sees contract wording.
   - C. Remove it from qbit and keep it in your own pack. Cleanest boundary, but it throws away the part that makes qbit different.

5. **Your Working Agreement and Tec5 rules.**
   - A. A separate pack in your own repository, installed by you with one command. qbit never ships or copies it. *Recommended.* It answers your words exactly and keeps your rules usable.
   - B. Nothing at all, you paste them by hand.

6. **Which other agent first, and what do we promise?** (qbit-ai's installer, 3.6.)
   - A. Claude Code first (hooks exist; the strongest guard story), then Codex, then OpenCode, each labeled with exactly which rules are code on that host. *Recommended.*
   - B. All three together. More time before any is usable.
   - C. Only the rules text, no guards, on all three. Cheapest; rules weaker, and Claude Code and Codex treat that file as a user message.

7. **Update commands.** D45 has `qbit update` (Pi) and `qbit upgrade` (qbit).
   - A. One command, `qbit update`, with `--check` and `--rollback`; Pi moves only with qbit releases. *Recommended.* One word for a plain user.
   - B. Keep both as D45 says. More control; easy to confuse.
   - Also: updates are only announced, never installed on their own. Say if you want automatic installs; it adds risk.

8. **Telemetry.** A. None from qbit, and Pi's install telemetry switched off by default. *Recommended.* B. Leave Pi's default (on). The choice belongs to you; the default for strangers should be silence.

9. **Who runs the real-model evals, and how often?**
    - A. A maintainer, by hand, with their own subscription, before each release, five runs per cell. *Recommended;* it keeps CI free and the key out of GitHub.
    - B. Automatic in CI with a key. Costs money or quota on every push; against C7. Not recommended.

10. **Which model providers do we test and promise?**
    - A. Test three paths at release: one API-key provider, one local model, and the Claude bridge as your own; everything else "works if Pi works", stated plainly. *Recommended.*
    - B. Promise every provider Pi lists. Cannot be tested.

11. **Trust and signing.**
    - A. SHA-256 file plus build provenance if GitHub provides it free for this repository (to be checked), no paid certificates; the README explains the first-run OS warning. *Recommended.*
    - B. Pay for code signing. Against C7; not proposed.

12. **Keep both repositories public, MIT, with notices?** A. Yes: it is what makes CI free (section 7.1) and what MIT reuse of gentle-ai and gentle-shell expects. *Recommended.* B. Private: minutes become limited and CI on three OS may not fit; re-check first.

13. **Pi version policy** (qbit-shell). A. Pin the exact tested version per release; a weekly CI job tries the newest Pi and opens an issue. *Recommended.* B. Follow Pi's latest automatically. Pi ships changes about every one to two days (`docs/reference/pi.md`); this breaks users.

## 11. What was and was not read for this document

Read in full or in the parts cited: `docs/STATE.md`; `odd/tasks/product-parity.md`; `README.md`; `package.json`; `docs/reference/assembly.md`; `trials/results.md` (runs 1 to 39, findings 1 to 19); `rules/core.md`; `bin/*.mjs` (launch, qbit, setup, personal); `docs/design/decisions.md` D1 to D5, D45 and D48 in full, other entries by heading only. D46 and D47 live on the held branches `feat/p1-install` and `feat/p1-commands` and were not read. gentle-ai: `README.md`, `docs/agents.md`, `docs/components.md`, `internal/agents/{claude,codex,opencode}/adapter.go`, the `scripts/` and workflow lists. gentle-shell: `docs/bundled-install.md`, `docs/prompt-budget.md`, README install sections. Live checks on 2026-11-28: GitHub docs on free runners, npm registry for Pi 1.7.0 and its `engines`.

Not read, or only skimmed: `docs/design/rules-design.md` and `rules-design-checks.md` (headings and the first status sections); `docs/reference/{codex,opencode,claude-bridge,engram,gentle-ai,gentle-shell,methodologies,pi}.md` (searched, not read through); `docs/build/*`; gentle-ai and gentle-shell Go and TypeScript sources beyond the files named; Engram, CodeGraph and Context7 licenses and distribution. Nothing was run on macOS or Linux. Claims about other hosts' hooks come from the reference documents, not from running them.
