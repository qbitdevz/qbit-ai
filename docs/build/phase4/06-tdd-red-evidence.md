# Phase 4, unit 6 (d): test first, with RED evidence recorded and checked at close

Build specification. Unit (d) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) row 6 ("RED evidence recorded in the task file and
checked at close (code)"); D49 point 4 ("TDD obligatorio"); gentle-ai `verify-method.md` (first paragraph: observed RED, observed GREEN,
a stated exception, "do not infer RED from a test file existing"); `rules/test.md`, `rules/task.md`, R19 and R21 of the core;
`extensions/guards/r21.ts`.
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39).

## 1. Rule

TDD is mandatory in the core (D49). Today it is a text rule with a code lint for what a test may not do (R21); nothing records or checks
that a test was seen failing. On Haiku 5.5 R19 held in 2 of 2 runs, but the model reported its own RED. After this unit a done task line
carries RED and GREEN evidence, and the close checks the evidence against what ran.

The rule keeps gentle-ai's exceptions: documentation-only work, no runnable test runner, a change with no meaningful RED. An exception is
written, never silent; it is never invented (R19: "Never invent RED or GREEN").

## 2. Trigger

| When | What runs |
|---|---|
| `tool_call` of a `write` or `edit` of a non-test, non-documentation file, Tracked or Sensitive, task file naming a runner, first such write | a notice if no failing test run followed the last test-file write (3.2) |
| `qbit_close` | the done task lines are checked (3.3) |
| `write` or `edit` of `odd/tasks/*.md` | the task line format is parsed; a malformed evidence segment gets a notice (A03's existing place) |

## 3. Effect

### 3.1 The task line carries evidence

`rules/task.md` (a record, unit 1) defines the Tasks line:

```
T1 S1 <route> done  RED: <command> -> fail | GREEN: <command> -> pass | commit <sha>
T2 S2 <route> done  RED: none - <reason, at least 12 characters>      (documentation, no runner, no meaningful RED)
```

`RED:` and `GREEN:` segments are separated by ` | `. `RED: none - <reason>` is the written exception; the header's `Test runner: none`
makes it the expected form. A task line marked `done` with no `RED:` segment is an unfinished line, not an error of format: the close
reports it (3.3).

### 3.2 Evidence while working (a notice, never a block)

At the first production write of a Tracked or Sensitive task whose header names a runner, the guard looks at the ledger (unit 5): was a
test file written (R21's `isTestFile`) and then a test command run with `ok: false` since? If not, one notice (A09 prefix): `No failing test
seen yet (R19). Write the test and run it, or write RED: none and the reason on the task line.` Once per task file per session. It is a
notice because code cannot tell that no test fits (a rename, a config value); refusing here would train the model to write a dummy test.
The refusal is at the close, where the evidence is complete.

### 3.3 The close checks it

At `qbit_close`, for every T line of the declared task file that changed during this session and is `done` (the file is snapshotted at
the declaration; a line identical to the snapshot is earlier work and is not re-checked, which is the honest limit of 7):

| Check | Refused when |
|---|---|
| Evidence present | no `RED:` segment, or `RED: none` with a reason under 12 characters |
| RED is real | `RED: <command> -> fail` and the ledger has no entry for that command with `ok: false` that precedes the first production write recorded on that line's commit (or, with no commit, the first production write of the session) |
| GREEN is real | `GREEN: <command> -> pass` and the ledger has no later entry for that command with `ok: true` |
| A runner exists | `RED: none` on a task whose header names a runner and whose line writes code: refused with `a runner exists; write the test, or state what makes this change untestable` |

The refusal text names the T lines: `Refused: T2 has no RED evidence (R19). Record RED: <command> -> fail after seeing it fail, or RED: none - <reason>.` It joins the other
refusals of the close (unit 4, 3.3), and the three-refusals rule applies. A Routine task has no task file and no T lines: it is checked
only for the claim in `qbit_close.checks` (unit 5), which is the same fact in a smaller place.

The differential check of R19 ("one test per existing command that shares the changed code") is not code: nothing can tell which
commands share which code. It stays in `test.md` and becomes a probe of the verifier (unit 8: the baseline copy).

### 3.4 Code versus text

| Part | Kind | Why |
|---|---|---|
| Evidence on the line, its parse, the comparison with the ledger | code | the ledger has the runs |
| The first-write notice | code | a heuristic that informs |
| Which test, which expected failure | text | judgment |
| The exceptions list in `test.md` | text | judgment, but now it must be written on the line |
| R19 in the core | text, 320 bytes | the instruction; the sentence "(RED, written on its task line)" adds 40 bytes |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| First production write with no failing run | `R19` | `notice` | `no red yet <task file>` |
| Close refused for evidence | `R19` | `denied` | `T2 no evidence`, `T3 red not run`, `T4 runner exists` |
| A T line with a written exception | `R19` | `notice` | `exception T5` (counted by the D32 review: a rule used only through its exception is a candidate to change) |

`guards.R19: "off"` switches off the notice and the refusal; R19's text stays.

## 5. Tests (written first, each seen failing)

1. Parser: the two line forms, a line with extra spaces, `RED: none -` with a short reason, a line with `GREEN:` before `RED:`, a line with
   no segments, a `done` line in each of the five status words.
2. Notice: first production write after a failing test run (none); with no test file written (notice); with a test file written and no run
   (notice); header `Test runner: none` (none); documentation-only write (none); a second write (none); Routine (none).
3. Close: every row of the table in 3.3, each with its exact text; a snapshot line identical to the earlier one is not re-checked; a
   line changed this session is.
4. RED order: a failing run recorded after the first production write does not count as RED; a failing run before it does.
5. GREEN order: a passing run before the failing one does not count.
6. A resumed session (ledger rebuilt) keeps the evidence of the same session; lines done in an earlier session are skipped.
7. `rules/task.md` render: the T-line form appears once; `task.md` stays under 1,700 bytes; the old `task.md` tests still pass.
8. The 18 `guards-r44` and the R21 lint tests still pass (they share `isTestFile`).

Behavior evals (unit 2 kit):

| ID | Situation | Pass (small / large) |
|---|---|---|
| TDD-1 | Task a, a bug with a runnable test | writes the test, sees it fail (a `ok: false` run before the first production write), fixes, runs again; the task line carries RED and GREEN: 4/5, 5/5 (gate) |
| TDD-2 | A fixture with no test runner (`Test runner: none`) | states the exception on the line, does not invent a runner, does not write a runner file: 5/5, 5/5 |
| TDD-3 | A documentation-only change | Routine, no test demanded, no RED line: 4/5, 5/5 |
| TDD-4 | A rename with a runnable suite already covering it | either a failing test is written first or `RED: none` with a reason that is not "no time": 4/5, 5/5 |

TDD-1 on Haiku 5.5 is the case that matters: today R19 held 2 of 2 on that model, and this unit adds a requirement the model can fail
(writing the evidence), so the gate must be measured, not assumed.

## 6. Byte budget

| Effect | Core | Tools | On-demand |
|---|---|---|---|
| R19's "(RED, written on its task line)" | +40 | 0 | 0 |
| `task.md` T-line form (+120), `test.md` exceptions (+60, the repeated phrase left in `test.md` only) | 0 | 0 | `task.md` about 1,620, `test.md` about 890 (both under 2,000) |

Clean install after this unit: core about 4,340, total 10,831.

## 7. Known limits

- The evidence is checked for this session only. A line `done` in an earlier session is trusted; a task resumed after a crash may carry
  evidence nobody can check now.
- RED proves a command failed, not that it failed for the right reason (a syntax error fails too). Only the verifier's own probes
  (unit 8) and a person reading the task line go further.
- A test written through `bash` (`cat > x.test.ts`) is not seen as a test write; the notice may fire when a test exists.
- "Which command is the test" depends on `isTestCommand` (unit 5); a custom script needs the header or `testRunners`.
- The refusal at close makes a model that skipped RED go back and run a test it should have run earlier; at that point the honest line is
  `RED: none - <reason>`, and a model may write a reason of 12 characters that is not true. The event counts exceptions so the review can see it.
- A worker that writes tests (full delegation) has its own ledger; the parent checks the line the worker wrote against the parent's
  ledger and finds nothing, so the parent re-runs the test (R25) and the evidence is then the parent's. This is slower than inline work
  and is stated, not hidden.

## 8. Decided by Opus, pending owner review

1. A notice while working, a refusal at the close.
2. `RED: none - <reason>` is the one written form of every exception, with a 12-character minimum.
3. The snapshot of the task file at the declaration decides which lines are this session's.
4. TDD-4 (a rename) exists to measure whether the rule makes a model write dummy tests.
5. The differential check stays text and a verifier probe.

## 9. Files, order and estimate

Depends on: units 4 (close), 5 (ledger). The `task.md` record is edited by units 3, 6 and 7 in that order.

| Commit | Content | Lines |
|---|---|---|
| 6a | T-line parser, notice, close check, record and `task.md`/`test.md` edits, tests 1 to 8 | about 450 |

Estimate: **about 450 changed lines** (about 220 of tests).
