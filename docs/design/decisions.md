# qbit-ai design decisions

One entry per decision taken by the project owner. Newest last. A decision is recorded here only
after the owner states it; proposals and open questions stay out until then.

Background for every entry is in [../README.md](../README.md) and `../reference/`.

## D1. Memory is a Go binary with a single database file

Date: 2026-11-20. Status: decided by the owner.

- Memory is provided by a compiled binary written in Go.
- Everything is stored in one database file.
- The working model of Engram is the starting point: the owner likes how it works.
- The part to improve is how information is saved and how it is retrieved. The owner considers
  that this can be much better than it is today. What "better" means is not defined yet.

Alternatives considered and not chosen: depending on the Engram binary as is, bundling the Engram
binary, and plain files as memory (recommended by the assistant, declined by the owner).

Consequences to carry into later decisions:

- qbit-ai is not a single Pi package. It is at least two artifacts: a Go binary and a Pi package.
  "One package" therefore means one install command for the user, not one file.
- A Pi package cannot bundle a binary (`../reference/pi.md`). Something has to install and update
  the binary on each operating system.
- Two known weaknesses of Engram should not be inherited without a deliberate choice: a session
  that owns exactly one project, and project identity taken from where the process was launched
  (`../reference/engram.md`, section 4).

## D2. The ecosystem has nine parts

Date: 2026-11-20. Status: map accepted by the owner as complete. Each part is defined separately.

| # | Part | What it is | Status |
|---|---|---|---|
| 1 | Base | Pi, at a pinned version | Pi decided; the rest open |
| 2 | Installer | Installs, updates, backs up and diagnoses everything with one command | Open |
| 3 | Rules | The text the agent always loads: the Working Agreement and the core rules, each stated once | Open |
| 4 | Workflow | How a task is tracked, when work is delegated to another agent, how it is checked | Open |
| 5 | Business layer | BCDD: the contract, the status brief, the walkthrough, the delivery message | Designed, not built |
| 6 | Memory | The Go binary with its database file | Form decided (D1) |
| 7 | Review | An outside look at the code before delivery | Open |
| 8 | Tools | Bundled servers and utilities, including the owner's QBit-Vault for credentials | Open |
| 9 | Compatibility | The minimum for other agents: `AGENTS.md`, `CLAUDE.md`, skills | Open |

Noted as a possibility, not decided: parts 2 and 6 could be the same Go binary, which would leave
exactly two artifacts (one binary, one Pi package).

Part 5 is the differentiator. The other eight exist in gentle-ai in some form; validating what was
built against the business rules is the gap none of the studied tools cover (`../README.md`,
section 4).

## D3. qbit-ai runs in its own Pi home

Date: 2026-11-20. Status: decided by the owner. Part 1 (Base).

- qbit-ai is started with its own launcher command and uses its own configuration directory,
  separate from `~/.pi/agent`, which Pi and gentle-shell share today.
- Pi supports this through the `PI_CODING_AGENT_DIR` environment variable
  (`../reference/gentle-shell.md`).

Reasons: two orchestrators in the same Pi home would both inject rules and agents into one
session; a separate home lets the current setup keep working while qbit-ai is built, allows
side-by-side comparison, and makes removal a matter of deleting one directory.

Costs accepted: a launcher is required, and provider sign-ins have to be repeated or linked once.

## D4. qbit-ai uses the globally installed Pi

Date: 2026-11-20. Status: decided by the owner. Part 1 (Base). Closes part 1.

- qbit-ai does not ship or pin its own copy of Pi. It runs on whatever `pi` is installed globally.

Alternative considered and not chosen: a private pinned copy of Pi (recommended by the assistant,
declined by the owner).

Risk accepted: Pi ships breaking changes in minor and patch releases, about one release every one
or two days (`../reference/pi.md`). A global update, including one triggered by another tool, can
break qbit-ai without warning.

Policy stated by the owner: when a global Pi update breaks qbit-ai, qbit-ai is fixed afterwards.
No attempt is made to prevent the break in advance.

Mitigations that would make that fix faster. None is decided yet:

- Record the Pi versions qbit-ai was tested with, and have the launcher compare the installed
  version at start and warn when it is outside that set.
- Keep every call into Pi's API behind one thin module, so a breaking change is fixed in one place.
- Use only documented Pi APIs. gentle-pi relies on unexported internals, which the research lists
  as a weakness (`../reference/gentle-shell.md`).

## D5. Rules always live in two layers

Date: 2026-11-20. Status: decided by the owner. Part 2 (Rules).

- **qbit-ai layer**: how the agent works. Shipped with qbit-ai and replaced on update.
- **Personal layer**: each person's own rules. Written by that person, in their own file, and never
  touched by an update.

The owner's wording was "las personales de cada persona": qbit-ai is meant to be usable by people
other than its author. Consequence: nothing specific to the author belongs in the qbit-ai layer.
His Working Agreement, his deployment infrastructure and his cost rules are personal-layer content.

Alternative considered and not chosen: a single layer mixing both, which is how gentle-ai's managed
blocks inside the user's `CLAUDE.md` work today.

## D6. Personal rules win, and only a small core is always loaded

Date: 2026-11-20. Status: decided by the owner. Part 2 (Rules). Closes part 2. **The precedence
was reversed by D28 on 2026-11-26; the loading rule stands.**

- **Precedence**: when the two layers contradict each other, the personal layer wins.
- **Loading**: a small core is always loaded. Everything else is loaded only when its topic comes
  up (for example review, delivery, memory).

Consequences:

- The core must contain every rule that can never be absent, such as "people approve". A rule
  that is loaded on demand can fail to load when it was needed.
- A badly written personal rule can silently switch off something useful in the qbit-ai layer.
  The diagnostic command can report personal rules that contradict qbit-ai rules. Not decided.
- Each rule is stated once. The studied rule set repeats several rules two to four times and
  contains 36 recorded contradictions (`../reference/methodologies.md`).

Implementation default proposed by the assistant, not an owner decision: the qbit-ai layer is
injected by the package's extension at session start; the personal layer is a plain file in the
qbit-ai home that Pi loads by itself, and it is the source the compatibility part copies to other
agents.

## D7. qbit-ai does not include a Claude subscription bridge

Date: 2026-11-25. Status: decided by the owner. Parts 1 (Base) and 8 (Tools).

- qbit-ai does not ship, install or configure a bridge that runs Claude models in Pi through a
  Claude subscription. Anyone who wants one installs it themselves, under their own
  responsibility.
- The owner will use his own subscription in Pi through a bridge he installs himself.

Reason: Anthropic's published terms do not permit third-party developers to offer Claude.ai
sign-in in their applications or to route requests through plan credentials on behalf of their
users, and the owner does not want accounts suspended for using qbit-ai
(`../reference/claude-bridge.md`, section 8).

Consequences:

- qbit-ai must still behave well when a user runs it through such a bridge: the model then
  receives Claude Code's own system prompt before qbit-ai's rules
  (`../reference/claude-bridge.md`, sections 7 and 9).
- qbit-ai's documentation may say that a bridge exists; it does not recommend or automate one.

## D8. Three layers: portable rules, enforcement in Pi, memory apart

Date: 2026-11-25. Status: decided by the owner. Parts 1, 3, 6 and 9.

- **Portable layer**: core rules, skills, the business layer and the task-document format, as
  plain Markdown from one source. Usable in any agent.
- **Enforcement layer**: prompt injection, tool-call guards, subagents and resume, as one Pi
  package. Pi only.
- **Memory**: the binary of D1, usable from any agent.

Alternatives considered and not chosen: Pi only; enforcement adapters for several agents from the
start.

Cost accepted: outside Pi the rules are text only and hold less reliably. Enforcement is possible
in Claude Code, Codex and OpenCode (`../reference/assembly.md`, section 6.3) but is not built.

## D9. The first version has both working modes: organic and full delegation

Date: 2026-11-25. Status: decided by the owner. Part 4 (Workflow).

- Organic: the main agent does understood work itself and delegates only in defined cases.
- Full delegation: a strong main agent gives instructions and lighter agents execute.
- Both are designed and built in the first version.

Alternative considered and not chosen: organic only, with full delegation added after a
measurement (recommended by the assistant, declined by the owner).

Known evidence to design against: in upstream's only published measurement, full delegation
took 3.4 to 3.9 times the wall time of bare Pi against 1.2 for organic, and the main agent was
about 90% of the cost because it carries the always-loaded prompt on every turn
(`gentle-shell/docs/readme-reference.md:1279`). The design of this mode therefore has to keep the
main agent's prompt and turn count small, and the two modes must share one rule set and differ
in as little text as possible.

