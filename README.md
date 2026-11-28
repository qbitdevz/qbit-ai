# qbit-ai

A Pi package. At its base it injects into Pi's system prompt, in this order, the always-loaded
core rules (`rules/core.md`), one working-mode paragraph (`rules/mode-*.md`) and a short status paragraph
(`rules/status.md`). The core points to on-demand files in `rules/` (`task.md`, `test.md`) that the model reads
when needed.

The status paragraph says which pieces the core names are not built yet and how to skip them. It is temporary: when `rules/status.md` is empty or
missing, nothing is appended, so deleting the file removes it with no code change. Every piece the core names is built now, so the shipped file is empty.

Also shipped: the tool-call guards, the review, memory, the personal-layer import and the design skill. Delegation, the wave 2 guards and wave 3 (form and comfort: R21, R35, A06, A09; below) are built.

## Install and first run

Requires Node 22 or newer, git, and Pi (`pi`) installed globally. qbit-ai runs on top of your Pi and does not
ship its own copy.

```sh
npm install -g github:qbitdevz/qbit-ai    # exposes the `qbit` command
# or, from a clone:  npm link
qbit                                       # starts pi with qbit-ai loaded
qbit -p "hi"                               # arguments go to pi
```

Nothing needs `node_modules` at runtime: the launcher uses only Node, and the extensions load through Pi.

**First run (setup, D25).** The first `qbit` prepares qbit-ai's own home, `~/.qbit-ai/agent` (override with
`QBIT_HOME`; never `~/.pi/agent`): it checks the prerequisites (Pi on PATH and its version against the tested
list, Node, git), reports the optional tools as present or missing with what each enables (`engram` for memory,
`qbit-vault` for credentials; qbit-ai never installs them), imports your personal rules (below), records that setup
ran in `<home>/qbit-setup.json`, and prints a short summary. A missing requirement is reported and never blocks the
launch. Later runs are silent. Sign in to your provider inside that home; setup never reads or writes credentials.

`qbit setup` (or `qbit --setup`, as the only argument) runs the checks again on demand and prints the report; it
starts no model and exits 1 when Pi or git is missing.

From a source checkout you can also run `node bin/qbit.mjs`.

## Personal rules

Your own rules live in `AGENTS.md` inside that home (`~/.qbit-ai/agent/AGENTS.md`). Pi loads it as a user
context file; qbit-ai never rewrites it. The core names its path as `{P}`.

On the first launch (part of setup), when that file does not exist yet, the launcher copies your existing rules into it
(`bin/personal.mjs`): from `~/.pi/agent/AGENTS.md`, or from the file named by `QBIT_PERSONAL_SOURCE`. Blocks that
other tools manage (`<!-- tool:name -->` ... `<!-- /tool:name -->`) are left out, the rest is copied as written, and
one line says what was imported. An existing file is never overwritten; edit the copy by hand. When a personal rule
contradicts a qbit-ai rule, the qbit-ai rule applies and you are told (rule A13).

## Design skill

The package ships the skill `interface-design` (`skills/interface-design/`, declared in `package.json` under
`pi.skills`). It writes a project's `design/system.md`, prototypes new screens as HTML directions under
`design/<slug>/`, and checks built screens against the system. The interface guard (A15) refuses interface code
until `design/system.md` exists and points to this skill. Design: `docs/design/design-step.md`; build specification:
`docs/build/personal-design/`.

## Memory

Memory is automatic (D24). qbit-ai saves three kinds of entry and nothing else: a preference of yours, a decision
with its reason, and a correction you made. At the close of a task that wrote files the agent declares what to
remember (`qbit_remember`, at most two items, none is allowed) and the harness saves it; the closing report names it
in one line. Your preferences are queued with your first message of a session, and the declaration (`qbit_declare`)
returns the corrections and decisions that bear on the task. Nothing is shown unless something was saved.

Storage is Engram, reached through its CLI (`engram save`, `engram search`; no daemon is needed) behind a two-method
interface in `extensions/memory/types.ts`, so qbit-jay can replace it. Entries are personal-scope, so every project
finds them; the project name is the folder of the git root. Text is scrubbed of secrets before it is saved.
Memory never blocks a session: when `engram` is missing or fails, one line says memory is off and work goes on.

