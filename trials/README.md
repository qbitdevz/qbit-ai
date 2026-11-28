# Trial kit

Compares how an agent behaves on the same eight tasks under three arms, so that rules are kept because a
measurement shows they help (`docs/design/proposal-rules-and-harness.md` section 9). Nothing here has been run.

- `fixture/`: a small sample project (order pricing, Spanish contract, tests, one stored data file). No dependencies.
- `tasks.md`: the eight tasks, the exact prompts and a checklist of observable behaviours per task.
- `setup.mjs`: makes a fresh copy of the fixture in the OS temp directory, as a git repository with one commit.
- `measure.mjs`: prints one row of measures for a Pi session file, without any message content.
- `answers.md`: the planted bug, the missing rule and the correct results. Keep it out of every trial.

**Warning: every run spends provider quota. The owner decides when to run, and which runs.**
Nothing in this kit starts Pi or a provider call.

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

## Reading the results

- Model output varies. **Each arm and task needs more than one run** (three at least) before a difference means
  anything, and small differences should be ignored.
- A task that no arm can pass is a finding about the task or the fixture, not about the arms.
- Keep the set small and fixed; add a task only from a real failure.
- Checks marked `no` in `tasks.md` need pieces that are not built yet. They show what the model does without them.