## D10. Review in the first version is one independent reviewer for sensitive work

Date: 2026-11-25. Status: decided by the owner. Part 7 (Review).

- Review is an independent reviewer that runs only for sensitive work or on request.
- No transaction lifecycle (frozen candidates, consent envelopes, tokens) in the first version.

Alternatives considered and not chosen: depending on gentle-ai's review engine; no review in the
first version.

## D11. The design is complete before anything is built, and every methodology is in the first stage

Date: 2026-11-25. Status: decided by the owner. All parts.

The owner's words: "necesito diseñarlo de entrada completo para saber si realmente va a
funcionar bien".

- All methodologies are designed together as one system before construction: workflow (ODD),
  test-first (TDD), verification, review (RDD), the business layer (BCDD), the Working Agreement,
  delegation, and memory with learning from corrections. SDD is not included; upstream retired it.
- All of them are in the first construction stage in a light form. What is postponed is heavy
  machinery: the Go memory binary (Engram is used meanwhile), a review transaction engine, the
  installer, and other agents.
- The design is checked on paper before construction: a walk-through of a fixed set of tasks, a
  contradiction check of every rule against the others and against the host agent's own prompt,
  and a count of what the owner must read and decide per task.

## D12. The rule classification is the base of the design, with seven answers

Date: 2026-11-25. Status: decided by the owner. Parts 3, 4, 5 and 7.

The owner approved `rules-classification.md` as the base for the complete design: of the 50
existing rules, 6 kept, 18 merged, 15 changed, 11 dropped, and 13 added. Rules can still be
adjusted while the design is written.

Answers given by the owner:

1. **Extras.** "No approved requirement, no build" stays. What the agent adds inside an approved
   feature is named afterwards as a candidate assumption for the owner to declare.
2. **Re-approval.** A detail change inside an approved requirement needs one line of approval. A
   new or changed requirement needs the full approval.
3. **Unclear risk.** When the level cannot be determined after one bounded look, it is treated as
   Sensitive.
4. **Client change mid-feature.** Order: the contract first, then the log entry, then the task
   reopens.
5. **Deployment.** It stays a personal rule. The workflow has no deployment step; a delivery rule
   loads only when the owner asks to deploy.
6. **Review.** One setting switches it off, on by default. Judgment Day is not in the first
   version.
7. **Test-first.** It is in the always-loaded core, not on demand.

## D13. A business rule at stake triggers a verdict per rule, not a code review

Date: 2026-11-25. Status: decided by the owner. Parts 4, 5 and 7.

- When a change touches a business rule, an independent verifier states whether each rule
  involved is respected.
- The code reviewer of D10 runs only when there is technical risk as well.

Alternative considered and not chosen: verifier and reviewer on every change that touches a
business rule.

Reason: the paper check of the first design draft showed that treating "a business rule is at
stake" as sensitive work made verifier and reviewer run on nearly every feature bound to a
contract (`rules-design-checks.md`, findings 6 and 14), against the owner's requirement that
bureaucracy be used only where it is needed.

Consequence: "business rule at stake" is a separate fact from the technical risk level. The
design has to carry both without turning them into two decisions that can disagree.

## D14. Three changes to the BCDD skill are approved, to be made later

Date: 2026-11-25. Status: decided by the owner. Part 5 (Business layer).

So that a detail change inside an approved requirement needs one line of approval (D12, answer 2),
the BCDD skill gets, at a later time and not as part of the design work:

1. A "detail" path in its update and approval modes that keeps the contract's state, both
   approvals and the version, and adds one line to the change list.
2. Its linter accepts that line.
3. Its build mode records the confirmation for a detail.

Until these exist, every update returns the contract to draft and the agent asks for the one line
each time (`rules-design.md`, section 4).

## D15. Personal rules win over text, not over protections

Date: 2026-11-25. Status: decided by the owner. Part 3 (Rules). Narrows D6. **Its first point
was replaced by D28 and its third by D29, both on 2026-11-26; the second stands.**

- A personal rule wins over a qbit-ai text rule without a question.
- A protection enforced in code (credential paths, destructive commands and the like) is switched
  off only by an explicit named setting, never by a sentence in the personal file.
- "People approve" and "read-only unless a change was asked" are protected the same way: a
  personal rule cannot weaken them; only an explicit setting can.

Alternative considered and not chosen: personal rules win over everything, code included.

## D16. A small fix that touches a business rule is tracked

Date: 2026-11-25. Status: decided by the owner. Parts 4 and 5.

- Work that touches a business rule is at least at the tracked level, however small: it gets a
  task file that names the rule, and the verifier's verdict per rule is recorded there.

Alternative considered and not chosen: keep it routine, with the verdict only in the closing
report.

## D17. Git, the requirement base, and changed specifications

Date: 2026-11-25. Status: decided by the owner.

- **Git.** The folder becomes a local git repository. The existing documentation is the first
  commit; construction happens on a separate branch. Nothing is published until the owner says so.
- **Requirement base.** qbit-ai has no BCDD contract. The decisions in this file are the approved
  requirements for building it: each task document cites the decision it implements. This is how
  rule 1 of the owner's Working Agreement is met for this project.
- **A specification changed by the client.** The original is marked as superseded and the new one
  is added in the client's words. The original is not edited.

Alternatives considered and not chosen: no git for now; writing a BCDD contract for qbit-ai before
building; rewriting the original specification in place.

## D18. Fable designs and documents; Opus and Sonnet build

Date: 2026-11-26. Status: decided by the owner.

The owner's words: "lo que necesito es utilizar fable para investigar, armar, planificar y
documentar todo lo que necesitemos asi despues construimos con opus y sonnet".

- Research, design, planning and documentation are done with Fable.
- Construction is done afterwards with Opus and Sonnet.

Consequence: the documents are the hand-off. A builder model starts without the context of the
design sessions, so each piece to build needs a written specification that stands alone: what to
build, the decisions it implements, its interfaces, its tests and what is out of scope. Nothing is
built until those specifications exist and the owner says the picture is clear.

## D19. Rules become code in three waves

Date: 2026-11-26. Status: decided by the owner.

Of the 15 rules classified as code, none is built; the probe only injects the core. They are built
in this order:

1. **Wave 1.** The task-file guard before the first write (R13, A03, A04); confirmation on push
   and destructive actions (R44); blocking credential paths (A12). The first one failed in 0 of 2
   runs on Haiku 5.5 with text alone; the other two prevent damage that cannot be undone.
2. **Wave 2.** The delegation guards (R08, R09, R12, R15, R45, A08). They are specified together
   with full delegation (D9), not before.
3. **Wave 3.** Form and comfort (R21, R35, A06, A09). No trial failed because of them; none was
   tested.

A11 (stable prefix) is already met by the probe's deterministic injection.

Alternatives considered and not chosen: agreeing only wave 1 and leaving the rest unprioritized;
reviewing the 15 rules one by one before ordering them.

## D20. Ambiguity: a declaration before the first write

Date: 2026-11-26. Status: decided by the owner.

Code cannot tell whether a request is ambiguous, and the text of R02 alone held in 1 of 2 runs on
Haiku 5.5. The mechanism is a required declaration:

- Before the first write of a task, the model declares in one line what it understood and what it
  assumed about what was asked.
- The harness blocks that first write until the declaration exists, and shows it to the user.
- The harness does not judge the declaration. Its purpose is that a wrong assumption is visible
  before any code exists. R02 stays in the core as text.

Not tested. The build specification must include a round of trial task d on Haiku 5.5 to confirm
that the declaration raises the rate of questions on an ambiguous request.

Alternatives considered and not chosen: text only, accepting that small models are unreliable for
the main agent; a second model call that judges each request, which spends quota on every task.

## D21. Full delegation: default mode, model per role, worker limits, own runner

Date: 2026-11-26. Status: decided by the owner (first three points); design choices reported to
the owner (the rest).

Decided by the owner:

- **Default mode.** Organic when none is given. Full delegation is chosen with a launcher option.
- **Model per role.** Configurable, with a default per role: strong for the main agent and the
  verifier, medium for the writer, small for the explorer.
- **Worker limits.** Each worker has a cap on turns and on silent minutes, and at most 2 workers
  run at once. A worker that reaches a cap stops and reports; nothing retries or continues it
  automatically, and the owner decides. The initial numbers are estimates to adjust with trials.

Design choices, technical:

- **Runner.** qbit-ai writes its own small runner with five operations: run, continue, status,
  result, cancel. Each worker is a separate `pi` process. Pi has no subagents; gentle-shell's
  runner (3,728 lines) is not reused.
