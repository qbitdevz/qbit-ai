# qbit-ai

A Pi package. Today it does one thing: it injects into Pi's system prompt, in this order, the always-loaded
core rules (`rules/core.md`), one working-mode paragraph (`rules/mode-*.md`) and a short status paragraph
(`rules/status.md`). The core points to on-demand files in `rules/` (`task.md`, `test.md`) that the model reads
when needed.

The status paragraph says which pieces the core names are not built yet (independent verifier, reviewer, memory,
question tool) and how to report their absence in one line. It is temporary: when `rules/status.md` is empty or
missing, nothing is appended, so deleting the file removes it with no code change.

Not built yet: tool-call guards, the subagent runner, the contract reader, memory. The core text
names some tools that do not exist yet.

## Try it

Requires Node 26 and a globally installed `pi`.

```sh
node bin/qbit.mjs            # starts pi with this package loaded for this run only
node bin/qbit.mjs -p "hi"    # arguments go to pi
```

The launcher sets `PI_CODING_AGENT_DIR` to qbit-ai's own home, `~/.qbit-ai/agent` (override with
`QBIT_HOME`), and creates it if missing. It never writes into `~/.pi/agent`. Sign in to your provider
inside that home.

## Personal rules

Put your own rules in `AGENTS.md` inside that home (`~/.qbit-ai/agent/AGENTS.md`). Pi loads it as a
user context file; qbit-ai never touches it. The core names its path as `{P}`.

## Modes

`QBIT_MODE=organic` (default) or `QBIT_MODE=full-delegation`. An unknown value falls back to
`organic` and is reported once. The core is identical in both; only one paragraph differs.

## Tests

```sh
npm test    # runs: node --test
```

Claude subscription bridges are not included; installing one is each user's own choice and responsibility.
