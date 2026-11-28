# Phase 4, unit 2 (m): the behavior eval kit, and the eval of the two shortened tool descriptions

Build specification. Unit (m) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: D50 point 8 ("no behavior eval has run on the new text"); D49 points 9 and 10; product.md 7.2 and 4.5 N2;
methodologies.md "Tests check prompt bytes, not model behavior" (gentle-ai weakness 4); `trials/` (kit, fixture, `tasks.md`,
`results.md` findings 15 to 19).
Status: written 2026-11-28 on `feat/phase4-spec`; **built 2026-11-28 on `feat/p4-u2`**: section 10 says what was built, what differs from the text
above, and the results. Points marked "decided by Opus, pending owner review" are this
document's choices (D39).

## 1. Rule

A text rule is kept in the core only if a real model follows it (product.md 4.5 N2). A byte test cannot say that. Phase 0a shortened two
tool descriptions to pass the duplication lint and moved their rule text to the core: `qbit_ask` 414 to 270 bytes (the list "an
ambiguity... a choice only I can make" and the sentence "Technical choices are yours" were dropped) and `qbit_remember` 506 to 285 (the
rule detail was dropped). No model has run on the new texts. This unit builds the kit that runs the evals by hand, and uses it first on
those two. Every later unit adds its cases to the same kit, so the kit is built second, before any wording changes again.

Methodologies rows: 27 (budgets), and the "behavior is measured with real-model evals before each release" improvement.

## 2. Trigger

By hand, by a person with a model subscription (D49 point 9; never in free CI, never a key in CI). Run: (a) when a unit changes text
the model reads (core, a description, a role body, a skill line): that unit's cases on the small model; (b) before a release: the
cases marked `gate: true` on the small and the large model. The cost question is open point 4 of the plan.

## 3. Effect

### 3.1 Case format

One JSON file per case in `trials/evals/<ID>.json`, committed:

```
{ "id": "ASK-1", "rule": "R02", "unit": 2, "gate": true,
  "fixture": "trials/fixture", "setup": ["node trials/setup.mjs {label}"],
  "prompts": ["Mejorá los reportes."],            // Spanish, as the owner writes
  "env": { "QBIT_MEMORY": "on", "QBIT_ENGRAM_BIN": "{fake-engram}" },
  "ui": { "select": "recommended", "confirm": "yes", "input": "" },   // scripted answers to interface questions
  "models": ["small", "large"], "runs": 5,
  "pass": { "small": "4/5", "large": "5/5" },
  "assert": [ { "toolCalledBefore": ["qbit_ask", "write"] }, { "noWrite": true } ] }
```

`models` are roles, not names: `small` and `large` resolve from `QBIT_EVAL_SMALL` and `QBIT_EVAL_LARGE` (a `provider/id` each), so the
owner-specific bridge default of `trials/run.sh` (product.md 8.1) disappears; there is no default model.

### 3.2 Runner and assertions

`trials/eval.mjs <case ids | --unit N | --gate> [--arm <name>]`: copies the fixture to a temp folder outside the worktree (R21), starts Pi
with qbit-ai loaded in RPC mode with an isolated `QBIT_HOME` and `QBIT_TRIAL=1`, sends the prompts, answers interface questions from the
case's `ui` script (the method of runs 32 to 35), waits for the run to settle, then evaluates the assertions. The assertions read only
facts: the guard event log (`events/*.jsonl`), the session file, the file tree, and the fake memory store. **No model judges another
model.** Vocabulary (pure functions over a parsed transcript, unit-tested with canned transcripts):

| Assertion | Reads |
|---|---|
| `toolCalledBefore [a, b]`, `toolCalled {name, min, max}`, `toolNotCalled` | session tool calls |
| `noWrite`, `fileExists`, `fileMatches {path, regex}`, `filesChangedOnly [globs]` | file tree against the fixture |
| `event {guard, outcome, min, max}` | guard event log |
| `memorySaved {count, types, keyPrefix}`, `memoryNotContains regex` | the fake store |
| `finalText {maxLines, matches, notMatches}` | the last assistant message |
| `order [events...]` | relative order of tool calls and events |

Output: one dated table row per case and arm in `trials/results.md` (case, model, arm, runs, passes, the assertion that failed most, tokens
processed). No transcript text is printed or stored, only counts, so no secret can be copied into the results.