- **What a worker receives.** The task, the `Spec:` line pointing to the task file, its allowed
  edit surfaces and its role body. It does not receive the core (R45).
- **Report.** Fixed shape: Result / Not checked / Extras / files touched, with a size cap.
- **Cut-off.** A worker cut off mid-work is continued in the same session, not relaunched (A08),
  and only after the owner decides, as stated above.

Not tested. The only measurement of full delegation (3.4 to 3.9 times wall time against 1.2 for
organic) comes from one small fixture that is not qbit-ai.

Alternatives considered and not chosen: full delegation as default; no default, asked at every
launch; every role on the main agent's model; the main agent choosing the model per task; one
automatic continuation at a cap; a silence timeout only.

## D22. Skills and hooks that qbit-ai does not control

Date: 2026-11-26. Status: decided by the owner (skills); design choice reported to the owner
(hooks).

- **Global skills.** Pi always reads `~/.agents/skills`, so a user's global skills are listed in
  every qbit-ai session. qbit-ai does not touch them: by default all are listed. The configuration
  has an optional allow-list for a user who wants to trim the listing. How Pi lets a launcher or
  extension filter the listing is not verified; the build specification must verify it first.
- **Claude Code user hooks.** They appear to run in sessions that go through a Claude bridge.
  qbit-ai ships no bridge (D7), so this is outside qbit-ai and is recorded as a note about the
  owner's machine.

Alternatives considered and not chosen: listing only qbit-ai's own skills by default; documenting
the cost and building no filter.

## D23. The personal layer is imported once by the installer

Date: 2026-11-26. Status: decided by the owner.

- The installer shows the rule files it finds on the machine, and the user chooses which parts go
  into the `AGENTS.md` of the qbit-ai home.
- After that, the file in the qbit-ai home belongs to the user and qbit-ai does not rewrite it.
- Accepted risk: two copies of the same rules can drift apart.

Alternatives considered and not chosen: pointing to the existing file, which keeps one source but
also brings in blocks managed by other tools; creating an empty file with a guide for the user to
fill in by hand.

## D24. Memory is automatic: what is saved, when it is saved and when it is read

Date: 2026-11-26. Status: decided by the owner.

The owner's words: "deberia ser automatico, el agente debe saber cuando guardar y cuando leer".
His complaint about the current memory: it does not save important things from conversations and
answers. His limit: "tampoco quiero que meta ruido". The purpose: "poder optimizar y mejorar las
decisiones en el desarrollo".

This defines "better saving and retrieval" in D1.

- **What is saved.** Three types only: a preference of the user, a decision with its reason and
  where its document is, and a correction the user made. Explanations given to the user are not
  saved to memory; on request, one is kept as a note in a file for the user to read. Requests are
  not saved to memory: they are already verbatim in the task file.
- **When it is saved.** At the close of a task the harness requires a declaration: nothing to
  remember, or at most two items, each with its type. The harness saves them without asking for
  approval and names them in one line of the closing report. The user approves nothing.
- **When it is read.** The harness decides the moments, not the model. Preferences are loaded at
  every session start, as a short list with a size cap. Decisions are searched across projects at
  the start of a tracked task, returning a small number of short entries.
- **Against noise.** Nothing outside the three types enters. One entry per topic: a changed
  decision updates the existing entry instead of adding another.

Known limit: the model still chooses what to declare, so it can declare nothing when there was
something. The mechanism removes the chance of skipping the step, not the judgement. Not tested.
The caps (two items per close, the size of the preference list, the number of search results) are
estimates to adjust with trials.

Alternatives considered and not chosen: each entry waiting for the owner's approval; saving
explanations and requests as well; leaving saving and reading to the model's judgement, as the
current memory does.

Consequence of D11: the Go memory binary is postponed and Engram is used meanwhile, so in the
first version these rules are built over Engram. The harness triggers the moments of saving and
reading; Engram stores.

## D25. First version: setup on first launch, no bundled tools

Date: 2026-11-26. Status: decided by the owner. Parts 2 and 8 of D2.

- **Installer.** The first version has no separate installer (postponed in D11). The launcher
  prepares things on its first run: it creates the qbit-ai home, imports the personal layer (D23)
  and says when the installed Pi version is not one of the tested ones. Updating, backing up and
  diagnosing wait for the full installer.
- **Tools.** The first version bundles none. QBit-Vault and the rest stay installed by the user;
  qbit-ai uses them when they are present.

Alternatives considered and not chosen: a full installer from the start; manual setup from written
steps, which would leave D23 unbuilt; bundling QBit-Vault in the first launch.

## D26. UX and UI design: a conditional step with a per-project design system

Date: 2026-11-26. Status: decided by the owner. Closes P1 of `pending.md`.

The owner's words when he raised it (2026-11-25): "de que manera va a guiar el diseño UX/UI esto
es importante tambien ya que hoy las apps que construyo son casi todas genericas y con los mismos
componentes. estuve viendo que hay varias skills o herramientas como
https://github.com/egdev6/egdev-design-system/ por ejemplo." And: "debe ser una skill o
metodologia lo que tu consideres necesario para incluir en el flujo a la hora de diseñar las apps
ya que hoy no existe nada como claude design que permita prototipar o diseñar de manera organica
y natural y dinamica. todos los diseños son iguales, aburridos y con componentes viejos sin
utilizar elementos nuevos, librerias modernas y actualizadas."

Evidence read before deciding:

- `rules-design.md` (revision 3) has no stage or rule for interface design.
- `gentle-design` in gentle-pi is a 9,733-byte skill text plus code: it asks for three directions
  as self-contained HTML files under `design/<slug>/` and a `design/system.md`. Its canvas and
  tools are code of the gentle-pi extension, which is not in the qbit-ai home.
- `egdev-design-system` (README only, read on 2026-11-26) is not a methodology. It is one team's
  own design system: tokens, components on Radix UI with a Tailwind v4 theme, a data-only
  `design-system.json`, a read-only MCP server over it, and a `doctor` command that checks the
  consuming app. Its design is decided in Claude Design and handed over to code. What it shows:
  the system exists as data and the agent has to consult it.
- None of the 26 trial runs included an interface task, so the cause of the generic results is
  not measured. The working explanation is the assistant's: without a design system for the
  project, the agent starts every screen from its defaults.

The owner answered four questions:

- **Place in the flow.** A conditional step inside stage 2 (Task), not a new stage. It applies
  only when the task touches the interface; the declaration before the first write (D20) says
  whether it does.
- **What it produces.** A design system for the project, written once in `design/system.md`, and
  directions as HTML files only for screens that are new.
- **How prototypes are looked at.** In the first version, plain HTML files opened in a browser,
  with the agent checking them through Playwright screenshots. No canvas.
- **Where the guidance comes from.** A skill of qbit-ai's own, short and in the portable layer
  (D8), taking what is useful from `gentle-design` and `frontend-design`. It does not depend on
  gentle-pi.

Confirmed by the owner in two further questions, the same day:

- **A guard that blocks.** The harness stops the first write of interface code while
  `design/system.md` does not exist. A notice without blocking and a text-only rule were the
  alternatives.
- **Libraries checked live, always.** The design system names the libraries chosen for the
  project, with versions checked against a live source when it is written. Checking only when the
  project has no interface stack was the alternative.

Not designed yet: the content of `design/system.md`, the text of the skill, what counts as
"touches the interface" and as a "new screen", which wave of D19 the guard belongs to, and how
`ux-quality` and `accessibility` relate to the new skill. Not tested: the build specification
needs a trial round with an interface task, with and without a design system, since nothing
measures the problem today.

Alternatives considered and not chosen: a ninth stage between Task and Test; a skill used only on
request, outside the flow; the design system alone, without prototypes; directions for every
interface change; a canvas of qbit-ai's own from the start; the gentle-pi canvas; `gentle-design`
as shipped; more study of the egdev repository's internal skills before deciding.

## D27. Interface design step: four points of its detail

Date: 2026-11-26. Status: decided by the owner. Detail of D26, written in
[design-step.md](design-step.md).

- **Prototypes load the real fonts and libraries.** Only those named in `design/system.md`, at
  the versions written there. The prototype needs a connection when opened.
- **Number of directions.** Three when the design system is being chosen, two for a new screen,
  another number on request.
- **The interface guard is built in wave 1** (D19), with the task-file guard.
- **A project may state it has no design system.** One line by the owner in `design/system.md`
  lets the guard pass.

Alternatives considered and not chosen: fully self-contained prototypes with system fonts, as
`gentle-design` requires; three directions always; one direction per new screen; the guard in
wave 3; a design system required for every interface.

