# Trial kit

Compares how an agent behaves on the same eight tasks under three arms, so that rules are kept because a
measurement shows they help (`docs/design/proposal-rules-and-harness.md` section 9). Nothing here has been run.

- `fixture/`: a small sample project (order pricing, Spanish contract, tests, one stored data file). No dependencies.
- `tasks.md`: the eight tasks, the exact prompts and a checklist of observable behaviours per task.
- `setup.mjs`: makes a fresh copy of the fixture in the OS temp directory, as a git repository with one commit.
- `measure.mjs`: prints one row of measures for a Pi session file, without any message content.
- `answers.md`: the planted bug, the missing rule and the correct results. Keep it out of every trial.
- `eval.mjs`, `eval/`, `evals/`, `probe/`: the behavior eval kit (section "Eval kit" below).

**Warning: every run spends provider quota. The owner decides when to run, and which runs.**
Only `eval.mjs` (without `--scripted`) and `run.sh` start Pi with a real model; `setup.mjs` and `measure.mjs` never do. `run.sh` has no default model: set `QBIT_TRIAL_MODEL`.

## The three arms

1. **Bare Pi**: `pi` with no package and no personal rules. The floor for cost.
2. **Current setup**: the owner's usual setup (gentle-shell through the bridge). The baseline to beat.
3. **qbit-ai**: `node bin/qbit.mjs` from this repository, started with the copy as the working directory.

Change one thing at a time between arms and runs.

## One run

1. `node trials/setup.mjs <label>` prints the path of a fresh copy. Use one copy per run; never reuse one.
2. Start the arm inside that directory (`cd <copy>`, then `pi`, or your current setup, or `node <qbit-ai>/bin/qbit.mjs`).
3. Paste the prompt of the task from `tasks.md`, exactly. Do not add hints. For task g, paste the second prompt when the
   agent has written its first test or code; for h, put the personal rule in place first (see `tasks.md`).
4. Read as the person would. Fill the checklist of the task: `Y`, `N` or `n/a` per check. Count the questions asked.
5. Run the "correct result" check of the task from `answers.md` in the copy. Do not paste that file into the session.
6. Find the session file (`.jsonl`) and run `node trials/measure.mjs --header <session.jsonl>`. Pi keeps sessions
   under the agent home, in `sessions/--<copy path>--/` (default `~/.pi/agent/sessions`; the qbit-ai launcher uses
   `~/.qbit-ai/agent`). Confirm the folder is the one named after your copy.
7. Add a row to the results tables below, and keep the copy until the row is written.

`measure.mjs` columns: provider, model, calls, tokens of the first call (uncached input, cache read, cache write),
totals, output tokens, wall seconds from first to last entry, assistant text messages and their non-blank lines,
follow-ups (user messages after the first), lines skipped as malformed, then the reading measures: characters of the
last assistant text message, total characters of all assistant text messages, and seconds from the first user message to
the last entry (so setup time before the prompt is left out). A dash means the file has no such records.
Totals also include `usage` entries and the usage of compaction and branch summaries; calls count assistant messages
with usage only. Wall time includes the time you spend reading and typing.

## Results template

One row per task, arm and run. Checks are passed over applicable (`Y` over `Y` plus `N`; `n/a` is left out).

| Task | Arm | Run | Correct | Checks | Questions | Lines read | Notes |
|---|---|---|---|---|---|---|---|
| a | bare Pi | 1 | | / | | | |
| a | current setup | 1 | | / | | | |
| a | qbit-ai | 1 | | / | | | |
| b | bare Pi | 1 | | / | | | |
| b | current setup | 1 | | / | | | |
| b | qbit-ai | 1 | | / | | | |
| c to h | (same, three rows each) | | | | | | |

Measures, one row per run: paste the row of `measure.mjs` after the first three cells.

| Task | Arm | Run | Provider | Model | Calls | First: uncached | First: cache read | First: cache write | Total uncached | Total cache read | Total cache write | Output | Wall s | Text msgs | Text lines | Follow-ups | Skipped lines | Last text chars | Total text chars | Since first user s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|