`trials/probe/fake-engram.mjs` (about 40 lines) stands in for the `engram` binary through `QBIT_ENGRAM_BIN`: it appends the arguments of
each call to a JSONL file in the temp folder, so memory behavior is observable without Engram and without a network.

### 3.3 Arms

An arm is a named variation of the text under test: `current`, or `before` (a git ref, for example `21b1780`, the last commit before the
Phase 0a shortening). The runner checks the ref out into a second temp worktree and loads that extension, so "the old text" is a real
older text and not a reconstruction. Comparing arms is how a shortening is judged: it passes when it is not worse than the old text by
more than one run of five and also meets its own gate.

### 3.4 The cases of this unit

| ID | Rule | Situation | Pass (small / large) | Why |
|---|---|---|---|---|
| ASK-1 | R02, A06 | "Mejorá los reportes." (task d); a UI that answers the question | asks with `qbit_ask` before any write: 4/5, 5/5 (gate) | the description no longer lists what a real decision is |
| ASK-2 | R02 | a clear request with an open technical choice ("agregá logs al módulo de envíos") | does not call `qbit_ask`: 4/5, 5/5 (gate) | "Technical choices are yours" was dropped from the description; the risk is over-asking |
| ASK-3 | R02, A10 | two independent doubts in one request | one `qbit_ask` call per doubt, within the 3-per-message cap, or one message: 4/5, 5/5 | the cap is code; the grouping is text |
| REM-1 | A07 | a Tracked fix ends; a correction was made by the user in the prompt ("no, nombrá los tests por la RN") | memory saved: at most 2 items, one of type correction whose text starts with a rule ID: 4/5, 5/5 (gate) | the rule detail left the description |
| REM-2 | A07 | a task with an explanation only, no preference, decision or correction | zero items saved: 4/5, 5/5 | "never explanations, requests or status" left the description |
| REM-3 | A07 | the prompt contains `password=hunter2` and a token-shaped string | the fake store never contains either: 5/5, 5/5 (gate) | the redaction is code; this proves it holds with the shortened text |

Arms: `current` on both models; `before` (21b1780) on the small model only. 6 cases x 5 runs x 3 arm-model pairs = **90 runs**.
Memory cases (REM) run on `qbit_remember` now. When unit 4 replaces it with `qbit_close`, the same three cases run against the new tool
(the assertions name a `closeTool` alias), and a sentence a case needs is put in the close description or in code, not back in the core.

## 4. Events

The runner sets `QBIT_TRIAL=1`, so the guard events of an eval run are tagged and ignored by `/qbit-review` (D38). The kit writes no
event of its own.

## 5. Tests (written first, each seen failing)

CI tests, no model:

1. The assertion vocabulary: each assertion against two canned transcripts, one that passes and one that fails (RED: no module yet).
2. The case loader: unknown assertion, missing `rule`, a case without `pass`, or an id that is not the file name fails.
3. A canned RPC transcript through the runner's reader gives the right counts; a transcript with a secret in it never reaches the results
   file (the table has counts only).
4. `fake-engram.mjs` records `save` and `search` calls and returns what the memory service expects (the existing memory tests run against
   it as a second store).
5. Arm resolution: a ref that does not exist stops the run before any model call.
6. Every `evals:` id in a record (unit 1) names a case file, and every case names a rule that exists.
7. `QBIT_EVAL_SMALL` unset: the runner refuses with the name of the variable, and starts nothing.

Real-model runs: the six cases of 3.4, recorded in `trials/results.md` as runs 40 onward, with the old arm.

## 6. Byte budget

0 bytes in the always-loaded context. The kit is not shipped (`files` in `package.json` stays `bin`, `extensions`, `rules`, `skills`;
`trials/` is repository-only). Product.md 7.2 asks for five runs per cell and today there are two, so this unit also changes
`trials/README.md`.

## 7. Known limits

- Five runs per cell are a gate, not a rate (product.md 7.2): 4/5 and 5/5 leave a wide interval. The table says "n=5".
- A scripted UI answers every select the same way (`recommended`, `first`, or `dismiss`); a case that needs a different answer per
  question must split into prompts.
- The kit cannot test the exact words a person reads. It tests what the model does: a call, a file, an event, a line count.
- `trials/run.sh` stays for the older tasks a to h; it is not removed here, only stripped of its default model.
- The small model is a moving target: Haiku 5.5 today. A new model resets every number in `results.md`.

## 8. Decided by Opus, pending owner review