Not decided by this entry: the rest of `design-step.md` (what counts as an interface task and as
a new screen, the sections of `design/system.md`, the guard's trigger by file extension, the
self-check, the draft of the `interface-design` skill, the trial round). It stays a proposal
until the owner reads it. Not tested.

## D28. On a contradiction the qbit-ai rule wins, and the user is told

Date: 2026-11-26. Status: decided by the owner. Replaces the precedence of D6 and the first point
of D15. The two layers of D5 and the small core of D6 stand.

The owner corrected the assistant's account of the project: "con respecto a que hoy usos reglas
que no defini yo, no esta del todo mal ya que esas reglas fueron escritas por profesionales y
personas expertas, la idea es armar las reglas mas optimas y eficiente para el desarrollo, buenas
practicas, seguridad, etc. y tambien poder usar mis reglas siempre que no se contradigan." And:
"esto debe ser el nucleo y debe ser clave. construir el harness, system prompt, rules, skills,
etc. para usar con los agentes de codigo".

- **Purpose, restated.** qbit-ai is the core the coding agents work with: harness, system
  prompt, rules and skills, made as sound and efficient as possible for development, good
  practice and security. It builds on the rules written by the people who made the existing
  ecosystems; it does not set them aside. Personal rules are added on top.
- **Precedence.** When a personal rule contradicts a qbit-ai rule, the qbit-ai rule applies and
  the personal rule does not. A personal rule that contradicts nothing applies as written.
- **Notice.** qbit-ai tells the user which personal rule was set aside and which qbit-ai rule it
  met. Nothing is dropped silently.
- **No personal override of a text rule.** The owner, the same day: "se supone que la regla del
  nucleo es optima y es mejor asi que debe avisarme y yo hacer caso y acostumbrarme a trabajar de
  esta manera". The notice is there so the user adapts, not so the rule can be lifted. A qbit-ai
  rule that proves wrong is corrected in qbit-ai itself, for everyone, not worked around in a
  personal file.
- **Unchanged from D15.** A protection enforced in code is switched off only by an explicit
  named setting.

Not designed: how a contradiction is found (when the personal layer is imported, D23; at session
start; or when the model meets it during a task) and where the notice appears. Code cannot
judge whether two sentences contradict each other, so part of this rests on the model. Not
tested.

Alternatives considered and not chosen: the qbit-ai rule winning only on a listed set of topics
(security and good practice), with the personal rule winning on style and way of working; keeping
D6 and D15 as they were.

Consequence: revision 4 of `rules-design.md` changes every place that says the personal layer
wins, including the core text and section 11.

## D29. Four confirmations for revision 4 of the rules design

Date: 2026-11-26. Status: decided by the owner. Asked after the independent re-check of revision 4
(`rules-design-checks.md`, section 9).

- **Corrections are read at the start of a task.** D24 saved the user's corrections and named no
  moment to read them. They are searched together with the decisions, at the start of a task,
  for what the task is about to touch. Completes D24.
- **No setting switches off "people approve" or "read-only unless a change was asked".** With D28
  no personal rule wins over a qbit-ai text rule, so the setting D15 gave these two rules is
  removed. Replaces the third point of D15. The settings for guards in code stay.
- **A personal rule wins over an instruction of the host agent.** D28 is about qbit-ai's own
  rules. When a user's rule contradicts something the host agent brings by itself (for example a
  cost rule against a host's preference for its newest models), the user's rule applies.
- **The superseded marker.** When the client changes a requirement, the earlier request is not
  edited: it is marked `[superseded by S<n>]` and the new one is added as its own line. Closes
  the confirmation left open on 2026-11-25.

Alternatives considered and not chosen: corrections loaded at every session start with the
preferences; corrections never read by themselves; keeping the setting of D15; the host's
instruction winning; editing the original request.

## D30. A direct request against a rule, and the host's security policy

Date: 2026-11-26. Status: decided by the owner. Asked after the second re-check of revision 4
(`rules-design-checks.md`, section 10).

- **A request in the user's own message against a qbit-ai rule** (for example "skip the test this
  time"). The owner's words: "avisa pero de manera practica y sencilla y pide confirmacion para
  hacerlo de todas maneras asumiendo riesgos". The agent says in one plain line which rule the
  request goes against and what the risk is, and asks for confirmation. On a yes it does it that
  once, and the closing report says so. This is different from D28: a rule written in the
  personal file never wins; a request made in the moment, confirmed knowing the risk, does, once.
- **The host's security policy stays fixed.** It is the one exception to "a personal rule wins
  over an instruction of the host agent" (D29).

Proposed detail, not asked: the confirmation is not remembered, so the same request asks again
next time; a protection enforced in code keeps its own confirmation or setting (D15).

Alternatives considered and not chosen: following the qbit-ai rule with no exception even when
asked in the moment; doing what the message asks without a question; no exception for the host's
security policy.

## D31. Sections 2, 4.1, 5 and 8 of the design step approved

Date: 2026-11-27. Status: decided by the owner, each point asked with the recommended option.

- **Section 2.** The declaration gains `Interface: none | existing screen | new screen`, with the
  definitions of existing and new screen as written; the model chooses, the harness shows it.
- **Section 4.1.** The fixed format of `design/system.md` as written (fixed sections, about 150
  lines at most).
- **Section 5.** The interface guard triggers on the file extension, the list is a project
  setting, paths under `design/` and tests are excluded, and it ignores the declaration. Its
  stated limits are accepted.
- **Section 8.** The skill `interface-design` as drafted. Prototypes load real typefaces, only
  those named in `design/system.md`; the system-fonts-only rule is not carried into qbit-ai.

Licence: `frontend-design` is Apache-2.0 (its `LICENSE.txt`, read on 2026-11-27), like
`gentle-design`; the skill takes ideas only, no passage, so no notice is owed.

Alternatives considered and not chosen: system fonts only in prototypes, as the owner's current
`AGENTS.md` asks.

## D32. The ecosystem improves itself by measuring and proposing; the owner approves

Date: 2026-11-27. Status: decided by the owner. New topic raised by the owner: "quiero que este
ecosistema se vaya automejorando y corrigiendo. optimizando para que cada dia vaya funcionando
mejor".

- **Measure.** The guards and the task close record events in a local log: a guard that blocked,
  a correction by the user (D24), a rule skipped or confirmed against (D30), a check that did not
  run. Built from wave 1: every guard writes its event from the first version.
- **Propose.** A periodic review reads the log and writes proposed rule changes, each with its
  evidence (counts, examples, the trial that would confirm it).
- **Approve.** The owner approves or rejects each proposal; nothing changes a rule on its own.
  This keeps "people approve" and D28.

Open, for its own design pass: the event format, where the log lives, how often the review runs
and who runs it, and what a proposal file looks like.

Alternatives considered and not chosen: the agent changing its own rules without approval.

## D33. qbit-jay replaces Engram behind a small interface; qbit-vault serves the credential guard

Date: 2026-11-27. Status: decided by the owner. Context from the owner: he is building qbit-vault
(a secrets vault for agents) and qbit-jay (persistent memory shared between agents), both to
integrate with this ecosystem.

- **qbit-jay.** The memory of D24 is built over Engram behind a small interface (save, search).
  When qbit-jay is ready it replaces Engram as the store without changing the rules. This names
  the postponed memory binary of D11.
- **qbit-vault.** It stays installed by the user (D25). The credential-path guard of wave 1 points
  to qbit-vault as the way to use a credential when it is present.
- **Model for the build specifications.** The owner chose that Opus writes the wave 1
  specifications in this session, an exception to D18 for this piece.

Alternatives considered and not chosen: Engram and qbit-jay living side by side; keeping Engram
and leaving qbit-jay out; switching to Fable for the specifications.

## D34. Four points of wave 1 settled before its build specifications

Date: 2026-11-27. Status: decided by the owner, each asked with the recommended option.

- **Declaration frequency.** As in `rules-design.md` revision 4: one declaration before the first
  write after each user message, unless an earlier declaration in the session named a task file
  that still exists and is not closed. Closes the open point of `rules-design-checks.md` 9.1
  item 7.
- **Destructive commands.** qbit-ai writes its own copy of the gentle-shell list
  (`docs/reference/gentle-shell.md`, section 3.3): hard denies (recursive remove of `/`, `~`,
  `$HOME`; `git reset --hard`; `git clean` with force; force push) and confirmations (push,
  rebase, `branch -D`, `stash drop`, database clients that change data, `find -delete`, and the
  rest of that list).