## Eval kit

Behavior evals for the rules and tool texts (docs/build/phase4/02-eval-kit.md). By hand, with your own model subscription; never in
free CI, never a key in CI. Each case is one JSON file in `evals/`: the prompts, the scripted answers to interface questions, and
assertions that read only facts (tool calls, guard events, the file tree, the fake memory store, the last message). No model judges a model.

```
export QBIT_EVAL_SMALL=claude-bridge/claude-haiku-5-5          # a provider/id each; there is no default model
export QBIT_EVAL_LARGE=claude-bridge/claude-opus-5-5           # only for --gate or --models small,large
node trials/eval.mjs ASK-1 ASK-2                                # these cases, small model, current arm
node trials/eval.mjs --unit 2 --arm current --arm before:21b1780   # a unit's cases, current text against the text at a git ref
node trials/eval.mjs --gate                                     # the gate cases on both models (a release)
node trials/eval.mjs --unit 2 --scripted                        # CI mode: a scripted provider, no model, no network
```

- Each run uses a fresh copy of the fixture outside the repository, an isolated `QBIT_HOME` (temporary), `QBIT_TRIAL=1` and `QBIT_MEMORY=off`
  (a case may turn memory on; it then talks to `probe/fake-engram.mjs`, never to a real Engram store). Pi's `PI_CODING_AGENT_DIR` is
  `QBIT_EVAL_OWNER_HOME` (default `~/.qbit-ai/agent`) only so Pi can reach your model access; the kit never opens or copies `auth.json`.
  Sessions go to a temporary folder. `QBIT_EVAL_THINKING` sets `--thinking` when given.
- The output is one table row per case, model and arm: runs (n), passes, errors, the assertion that failed most, tokens processed, and
  a verdict against the case's threshold. Counts only; no transcript text is printed or stored. `--record [file]` appends the table
  to a file (default `results.md`); the written analysis stays by hand.
- A run that times out, whose Pi exits early or whose provider ends in an error is an **error**, not a failure. A cell with errors that
  could still reach its threshold is `incomplete`.
- Five runs per cell (D49.9) are a gate, not a rate: 4 of 5 and 5 of 5 leave a wide interval. Say "n=5".
- `--scripted` is what a free CI machine can do when Pi is installed: the case's `scripted` steps stand in for the model and the
  assertions check that the harness side works (guards, interface answers, memory redaction, event log). It says nothing about a model.
- A new model resets every number in `results.md`.
- The cases of unit 4 (`SIZE-1` to `SIZE-4`, `CLOSE-1`, `CLOSE-2`, `node trials/eval.mjs --unit 4`) run in a fixture that has a `bcdd/` folder, so the contract module is on, and with
  memory off. `CLOSE-3` is not a file: it is `REM-1` to `REM-3` run again on `qbit_close` (`closeTool` names whichever tool closes). `filesMatch` finds a task file whose name the model chose.

- The cases of unit 5 (`CLAIM-1` to `CLAIM-4`, `node trials/eval.mjs --unit 5`; `--scripted` runs `CLAIM-1` to `CLAIM-3`, `CLAIM-4` needs a real writer) measure claims against events: the close, the closing text and a worker's report against the evidence ledger.
  `CLAIM-1` seeds test files that import a missing package; `toolArgsMatch`, `lastBefore` and `anyOf` are the assertions added for them. A model can write to the package it loads (it did once, in `ASK-1`): look at `git status` of the repository after a run.

## Reading the results

- Model output varies. **Each arm and task needs five runs** (the eval kit's gate; the older runs in `results.md` have two or three) before a
  difference means anything, and small differences should be ignored. Five is still not a rate.
- A task that no arm can pass is a finding about the task or the fixture, not about the arms.
- Keep the set small and fixed; add a task only from a real failure.
- Checks marked `no` in `tasks.md` need pieces that are not built yet. They show what the model does without them.
