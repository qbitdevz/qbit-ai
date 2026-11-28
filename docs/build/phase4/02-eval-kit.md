# Phase 4, unit 2 (m): the behavior eval kit, and the eval of the two shortened tool descriptions

Build specification. Unit (m) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: D50 point 8 ("no behavior eval has run on the new text"); D49 points 9 and 10; product.md 7.2 and 4.5 N2;
methodologies.md "Tests check prompt bytes, not model behavior" (gentle-ai weakness 4); `trials/` (kit, fixture, `tasks.md`,
`results.md` findings 15 to 19).
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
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