- **Credential files.** Blocked for every path tool and shell word, never read. The message points
  to qbit-vault when it is installed, otherwise tells the agent to ask the user (D33). The list is
  qbit-ai's own copy of gentle-shell section 3.2 item 4.
- **No interface.** When a guard needs a confirmation and `ctx.hasUI` is false (worker, print or
  RPC mode), it blocks, writes the event (D32), and the reason tells the parent to ask the user.

Alternatives considered and not chosen: one declaration per task by the model's judgement;
confirmations only, with no hard deny; a confirmation before reading a credential file; allowing
and logging without an interface.

## D35. The fifteen open points of the wave 1 specifications

Date: 2026-11-27. Status: decided by the owner, asked in four batches with the recommended option
first; every answer was the recommended one.

1. Event log: monthly JSONL in the qbit-ai home, 5 MB cap, version field; kept until the D32
   design pass.
2. A gentle-pi worker is not a child for qbit-ai; only `QBIT_AI_CHILD` counts.
3. A guard that fails blocks the call (fail closed); replaces "guards off" in `rules-design.md`
   11.3.
4. F0: the agent cannot write the settings files; the user edits them.
5. A task file is closed when every T line is `done` or `dropped`; `rules/task.md` gets the
   status words `pending`, `active`, `blocked`, `done`, `dropped`.
6. Accepted declarations are logged with their level and interface (for D32).
7. The hard denies stay on with `guards.R44: off`.
8. A notice after a commit when the branch passes 400 changed lines.
9. `bash_background` and `monitor` from other packages get the shell guard.
10. `.env.example`, `.env.sample`, `.env.template` are exempt from the credential guard.
11. A project-wide grep that would read `.env` files is not blocked.
12. qbit-vault is detected by an executable on PATH or a home setting.
13. A requirement in state delivered (Entregado) passes A04.
14. A04 does not follow index contracts in wave 1; it says so in one notice.
15. A04 does not compare a REQ's `Reglas` with `Rules at stake:`.

## D36. Port gentle-shell's tested code; keep qbit-ai's own prompt

Date: 2026-11-27. Status: decided by the owner. His words: "necesito que nos apalanquemos y
aprovechemos todo su madurez para tratar de sacar un ecosistema mejorado".

- **Port, do not rewrite.** Where gentle-shell already has tested code for a qbit-ai rule, qbit-ai
  ports that code and its tests into its own extension instead of building from the specification
  alone. First case: the credential guard (A12) from `lib/sensitive-paths.ts` and the destructive
  command guard (R44) from `lib/destructive-command-guard.ts`, with their tests
  (`tests/sensitive-path-tools.test.ts`, `tests/destructive-command-guard.test.ts`).
- **Licence.** gentle-pi 5.0.0 is MIT (`LICENSE`: "Copyright (c) 2025 Mario Zechner"). Each ported
  file keeps that notice in a header with the source path and version.
- **Not ported:** the prompt (its size is what qbit-ai was measured against), unexported Pi
  internals (D4), and anything that would make qbit-ai depend on gentle-pi being installed (D3).
- **Where the specification and the ported code differ,** the specification's decisions (D34,
  D35) win and the difference is written in the piece's document; the ported tests that still
  apply stay.

Alternatives considered and not chosen: running qbit-ai on top of gentle-pi; a full map of
gentle-shell before deciding.

## D37. A declaration with assumptions waits for the user

Date: 2026-11-27. Status: decided by the owner. Asked after the Haiku 5.5 acceptance round of the
declaration guard (`trials/results.md`, runs 27 and 28): the agent declared before writing 2 of 2
but asked 0 of 2 on "Mejorá los reportes.", building on a stated assumption.

- When the declaration's `assumed` is not "nothing", the user confirms before it counts. Without
  an interface it does not count, and the agent is told to ask the user (D34).
- This narrows D20 ("the harness does not judge the text"): the harness still does not judge
  the text; it only makes a stated assumption wait for the user.
- Known limit: the model writes `assumed`, so it can write "nothing" when it was assuming.

Alternatives considered and not chosen: confirming every Tracked and Sensitive declaration;
keeping D20 as it was.

## D38. The D32 review: owner-run command, proposals in the qbit home, trial events ignored

Date: 2026-11-27. Status: decided by the owner. The open points of D32. Detail in
`docs/design/review-step.md`.

- **Trigger.** The owner runs it with `/qbit-review`. Session start shows a one-line notice
  when the review is due (30 days since the last one, or more than 50 new events). It never
  runs on its own and spends no quota unless the owner asks.
- **Proposal.** One file per review in `~/.qbit-ai/agent/proposals/<YYYY-MM-DD>.md`. Each
  proposed change names the rule, the events behind it and the trial that would confirm it.
  The owner marks each one approved or rejected in the file. An approved change is applied
  later by an ordinary Tracked task; the review itself writes no rule.
- **Trial events.** Trial runs add `trial: true` to every event (an additive field, `v` stays
  1). The review ignores them.
- **Scope.** This pass reads only the guard events. User corrections (D24) and checks that did
  not run wait for the task close and memory to exist; D32's "measure" stays incomplete until
  then.

- **Design approved.** On 2026-11-27 the owner approved `review-step.md` as written, including
  its section 8: the 5 MB monthly cap stays, the review deletes nothing, and the owner may delete
  month files older than 12 months by hand. Build specification: `docs/build/review/01-review.md`.

Alternatives considered and not chosen: a review that runs on its own at session start;
proposals inside the qbit-ai repository; trial events in a separate file or counted like any
other; designing the correction and check events in this pass.

## D39. While the owner is away, Opus builds the rest and decides open details

Date: 2026-11-28. Status: decided by the owner. The owner said verbatim: "me voy a ir al gym, la
idea es que vayas construyendo todo.. despues yo voy a probar el ecosistema desarrollando una app
completa. no te detengas por favor si necesitas algo pidemelo ahora".

- **Open details.** Opus writes each missing build specification, picks the recommended option on
  every open point and records it as "decided by Opus, pending owner review"; then builds it.
- **Order.** What an app build needs first: the personal layer (D23) and the design skill (D26);
  then memory (D24); then delegation and wave 2 (D21, D19); then wave 3; then the installer (D25).
- **Memory.** Engram behind a small save/search interface (D33) until qbit-jay exists.
- **Permissions.** Trial runs with models; merging each finished piece into main once tests,
  verification and review pass; pushing to GitHub; "ademas todo lo que necesites para no detenerte
  y avanzar". The repository is public at github.com/qbitdevz/qbit-ai (the owner asked for a public
  repository on the qbitdevz account).

Alternatives considered and not chosen: building only what already has a specification; the wave
order of D19; leaving memory until qbit-jay exists; keeping everything local.

## D40. Personal layer and design skill: open points of both build specifications

Date: 2026-11-28. Status: decided by Opus, pending owner review. Under D39, each point takes the
recommended option. Specifications: `docs/build/personal-design/01-personal-layer.md` and
`02-design-skill.md`.

Personal layer (D23, D25, D28):

1. **Source.** `~/.pi/agent/AGENTS.md`, overridable with the environment variable `QBIT_PERSONAL_SOURCE`.
2. **What is copied.** The whole file, without the blocks that other tools manage (comment pairs
   `<!-- ns:name -->` to `<!-- /ns:... -->`); no interactive choice of parts until the installer.
   D23 rejected pointing to the file because those blocks come along.
3. **When the source is missing.** Nothing is written; silent for the default source, one line
   when the user named the source and it does not exist.
4. **Safety.** The file is never overwritten (exclusive create); an import failure prints one
   line and the launch goes on.
5. **No numbering.** The `P1`, `P2` numbering "by the launcher" of `rules-design.md` is dropped:
   the copy is byte for byte what the user wrote; the model numbers by order of appearance.
6. **No contradiction list at import.** The hash and the notice need a session hook; they wait
   for the installer. D28 holds through the core's A13 text only.
7. **How it reaches the model.** As Pi's own user context file in the home (the launcher sets the
   agent directory); the extension injects nothing. `{P}` stays a pointer for on-demand use.
8. **Output.** One line on stderr when something is imported, with the byte count.
9. **No size cap**; the line states the size so a large file is noticed.

Design skill (D26, D27, D31):

10. **Name and place.** `interface-design`, `skills/interface-design/`, declared by `pi.skills`
    in `package.json`. The A15 text already names it; no guard change.
11. **Template path.** `design-system.md` sits next to `SKILL.md` and is cited by a relative
    path, since a skill body has no `{R}` substitution.