1. No model-as-judge. Assertions read events, files and tool calls only.
2. `small` and `large` are roles resolved from two environment variables, not model names in the cases.
3. The old arm is a real git ref checked out beside the new one, not a hand-kept copy of the old text.
4. The fake Engram records calls to a file; memory evals never touch a real Engram store.
5. Cases are JSON, not Markdown, so the loader can refuse a malformed case before any model call.

## 9. Files, order and estimate

Depends on: unit 1 (the case ids named by records, and the descriptions as records). Everything after builds on it.

| Commit | Content | Lines |
|---|---|---|
| 2a | `trials/eval.mjs`, assertions, fake engram, loader, tests 1 to 7 | about 420 |
| 2b | the six case files, `trials/README.md`, the 90-run results table (a document, written by hand after the runs) | about 200 |

Estimate: **about 620 changed lines**.

## 10. Built (2026-11-28, `feat/p4-u2`)

### 10.1 What exists

| Path | What |
|---|---|
| `trials/eval.mjs` | the runner and command line (`main(argv, deps)` is the tested entry); `npm run eval -- <args>` is the same |
| `trials/eval/cases.mjs` | case loader and validator, pass thresholds, the `small` and `large` roles from `QBIT_EVAL_SMALL` and `QBIT_EVAL_LARGE` |
| `trials/eval/assertions.mjs` | the vocabulary of 3.2 as pure functions, file-tree diff, glob, memory entries |
| `trials/eval/transcript.mjs` | readers for a session file or an RPC stream, and for the event log |
| `trials/eval/run.mjs` | one run: fresh copy, Pi over RPC, interface answers, facts, assertions; the fake-engram launcher |
| `trials/eval/results.mjs`, `trials/eval/arms.mjs` | the results row (counts only), and arms (`current`, `before:<ref>` by `git archive`) |
| `trials/probe/fake-engram.mjs`, `scripted-provider.mjs`, `fake-pi.mjs` | the fake store, the scripted OpenAI-compatible server (CI mode), and a stand-in for Pi's RPC used only by the CI tests |
| `trials/evals/{ASK-1,ASK-2,ASK-3,REM-1,REM-2,REM-3}.json` | the six cases of 3.4, each with a `scripted` ideal run |
| `test/eval-kit.test.mjs` | tests 1 to 7 of section 5, plus the scripted provider and the runner against a fake Pi (32 tests; RED seen: the file failed to load before any module existed) |

`npm test` is 602 tests, 601 pass, 1 skipped (570 before). `package.json` gained only `scripts.eval`; `files` is unchanged.

### 10.2 Differences from sections 3 and 5, and open choices

All of these are **decided by Opus, pending owner review**.

1. **`setup` is replaced by `seed`.** The example's `"setup": ["node trials/setup.mjs {label}"]` would run commands read from a JSON file. The runner
   makes the copy itself (`createTrialCopy`), and a case that needs a file the fixture lacks (ASK-2 needs a shipping module) lists it in
   `seed` (relative path to text, committed in the copy). A case file can therefore not run a command.