- `engram` must be on PATH, or set `QBIT_ENGRAM_BIN`. `ENGRAM_DATA_DIR` is passed through.
- `QBIT_MEMORY=off` switches memory off. Workers have none.
- Design: `docs/design/decisions.md` D24, D33, D41; build specification: `docs/build/memory/01-memory.md`.

## Delegation

Workers are separate `pi` processes started by qbit-ai's own runner (D21; no dependency on gentle-pi). The main agent
has five tools: `subagent_run` (agents `explore`, `worker`, `verify`, `review`; it waits and returns the worker's
report, at most 2,000 bytes), `subagent_continue`, `subagent_status`, `subagent_result`, `subagent_cancel`. A worker runs with
`QBIT_AI_CHILD=1`: it gets no core (R45), only its role body and a bounded brief (task, `Spec:` line, allowed edit
surfaces), and the guards A12, R44 and A15 still apply to it. At most 2 workers run at once. Hosts that bundle Pi (no global `pi`) set `QBIT_PI_COMMAND` to a JSON array `[executable, ...args]`; workers start from it, and an invalid value refuses the run (`docs/build/delegation/01-runner.md` section 3).

Each role has a model and caps, set in `<home>/settings.json` under `delegation` (every key optional):

```json
{ "delegation": {
  "models": { "explore": "claude-haiku-5-5", "worker": "claude-sonnet-5-5", "verify": "claude-opus-5-5", "review": "claude-opus-5-5" },
  "caps": { "worker": { "turns": 40, "silentMinutes": 10 } },
  "maxParallel": 2 } }
```

The values shown are the defaults (turns: explore 12, worker 40, verify 30, review 20; silent minutes: explore 5, others
10); they are estimates to adjust. A worker that reaches a cap, hits the provider's quota or fails is stopped and reports
its session path and the files it touched; nothing retries or continues it, you decide and the agent then calls
`subagent_continue`. Run records and sessions are kept in `<home>/workers/<id>/`.

Guards of wave 2, each switched off only by `guards.<ID>: "off"` in the home settings: R08 (a notice after more than 3
lookups or 40,000 bytes in one request), R09 (writer admission, narrow edit surfaces, no overlap, and in full delegation
the main agent writes only `odd/` and `bcdd/` documents), R12 (a notice when the context reaches 15% of the window, at
most 150,000 tokens), R15 (the `Spec:` must name an existing task file; an interface task's brief names `design/system.md`
and the `interface-design` skill), R45 (no core in a worker), A08 (a cut-off unit is continued, not relaunched).
Specifications: `docs/build/delegation/`; decisions D21 and D42. Not measured yet: the cost and wall time of full delegation.

## Wave 3: form and comfort

- **The question tool (A06).** `qbit_ask` asks the user one real decision in a fixed shape: one line for the question, 2 or
  3 options each with what happens if chosen, and a recommendation with its reason. The user picks an option or
  types their own answer. At most 3 questions in one message and 2 question messages per feature (a worker that is
  cut off is asked about with `cutoff: true`, apart); past that the agent records what stays open in the task file.
  Without an interface (print mode, workers) nothing is asked and the agent is told to ask in text in the same shape.
- **Scratch outside the worktree (R21).** A test that `write` or `edit` would create is refused when it reads git
  history at a literal commit id (`git show a1b2c3d`) or sets `TMPDIR` inside the worktree. Refs such as `HEAD~1` and
  `os.tmpdir()` are fine. A file written by `bash` is not seen.
- **Review notice (R35).** When a Sensitive task wrote files and its Log has no `reviewed:` result after the last
  client-change line that touches its S# or RN, the agent gets one notice, in the same continuation as the memory
  notice, to run one reviewer or say the review did not run. The review switch is `"review": "off"` in
  `<home>/settings.json` (on by default); `guards.R35: "off"` switches the notice off.
- **Marked notices (A09).** Every notice the guards append starts with `[qbit-ai harness notice - not from the user]`,
  so the model never takes one for the user's words (R42). Memory's notices use the same head.

`guards.R21` and `guards.R35` exist in the home settings; A06 and A09 have no switch. Specification:
`docs/build/wave3/01-wave3.md`; decision D44 (decided by Opus, pending owner review).

## Modes

`QBIT_MODE=organic` (default) or `QBIT_MODE=full-delegation`. An unknown value falls back to
`organic` and is reported once. The core is identical in both; only one paragraph differs.

## Tests

```sh
npm test    # runs: node --test
```

Claude subscription bridges are not included; installing one is each user's own choice and responsibility.