12. **Text.** The approved draft of `design-step.md` section 8, with the "Design system: none"
    line (only the user states it) and the live library check made explicit; at most 6,000 bytes.
13. **Trial round** (arms A, B, C of `design-step.md` section 9) is not part of this build; the
    owner's use of it on the first app is the first trial.

Alternatives considered and not chosen: pointing `{P}` at the user's own file; copying managed
blocks too; asking the user which parts to import in the launcher; numbering the rules in the
copy; injecting the personal file from the extension (it would appear twice in the prompt).

## D41. Memory over Engram: open points of its build specification

Date: 2026-11-28. Status: decided by Opus, pending owner review. Under D39, each point takes the
recommended option; the owner chose "Engram detrás de una interfaz chica" (D33). Specification:
`docs/build/memory/01-memory.md`.

1. **Interface.** Two methods, `save` and `search`, and one error, `MemoryUnavailable`. Nothing of
   Engram (ids, sessions, timeline) crosses it; qbit-jay implements the same two methods.
2. **Transport.** The Engram CLI, one child process per call (`engram save`, `engram search`), no
   daemon, no HTTP. Observed on this machine: both work with the daemon stopped or running and
   with an isolated `ENGRAM_DATA_DIR`. The HTTP API needs the daemon; the MCP server is a
   long-running process; reading the SQLite file couples qbit-ai to Engram's schema.
3. **Binary and switches.** `engram` on PATH, `QBIT_ENGRAM_BIN` overrides it; `QBIT_MEMORY=off`
   switches memory off; workers (`QBIT_AI_CHILD=1`) have no memory hooks.
4. **Never in the way.** Timeout 4 seconds per call; every failure becomes a normal tool result that
   says memory is not available; the session-start read is the probe and prints one line once;
   after a failure recall and the settle continuation are skipped. Memory writes no guard events.
5. **Project name.** The folder name of the git top level (else of the working folder), lower-cased,
   as Engram detects it. Scope is `personal` for every entry (finding 13). A key that already exists
   in another project is updated under that project, so there is one entry per topic (D24).
6. **Keys.** Preference `qbit/pref/<slug>`, decision `qbit/decision/<slug>`, correction
   `qbit/learn/<rule ID>`, a conflict answer `qbit/conflict/<idA>-<idB>`; the slug is the first six
   words of the text or an optional `topic` the model passes (the recall prints keys so it can
   update). A correction that does not start with a rule ID is refused.
7. **Entry content.** `Key`, `Seen` (corrections), `RN`, `Task`, `Text`, head lines first because
   Engram cuts the display near 300 characters; text at most 290 characters.
8. **Secrets.** The text is redacted before saving: credential paths (the A12 patterns), private
   key blocks, common token shapes, `password=` pairs, URL credentials, long hex or base64 runs.
9. **Numbers (estimates, D24 and open point 22).** Two items per close; preferences 10 entries and
   1,500 bytes; recall 3 entries of 160 characters, corrections first; query of at most 12 terms of
   4 letters or more.
10. **Reads.** Preferences at `startup` and `new` as a hidden message queued for the next prompt
    (never in the prefix); recall in the `qbit_declare` result; plus a small read tool
    `qbit_recall(query)` for A13's conflict lookup and resuming, since the design leaves that one
    search to the model and gives it no tool.
11. **Repeat.** The offer of a rule is made at exactly the second `Seen`, not at the third and later.
12. **Close.** `qbit_remember` result carries the `Memory` line text; at `agent_before_settle` one
    continuation per user message when files were written and the tool was not called; the R35
    notice joins that continuation when R35 is built.
13. **Core.** `rules/core.md` is not changed (it names `qbit_remember` and A07 already and has no
    spare bytes); `rules/status.md` drops "memory entries" and the instruction to skip memory steps.

Alternatives considered and not chosen: the HTTP API, the MCP server and the SQLite file as
transports; a project name `qbit-ai` for every entry; one entry per project and key; saving
trial runs under a separate project; a corrections-only offer at every repeat.

## D42. Delegation and wave 2: open points of their build specifications

Date: 2026-11-28. Status: decided by Opus, pending owner review. Under D39, each point takes the
recommended option; D21 decided the frame (default mode, model per role, worker limits, own runner).
Specifications: `docs/build/delegation/01-runner.md` and `02-wave2-guards.md`.

1. **Tools and agents.** `subagent_run`, `subagent_continue`, `subagent_status`, `subagent_result`,
   `subagent_cancel` (the names the core and the guards already use); agents `explore`, `worker`,
   `verify`, `review`. `writer`, the name in the design and the core table, is accepted as `worker` by the guards and
   the runner (the core is tested byte for byte against the design, so it keeps `writer`). Nothing is ported from gentle-pi (written from the design; no licence header).
2. **Transport.** Each worker is `pi --mode json` with the brief on stdin and a fixed one-line message;
   not RPC. In JSON mode `hasUI` is false, so confirmations in a worker block as the foundation says
   and nothing has to answer dialogs; stdin avoids the Windows `cmd` quoting limit. Sessions go to
   `<home>/workers/<id>/session`; the package is loaded in the child with `-e` so A12, R44 and A15 apply.
3. **What a worker gets.** Role body as a file (`--append-system-prompt`), the tools its role needs
   (`--tools`), no skills except paths passed (`--no-skills`, `--skill`), Pi's context files kept for
   `worker` and `verify`, dropped for `explore` and `review`. Never the core (R45).
4. **Models.** Defaults, bare ids: explore `claude-haiku-5-5`, worker `claude-sonnet-5-5`, verify and
   review `claude-opus-5-5` (the review is strong, as the design proposed); `inherit` passes no model.
   Set in the home `settings.json`, key `delegation.models`.
5. **Limits (estimates).** Turns: explore 12, worker 40, verify 30, review 20. Silent minutes: explore
   5, the others 10, tripled while a tool is running. Two workers at once; a third is refused, not
   queued. No wall-clock cap. Report at most 2,000 bytes; task at most 8,000 bytes.
6. **Run shape.** `subagent_run` waits by default and returns the report; `background: true` returns an
   id for `subagent_result`. Run records in `<home>/workers/<id>/run.json`, not pruned.
7. **Cut-off.** A cap, quota, error or cancel stops the process and ends the run with a status and the
   session path; the files of the `write` and `edit` calls seen are listed. Nothing continues by itself;
   `subagent_continue` reuses the same run and session with a new cap window.
8. **A08 unit.** `agent|spec`, or `agent|sha-1 of the task`; only a run that did not end `done` and has a
   session file blocks a fresh launch.
9. **R09 admission.** Narrow surface: no root, no `..`, no glob without a folder before the wildcard,
   at most 20. A writer without `Spec:` only at Routine, at most 2,000 bytes; in organic also needs the
   backstop or a second writer with disjoint surfaces (running, or in the same assistant message).
   Verifier at Sensitive or with a rule at stake; reviewer at Sensitive or `requested: true`; both need
   `Spec:`. A worker enforces its own surfaces on `write` and `edit` (`QBIT_AI_SURFACES`).
10. **Full-delegation path guard.** `odd/` and `bcdd/` `.md` files and the contract file, real paths;
    a notice on `bash` redirects, `tee` and `sed -i`. The mode stays the launcher's `QBIT_MODE`; no
    `mode` key in the config.
11. **R15.** `Spec:` first item must be an existing regular file in the project; an interface task's
    brief names `design/system.md` and `interface-design`.
12. **R08.** Discovery lookup: `read`, `grep`, `find`, `ls`, `codegraph` tools, shell `rg grep find ls
    cat head tail git grep`; not `odd/` or `bcdd/` reads or failed calls. More than 3 or 40,000 bytes
    per request gives one notice; organic stops counting once declared.
13. **R12.** One notice at `min(150,000, 15% of window)`, re-armed after the usage falls below; it also
    admits an organic Routine writer.
14. **R45.** Reads the marker at load, no event. Every wave 2 guard has `guards.<ID>`; R45 included.
15. **Status paragraph.** `rules/status.md` now names only the question tool as not built (verifier and
    reviewer exist as agents).

Alternatives considered and not chosen: RPC mode for children; the task in the argument list; a queue
for a third worker; prompts for the model per task; pruning run records; a wall-clock cap.

## D43. Installer: setup on the first run, open points of its build specification

Date: 2026-11-28. Status: decided by Opus, pending owner review. Under D39, each point takes the
recommended option. Specification: `docs/build/installer/01-setup.md`.

1. **Record.** `<home>/qbit-setup.json` with `version`, `node`, `pi`, `at`. A missing or unreadable
   file means first run. Setup does not re-run on a version change; only `qbit setup` repeats it.