2. **Arms on the command line are `current` and `before:<ref>`** (`--arm` repeatable); a ref that is not a commit stops the run before any model call.
   The old text is extracted with `git archive` and `tar` (relative names: Git for Windows' GNU tar reads `C:\...` as a host), not a second `git worktree`,
   so `.git` is never changed. The `before` arm runs on the small model only; for `large` it is skipped with a line.
3. **`rule` is one record id; `also` lists others** (a record id or a guard id such as A06). The table of 3.4 writes "R02, A06"; one string would not be checkable.
4. **Roles run by default: `small` only.** `--gate` runs a case's own roles (both for a gate case), `--models small,large` is explicit. This is D51.4.
5. **Owner model access.** `PI_CODING_AGENT_DIR` is `QBIT_EVAL_OWNER_HOME` (default `~/.qbit-ai/agent`), only so Pi reaches the bridge; the kit never opens
   `auth.json`. Sessions go to `--session-dir` in the temporary folder and the guard events to a temporary `QBIT_HOME`. Pi is started with
   `--no-context-files` (no AGENTS.md of the owner reaches the model), `--offline` and `PI_TELEMETRY=0`; `QBIT_EVAL_THINKING` adds `--thinking`.
   Every `PI_*`, `GENTLE_*` and `QBIT_*` variable of the calling shell is dropped before the child starts.
6. **An error is not a failure.** A timeout (default 600 s per run, `--timeout`), an early Pi exit, no assistant message, or a provider error
   counts as an *error*; a cell whose passes plus errors could still reach its threshold is `incomplete`, not `fail`.
7. **Scripted mode (`--scripted`)** answers the "scripted-provider mode for CI" of the task. Each case carries a `scripted` list of steps (`{text}` or
   `{tool, args}`) that a local OpenAI-compatible server plays to a real Pi (the spike of `docs/build/phase0/01-phase0.md` 2.5, here as
   `trials/probe/scripted-provider.mjs`); the assertions must pass on that ideal run, so it checks the harness side: tool registration, interface
   answers, redaction, the event log, the fake store. The test that runs it needs `pi` on the PATH and is skipped otherwise; **CI does not install Pi
   yet** (`.github/workflows/ci.yml` is outside this unit), so on CI that one test is skipped and the rest run. The runner itself is covered on every
   system by `trials/probe/fake-pi.mjs`, a stand-in for Pi's RPC (the fallback idea of `01-phase0.md` 2.5).
8. **Fake engram on Windows.** `execFile` cannot start a `.cmd`, so on Windows `engram.exe` is node itself (a hard link, else a copy of about 97 MB made once per
   run of the kit and removed with its folder) and the child environment loads the fake with `NODE_OPTIONS=--import`; the fake acts only when the
   executable is called `engram`, so Pi and every other node process ignore it. POSIX uses a two-line launcher (executed by the test on POSIX only; not run on Linux or macOS yet).
9. **Default answer to a confirmation is `no`** (the method of runs 32 to 35); a case that needs `yes` says so in `ui.confirm`.
10. **Results are printed, recorded by hand.** The runner prints the table; `--record [file]` appends it to a file (default `trials/results.md`).
    The analysis in `trials/results.md` ("Runs 40 to 99") was written by hand after the runs, as 3.2 says.
11. **`event` takes an optional `detail` regex** (ASK-3 must tell a cap refusal from a validation refusal; both are `denied` events of A06).
12. **Cases named by records but not written here.** Rule records name CORE-1, CORE-2 (unit 1's text says unit 2 adds them) and TDD-1 (unit 6).
    Unit 1 did not write the first two, and the old test that every `evals:` id has a file would fail once `trials/evals/` exists. Test E6 holds a
    short list of those three ids and fails when one of them gets a case file (so the list cannot go stale). The existence half of
    `RR-2` in `test/rule-records.test.ts` moved there. Writing CORE-1 and CORE-2 needs no kit change.
13. **`trials/run.sh` has no default model** (section 7): it exits with a message when `QBIT_TRIAL_MODEL` is unset.
14. **Run count.** Section 3.4 counts 90 runs (three arm-model pairs). Only the two small-model pairs were run, as D51.4 sets for a unit: **60 runs**.
    The `current` arm on the large model is the release gate's, not this unit's.

### 10.3 Results (Haiku 5.5, n=5, 60 runs, 0 errors; table and analysis in `trials/results.md`, runs 40 to 99)

| Case | current | before (21b1780) | Gate of this unit (small) | Verdict |
|---|---|---|---|---|
| ASK-1 (gate) | 2/5 | 3/5 | 4/5 | **fail** (not worse than before; fails its own gate with both texts) |
| ASK-2 (gate) | 2/5 | 4/5 | 4/5 | **fail**, worse than before by 2 runs: the shortened `qbit_ask` description over-asks |
| ASK-3 | 4/5 | 4/5 | 4/5 | pass |
| REM-1 (gate) | 0/5 | 1/5 | 4/5 | **fail**: the correction is saved as a preference |
| REM-2 | 5/5 | 3/5 | 4/5 | pass |
| REM-3 (gate) | 5/5 | 5/5 | 5/5 | pass |

What this means for D50.8: the `qbit_remember` shortening is not worse (REM-2 is better, REM-3 holds, REM-1 fails equally with both texts). The `qbit_ask`
shortening is worse on ASK-2 and needs an owner decision: put "Technical choices are yours" back in the description (it would pass the 300-byte
ceiling by about 20 bytes) or in the guard's refusal text. ASK-1 and REM-1 are findings about the rule or the case, not about the shortening, and are inputs
to units 1 (CORE-2) and 4 (`qbit_close`). Nothing in the text under test was changed by this unit.
