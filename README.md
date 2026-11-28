# qbit-ai

A Pi package. At its base it injects into Pi's system prompt, in this order, the always-loaded
core rules (`rules/core.md`), one working-mode paragraph (`rules/mode-*.md`) and a short status paragraph
(`rules/status.md`). The core points to on-demand files in `rules/` (`task.md`, `test.md`) that the model reads
when needed.

The status paragraph says which pieces the core names are not built yet (independent verifier, reviewer,
question tool) and how to report their absence in one line. It is temporary: when `rules/status.md` is empty or
missing, nothing is appended, so deleting the file removes it with no code change.

Also shipped: the tool-call guards, the review, memory, the personal-layer import and the design skill. Not built yet: the subagent runner, the contract reader. The core text
names some tools that do not exist yet.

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

## Modes

`QBIT_MODE=organic` (default) or `QBIT_MODE=full-delegation`. An unknown value falls back to
`organic` and is reported once. The core is identical in both; only one paragraph differs.

## Tests

```sh
npm test    # runs: node --test
```

Claude subscription bridges are not included; installing one is each user's own choice and responsibility.