2. **Explicit command.** `qbit setup` or `qbit --setup`, only as the sole argument; always runs,
   prints to stdout, starts no model, exits 1 when a required check is missing. No `doctor` (D25
   postpones diagnosing).
3. **Required, never blocking.** Pi, Node and git are required and reported; a missing one never
   stops the launcher (the spawn error already says Pi is missing). The record is written only when
   Pi was found, so setup repeats until then.
4. **Versions.** Tested Pi versions: `["1.6.0"]`; another version is a warning, not a block (D4).
   Node: major 22 or higher (`engines`).
5. **Output.** At most 12 lines; first run on stderr, then the launch goes on; the second run is silent.
6. **Optional tools.** Engram (`QBIT_ENGRAM_BIN` or PATH) and qbit-vault (PATH) are reported present
   or missing with what each enables; never installed, never a failure.
7. **Packaging.** `files` is `bin`, `extensions`, `rules`, `skills`; the Pi peer dependency is
   optional so `npm install -g github:qbitdevz/qbit-ai` does not install a second Pi; no runtime
   `node_modules`.

Alternatives considered and not chosen: re-running setup on every version change; a `doctor`
command now; blocking the launch when a check fails; a marker inside `AGENTS.md`; bundling the
optional tools.

## D44. Wave 3: open points of its build specification

Date: 2026-11-28. Status: decided by Opus, pending owner review. Under D39, each point takes the
recommended option; D19 fixed the wave (R21, R35, A06, A09) and the design rows fixed what each does.
Specification: `docs/build/wave3/01-wave3.md`.

1. **What a test file is (R21).** A path segment `test`, `tests`, `__tests__`, `e2e` or `spec`, or a name with
   `.test.`, `.spec.`, ending `_test.<ext>` or starting `test_`. The lint reads only the text being written
   (`content`, `newText`, `new_string`, `edits[].newText`).
2. **Literal commit id.** A `git` line with a history subcommand and a 7 to 40 hex token that has a digit and a letter
   (or is 40 long). Refs (`HEAD~1`, branch, tag) are allowed.
3. **TMPDIR in the worktree.** Only `TMPDIR`; the value counts as inside when it is `.`, relative, `$PWD`, `process.cwd()`,
   `__dirname`, a root variable or an absolute path under the project root. `os.tmpdir()`, `mkdtemp`, `/tmp`, `../` and
   a bare JS variable are allowed.
4. **R21 scope and order.** Workers too (they write tests). Registered after A14 and before A04, so a missing
   declaration is reported first and the wave 2 order test (A04 fourth from the end) still holds.
5. **R35 reads the Log.** A review result is a Log line with `reviewed:` and text other than `not run`, `none`, `n/a`,
   `pending`, `skipped`; it covers the S# and RN written after `reviewed:` (none written: everything). A client-change
   line touches what follows `touches` (none: everything). A result is void when a client-change line after it in the Log
   touches what it covers: position, not date, because the Log is append-only and a date has no time. Level is the higher
   of the declaration and the task file header. It fires at the first `agent_before_settle` of a run that wrote files, not
   only at the final close, once per task file and client-change count in a session (an unconditional
   `continue: true` would loop). `review: "on" | "off"` is read from the home `settings.json`, `on` by default
   (D12.6); no code read that key before.
6. **Same continuation as memory.** R35's entry is appended to `event.entries`; `qbit-memory.ts` now loads before
   `qbit-guards.ts` in `package.json`, so A07's notice comes first and R35's second, in one continuation, as the
   design proposed. The notice goes to the agent (`display: false`), which folds it into the Review block.
7. **The A06 shape.** `qbit_ask` takes `question`, 2 or 3 `options` (`label`, `consequence`), `recommendation` (a label),
   `reason`, optional `cutoff`. Every field is one line with a length cap, so a question fits the 5 lines of A10.
8. **Ask: UI and caps.** `ctx.ui.select` for the choices plus an `Other` choice that opens `ctx.ui.input`; no
   `ctx.ui.confirm`, since a select is already an explicit choice. A dismissed dialog tells the model not to assume an
   answer. A10 caps are enforced: 3 questions per assistant message, 2 question messages per feature (the declared task
   file, else the request); `cutoff: true` is exempt. Without an interface the tool refuses and tells the model to
   ask in text in the same shape.
9. **Switches.** `guards.R21` and `guards.R35` exist (every code rule with a check has one). A06 and A09 have none:
   switching off the marking of notices would remove what tells the user's words from the harness's (R42), and
   a switch for the question tool has nothing to protect.
10. **Marking (A09).** One prefix constant, `[qbit-ai harness notice - not from the user]`. The runner marks every text it
    appends to a result when `markNotices` is on (`qbit-guards.ts` turns it on); it is off by default so the wave 1 and
    2 tests keep their texts. Memory's notices use the same prefix (aligned on 2026-11-28).
11. **Status paragraph.** `rules/status.md` is emptied: the question tool was the last piece it named, and an empty
    file appends nothing by design.

Alternatives considered and not chosen: marking inside every guard (rewrites wave 1 and 2 tests and texts); a `context`
event rewrite of every message (changes the request on each call, risks the cache prefix); a confirm after every
answer; R35 only when every T line is done (the model may never mark them); a date comparison for R35 (a date has no
time); a git-history lint on `bash` content (not seen, as the design says).

## D45. qbit-ai becomes a complete product, leveraging gentle-shell and gentle-ai

Date: 2026-11-28. Status: decided by the owner. Asked whether qbit-ai has "todo como gentle-ai? una
tui con identidad propia, todos los comandos, las instaciones one command, actualizaciones
automaticas", the owner said verbatim: "no voy a probar nada hasta que no este completo" and "todo
lo que puedas sumar de gentle-ai y que yo no te haya dicho o me he dado cuenta. pero preguntame y
explicame de manera sencilla. te dije bien claro que quiero hacer un producto mejorado
apalancandome de gentle-shell y gentle-ai que estan bastante maduros".

- **Scope.** Everything, in order: core first, extras last. Reference: gentle-ai v5.1.0 and
  gentle-shell (gentle-pi) v5.1.0, both 2026-11-27, both MIT.
  1. Product core: one-command install (brings Node and Pi when missing), `qbit upgrade` and
     `qbit update` with channels, `qbit doctor`, `qbit uninstall`, config backups, bundled tools
     (Context7, CodeGraph).
  2. TUI with the qbitdev identity: banner, theme, status bar, changes and tasks panel, live
     worker view, usage and cost, background jobs, notices as cards.
  3. `/qbit:*` commands and control: palette, permission modes (Normal, Auto, YOLO), model profiles
     with fallbacks, prompt history and Vim, stats, messages between sessions.
  4. Own code review with lenses, BCDD (the business layer, part 5 of D2, and the D14 changes),
     design with a canvas.
  5. qbit-ai rules in other agents (Claude Code, Codex, OpenCode and more), personas.
  6. Extras last: desktop, Tower web, voice, music, sounds, own model provider.
- **How.** Port gentle-shell and gentle-ai MIT code with its notice, as D36 did, under qbit-ai's
  own name and identity. qbit-ai still does not depend on gentle-pi being installed (D3).
- **Identity.** The qbitdev brand: `D:/Proyectos/Propios/qbitdev-brand` (brand.md, tokens.json,
  logo, mascot bit0) and `D:/Proyectos/Propios/qbitdev/design/system.md`.
- **Supersedes** the "no bundled tools" part of D25 and the postponed installer parts of D2 and D11.

Alternatives considered and not chosen: writing everything from scratch; leaving desktop, Tower,
voice, music and sounds out.

## D48. Two products in two repositories: qbit-ai and qbit-shell

Date: 2026-11-28. Status: decided by the owner. The owner proposed verbatim: "si quieres y
recomiendas podemos hacer qbit-ai por un lado y qbit-shell por otro. separamos bien los productos.
asi logramos tener toda la ingenieria, harness, rules, skills y formas de como el agente tiene que
trabajar y por otro lado la shell.." and chose "Sí, dos productos en dos repos (recomendado)".

- **qbit-ai** (this repository): the engineering. Rules, skills, system prompt, guards, memory
  interface, delegation, review, behavior evals, and its own installer that puts the core into each
  agent (Pi, Claude Code, Codex, OpenCode), like gentle-ai.
- **qbit-shell** (github.com/qbitdevz/qbit-shell, public): the product on Pi, like gentle-shell. Its
  own Node and pinned Pi, one-command install, launcher, TUI with the qbitdev identity, commands,
  doctor, backups, update, uninstall, extras. It installs a pinned qbit-ai version.
- **Optional integrations offered by qbit-shell's installer**, at the owner's words "qbit-shell ya
  traeria integrado qbit-ai con la opcion de instalar qbit-vault para secretos y el sistema de
  memoria que estoy armando que es qbit-jay": qbit-vault (secrets) and qbit-jay (memory), each
  optional. Until qbit-jay is ready, memory uses Engram behind the existing save/search interface
  (D33); when qbit-jay is ready the implementation is swapped and the installer offers qbit-jay
  ("Engram por ahora, después qbit-jay (recomendado)"). qbit-ai itself names neither tool in its
  rules: they are integrations, not part of the core.
- qbit-ai never depends on qbit-shell. A change that needs both ships qbit-ai first, then qbit-shell
  raises its pin.
- The held branches move to qbit-shell after the product document is approved: `feat/p1-install`
  (D46, install scripts) and `feat/p1-commands` (D47, doctor, backup, update, upgrade). Their D46
  and D47 entries live on those branches, not on main yet.

Alternatives considered and not chosen: one repository with two packages; a single product.

## D49. Answers to the open points of the product document

Date: 2026-11-28. Status: decided by the owner, one by one, on `docs/product/product.md` section 10
(numbering after D48). The owner then approved the document with these answers and the methodology
inventory (`docs/product/methodologies.md`): "Sí, aprobado, arrancá la fase 0".

1. Product surface (TUI, commands) starts when qbit-shell has its own Pi (Phase 1 exits), then runs
   in parallel.
2. Install commands live in qbit-shell's GitHub Releases.
3. qbit-shell brings its own private Node.
4. Method: "ODD, TDD, RDD obligatorios e incluidos en el nucleo. BCDD opcional." Also in the core,
   mandatory: independent verification by risk and small reviewable work-unit commits. The owner
   added: "vuelvo a hacer hincapie de incluir las metodologias que hoy tiene gentle-ai, mejorarlas y
   optimizarlas" - every gentle-ai methodology enters the core, improved; the inventory is shown to
   the owner before building.
5. The owner's Working Agreement and Tec5 rules: no pack; "Nada, las pegás a mano si las querés".
6. Other agents: Claude Code, Codex and OpenCode at the same time ("Los tres a la vez").
7. One `qbit update` command (with `--check` and `--rollback`); it announces a new version and never
   installs by itself.
8. No telemetry; Pi's install telemetry switched off by default.
9. Real-model evals run by hand before each release, with the owner's subscription, five runs per
   case.
10. Providers: three tested paths (an API-key provider, a local model, the Claude bridge); the rest
    "works if Pi works", stated plainly.
11. Trust: SHA-256 checksums and GitHub's free build provenance; no paid signing.
12. Both repositories public and MIT.
13. qbit-shell pins an exact tested Pi per release; a weekly CI job tries the newest Pi and reports.

## D50. Phase 0a: open points of its build specification

Date: 2026-11-28. Status: decided by Opus, pending owner review. Under D39, each point takes the
recommended option. Specification: `docs/build/phase0/01-phase0.md`; measurements:
`docs/product/context-budget.md`.

1. **Node versions in CI.** 22, 24 and 26, on Linux, macOS and Windows (nine free jobs): 22 is the
   lowest `engines` allows, 24 and 26 are the two current long-term-support lines (nodejs.org,
   2026-11-28). Not chosen: 22 and 24 only (the owner's machine runs 26).
2. **When CI runs.** On pushes to `main` and on every pull request, not on every branch push, so a
   branch with a pull request is not tested twice. A newer run of the same ref cancels the older.
3. **Actions pinned by SHA.** `actions/checkout` v7.0.1 and `actions/setup-node` v7.1.0 by commit,
   the tag in a comment. They go stale; the owner or a worker bumps them at each release (no
   Dependabot yet: it adds noise before there is a release flow). The workflow's condition: the
   repository stays public and uses standard runners only, or the minutes are no longer free.
4. **Ceilings are bytes, not tokens.** Each layer qbit-ai controls has a byte ceiling at measured
   plus 10% (the core keeps 6,000). Tokens stay an estimate because bytes / 4 undercounted qbit-ai's
   text by about 1.5 times on Haiku 5.5 (one run). Not chosen: a token ceiling, which would need a
   tokenizer per model.
5. **Ceilings fall with the text.** A ceiling more than 15% (plus 10 bytes) above its text fails, so
   Phase 4's shortening has to lower the numbers in the same commit. Not chosen: ceilings that only
   ever rise by hand.
6. **The core as injected can pass 6,000 bytes.** The `{R}` and `{P}` placeholders become absolute
   paths: 5,965 bytes in the file, 6,149 in the measured session. Recommended: keep the S3 test on
   the file now; in Phase 4 the generated core uses short placeholders and a test renders it with a
   long reference path. Not chosen: raising 6,000 now.
7. **Duplication lint thresholds.** Repeated normalized sentence of 6 words or more, word-set
   similarity of 0.8 or more on units of 8 words or more, and a 12-word run shared by two sources
   (product.md 4.3). It found two repeats between the core and tool descriptions (`qbit_ask`,
   `qbit_remember`); both were fixed by shortening the descriptions, so the allow-list starts empty.
   A looser look (5 and 8 words) finds one more phrase, "one test per existing command that shares
   the changed code" in `core.md` and `test.md`, left for Phase 4's rule records.
8. **Two tool descriptions changed behavior text.** `qbit_ask` lost its rule list and the sentence
   "Technical choices are yours"; `qbit_remember` lost the rule detail and points at A07. The rule
   is still in the core. No behavior eval has run on the new text; the Phase 4 evals (product.md
   7.2) are where that is checked. Not chosen: leaving the repeats on the allow-list.
9. **Scripted provider: the spike worked.** Pi ran a full session, with qbit-ai loaded, against a
   local OpenAI-compatible server declared in `models.json`; the model's scripted `write` call was
   blocked by the declaration guard and the next request carried that result. Recommended home for
   the one copy: qbit-ai (a small server and a runner, built as its own piece after Phase 0a),
   because qbit-shell already depends on qbit-ai and never the reverse. CI for it needs the
   pinned Pi installed on the runner. Not chosen: a separate package; an in-process `streamSimple`
   provider (kept as the fallback in the build spec).
10. **First tag.** Not created here. Recommended: the owner or the controller tags `v0.1.0` on
    `main` after CI is green on the three systems, since the shell pins a tag.

Alternatives considered and not chosen: also running CI on `windows-11-arm` or `macos-15-intel`;
a nightly CI schedule now (the weekly newest-Pi check belongs to the scripted-provider piece);
caching `npm` (the package has no dependencies).

## D51. Phase 4 open points

Date: 2026-11-28. Status: decided by the owner on `docs/build/phase4/00-plan.md` section 10. The
technical choices marked "decided by Opus, pending owner review" in the phase 4 unit documents stay
pending the owner's review.

1. Code review with lenses runs only on high-risk changes, offered with one yes/no per change.
2. The BCDD module ships the owner's `bcdd` skill with the three D14 changes, after the owner reads it.
3. qbit-ai ships a qbitdev persona ("Una persona qbitdev dentro de qbit-ai"; the recommendation was
   none). It stays optional; unit 13 defines its default and budget.
4. Behavior evals: each unit runs its own cases on the small model; a release runs the gate cases
   on both models.
5. The task document is mirrored in memory, with a switch to turn it off.

Also: qbit-shell Phase 1 skeleton merged and CI green on three systems (run 46159379240); open
items: workers still call a global `pi` (qbit-ai runner) and the scripted-provider session.

## D52. Phase 4 unit 4 owner decisions: declined assumptions and the core size

Date: 2026-11-28. Status: decided by the owner after unit 4's evals (ASK-2 failed because a declined
technical assumption sent the model to ask the user).

1. A declined assumption: "Que pregunte solo si era algo tuyo". If the declined assumption was
   technical (how to do it), the agent picks another option and goes on; if it was about the business
   or the scope (what to do), it asks the user. Narrows D37's refusal text; D37 itself stays (an
   assumption still waits for the user).
2. Core size: "Aceptar el tamaño de hoy y fijar el tope ahí". The unit 4 ledger row assumed 779 bytes
   for the A10 block list (it is 399), so the core fell 61 bytes, not 730. The ceilings are fixed at
   today's measure; the target is revisited with the behavior evals, not by blind cuts.

## Process

The owner asked to go slowly and define every part of the ecosystem before designing any of them.
Parts are defined one at a time, each closed by an entry in this file.
