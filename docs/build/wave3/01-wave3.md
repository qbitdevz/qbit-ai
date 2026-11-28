# Wave 3: form and comfort (R21, R35, A06, A09)

Build specification. Built on the wave 1 foundation (`docs/build/wave1/00-foundation.md`: the guard contract, settings,
events, no-UI rule) and the wave 2 guards (`docs/build/delegation/02-wave2-guards.md`: the notice prefix, `GuardDef`).
Sources: D19 (wave 3 is "form and comfort"; no trial failed because of these four), D12.6 and D10 (one review switch),
D13, D24, D35; `rules-design.md` stage table (section 3), 4.1 rule 5 (client change), 4.6 rule 4 (R35), A10 caps
(section 9), the rule rows R21, R35, A06, A09 (section 7). Open points: D44 (decided by Opus, pending owner review).

Status: written 2026-11-28. Task: `odd/tasks/build-all.md` T4. Exempt from a requirement: internal technical, the
owner's own product (Working Agreement rule 2). Guard settings: `guards.R21` and `guards.R35` in the home settings
file (`GUARD_IDS` gains both). A06 and A09 have no `guards.<ID>` switch (D44.9). The review switch is `review: "on" | "off"`
in the home settings file, on by default (D12.6, D44.5).

## 1. Wiring

| Piece | Where | Pi API |
|---|---|---|
| R21 | `extensions/guards/r21.ts`, a `GuardDef` in `registry.ts` after A14 | `tool_call` (through the runner) |
| R35 | `extensions/guards/r35.ts` (pure), `settle` in `runner.ts`, wired in `qbit-guards.ts` | `agent_before_settle`: `entries`, `continue` |
| A06 | `extensions/guards/a06.ts` (logic and `registerAsk`), `extensions/qbit-ask.ts` (schema), listed in `package.json` | `registerTool`, `ctx.hasUI`, `ctx.ui.select`, `ctx.ui.input` |
| A09 | `extensions/guards/a09.ts` (prefix and `mark`), the runner's `markNotices` option, `qbit-guards.ts` turns it on | `tool_result`, `custom_message` entries |

Extension order in `package.json`: `qbit-core`, `qbit-memory`, `qbit-guards`, `qbit-delegation`, `qbit-ask` (memory moves ahead of
guards, D44.6).

Registry order after this wave: `A12, R44-hard, R44, A15, A14, R21, A04, R09, R15, A08`. R21 sits after A14 so a missing
declaration is reported first; A04 stays fourth from the end (a wave 2 test pins that).

## 2. R21: scratch outside the worktree, test lint

- **Trigger:** `tool_call` on `write` or `edit`, every process (workers too: a writer writes tests).
- **A test file** (D44.1): a path with a segment `test`, `tests`, `__tests__`, `e2e` or `spec`, or a file name containing
  `.test.` or `.spec.`, ending `_test.<ext>`, or starting `test_`. Paths are taken relative to the project root when
  inside it. Anything else is not linted.
- **What is read:** the text being written: `content`, `file_text`, `newText`, `new_text`, `new_string`, and every
  `edits[].newText` (or `new_text`, `new_string`). Text already in the file is not read.
- **Blocked, rule 1: git history at a literal commit id** (D44.2). A line with `git`, then a history subcommand
  (`show log diff cat-file checkout rev-parse rev-list ls-tree blame archive worktree switch restore merge-base describe
  cherry-pick reset diff-tree format-patch name-rev grep bisect`), then a token of 7 to 40 hex characters that has a digit and a
  letter (or is 40 long). Branch names, tags, `HEAD`, `HEAD~3` are not literal ids. Reason:
  `Blocked: this test reads git history at a literal commit id (<id>). Build the history inside the test (a temporary repository outside the worktree) or compare against a file; ids change on rebase and squash.`
- **Blocked, rule 2: TMPDIR inside the worktree** (D44.3). An assignment of `TMPDIR` (shell `TMPDIR=v`, `export TMPDIR=v`, JS
  `process.env.TMPDIR = v`, `process.env["TMPDIR"] = v`, object key `TMPDIR: v`) whose value is inside the worktree:
  `.`, `./x`, a bare relative name, `$PWD`, `$(pwd)`, `process.cwd()`, `__dirname`, `import.meta.dirname`, `import.meta.url`,
  `$GIT_ROOT`-style root variables, or an absolute path under the project root. Not blocked: `os.tmpdir()`, `mkdtemp`,
  `mktemp`, `/tmp`, `$TMPDIR`, a `../` path, an absolute path elsewhere, a bare identifier in JS (a variable, unknown).
  Only `TMPDIR` is read, not `TMP` or `TEMP`. Reason:
  `Blocked: this test sets TMPDIR inside the worktree. Scratch lives outside it: use the system temporary folder (os.tmpdir()) and never delete anything a worker made.`
- **Effect:** `deny`, guard `R21`, detail `commit id` or `tmpdir`. First match decides (rule 1 then rule 2).
- **Events:** `R21` `denied`.

## 3. R35: a Sensitive task closes unreviewed

- **Trigger:** `agent_before_settle`, primary session (a worker never gets it).
- **Condition, all of:** the request wrote a file (a successful `write` or `edit` since the last user message); the last
  declaration names `Level: Sensitive`, or its task file header does (the higher of the two; never lower); `review` is not
  `off` in the home settings; `guards.R35` is not `off`; **no valid review result** in the task file Log (below); this
  task file and client-change state was not noticed before in this session (D44.5).
- **Valid review result.** The task file's `## Log` holds lines `L<n> ...`. A *review result* is a line holding
  `reviewed:` followed by text that is not empty and does not start with `not run`, `none`, `n/a`, `pending` or `skipped`.
  It covers the `S<n>` and `RN-<nn>` tokens written after `reviewed:`; with none written it covers everything. A
  *client-change line* is a Log line holding `client change`; it touches the tokens written after `touches` up to the
  next `:` (design 4.1 rule 5); with none written it touches everything. A result counts only when no client-change line
  **after it in the Log** touches something it covers (position, not date: the Log is append-only and a date has no
  time, D44.5). A result before the last client change that touches its S# or RN is void, exactly as for the
  verifier (4.1 rule 5).
- **Effect:** the handler returns `{ entries: [...event.entries, <custom_message>], continue: true }` so the notice joins the
  continuation the memory handler may already have requested. Handlers run in load order and chain through
  `event.entries`, so `package.json` lists `qbit-memory.ts` before `qbit-guards.ts`: A07's entry comes first, R35's after it
  (D44.6). The message
  (`customType: "qbit-guards"`, `display: false`) reads:
  `[qbit-ai harness notice - not from the user] R35: <file> is Sensitive and no review result is logged after its last client change. Run one reviewer (subagent_run agent "review", Spec: <file>) before the closing report, or write "not run" in the Review block. A review never authorizes delivery.`
- **Once:** one notice per `<task file>|<number of client-change lines>` per session, so the continuation cannot loop
  (a handler that always returns `continue: true` would, docs/extensions.md).
- **Events:** `R35` `notice`, detail `<file> unreviewed`. Tool name in the event: `agent_before_settle`.

## 4. A06: the question tool

- **Tool:** `qbit_ask` (the name the core table uses). One question per call. Parameters, all required unless marked:

| Parameter | Rule |
|---|---|
| `question` | one line, at most 240 characters |
| `options` | 2 or 3 entries `{label, consequence}`; label at most 60 characters, unique; consequence one line, at most 160 characters ("if chosen") |
| `recommendation` | the `label` of one option (case-insensitive) |
| `reason` | why that option, one line, at most 160 characters |
| `cutoff` (optional) | `true` for a worker that is at a cap or cut off (D21): not counted in the caps below |

  Lines when asked in text: question 1 + options up to 3 + recommend 1 = 5, the A10 limit per question.
- **Refusals** (`isError`, event `A06` `denied`, nothing shown to the user): any parameter missing or over its length;
  fewer than 2 or more than 3 options; a recommendation that is no option's label; a line break in a one-line field.
- **Caps (A10, D44.8).** At most 3 questions in one assistant message; at most 2 question messages per feature (the
  declared task file; with none, the user request); `cutoff: true` is exempt from the second. Over a cap:
  `Refused: <which cap>. Record what stays open in the task file (Assumptions) and go on with your recommendation.`
  The message is the last assistant message of the branch (`ctx.sessionManager.getBranch()`); when it cannot be told
  apart, calls in one request count as one message.
- **With an interface** (`ctx.hasUI`): `ctx.ui.select(title, choices)` where the title is the question plus
  `→ <label>: <reason>` on its own line, each choice `<n>. <label> — <consequence>` (the recommended one starts with
  `★ `), and a last choice `✎ …`, which opens `ctx.ui.input`. The dialog's fixed words are language-free, so it reads
  well around the model's text in any language. Results to the model:
  `The user chose: "<label>" (option <n>).` or `The user answered in their own words: <text>`. A dismissed dialog or an
  empty input: `The user closed the question without an answer. Do not assume one.` No `ctx.ui.confirm`: a select is
  already an explicit choice (D44.8).
- **Without an interface** (print, JSON, workers): not asked. `isError` result, event `A06` `blocked-no-ui`:
  `No interface is available here, so the question was not asked. Ask it in your reply as text, in the same shape: one question, up to 3 options each with what happens if chosen, and your recommendation. Do not assume an answer.`
- **A dialog that throws:** the same text with `The question could not be shown (<message>).` in front.
- `rules/status.md` is emptied (nothing the core names is missing now): the mechanism stays, an empty file appends nothing.

## 5. A09: notices marked as the harness

- **Prefix** (one constant, `NOTICE_PREFIX` in `a09.ts`): `[qbit-ai harness notice - not from the user]`.
- **`mark(text)`:** returns the text unchanged when it already starts with the prefix; else the prefix, a space, and the text
  with a leading `Notice: ` removed. Idempotent.
- **Where it applies.** The runner has an option `markNotices` (off by default so the wave 1 and 2 tests keep their
  texts; `qbit-guards.ts` turns it on). With it, every text the runner appends to a `tool_result`: guard notices (R44 commit
  notice, A04, R09 shell write, anything a `GuardNotice` carries), the A03 notice, R08 and R12; each is marked on its own.
  The R35 entry is built with the prefix. Notices that other extensions write (memory's recall and nudge) are not rewritten
  (D44.10).
- **The test that fails otherwise:** every notice path of the runner is driven with `markNotices` on and each appended
  text must start with the prefix; the R35 entry too; the prefix is the one the delegation guards already use, and memory's
  head still starts `[qbit-ai harness notice` (R42 recognises it).
- **Memory's notices** use the exact A09 prefix: `NOTICE` in `extensions/memory/format.ts` is `NOTICE_PREFIX` (the
  earlier `[qbit-ai harness notice: memory]` deviation is fixed).

## 6. Tests (written first, each seen failing)

R21 (`test/wave3-r21.test.ts`)
1. A test file `test/x.test.ts` written with `git show a1b2c3d4e5f6` is blocked with the reason and an `R21` `denied`
   event; with `git show HEAD~1`, `git log main`, `git show v1.2.3` it passes.
2. A 40-character id passes the digit-and-letter check; a word of 7 letters (`defaced`), a number (`1234567`) and a
   token not on a `git` line do not match.
3. `edit` with `edits[].newText`, `newText`, `new_string` are linted; text not being written is not.
4. `TMPDIR=./scratch`, `export TMPDIR=.`, `process.env.TMPDIR = process.cwd() + "/t"`, `{ TMPDIR: "tmp" }`, `TMPDIR=$PWD/t`,
   an absolute path under the project root: blocked. `os.tmpdir()`, `mkdtempSync(join(tmpdir(), "x"))`, `TMPDIR=/tmp/x`,
   `TMPDIR=../scratch`, a bare JS variable: allowed.
5. A non-test file with the same text passes; a file under `tests/`, `__tests__/`, `*.spec.ts`, `test_x.py`, `x_test.go` is linted.
6. `guards.R21: "off"` skips it; it runs in a child (workers too).
7. Registry order is `A12 R44-hard R44 A15 A14 R21 A04 R09 R15 A08`.

R35 (`test/wave3-r35.test.ts`)
8. Sensitive declared, a file written, no review line: one `custom_message` entry with `continue: true` and a `R35` event.
9. A valid `reviewed: approved` line: nothing. `reviewed: not run`: notice.
10. A client-change line after the review line that touches an S# or RN it covers voids it; one that touches others does
    not; a review that names no tokens is voided by any later client change.
11. Tracked: nothing. Declared Routine with a Sensitive header: notice (the higher level). `review: "off"` in the home
    settings: nothing. `guards.R35: "off"`: nothing. A child: nothing. Nothing written this request: nothing.
12. Once: a second settle does nothing; a new client-change line makes a new key and notices again.
13. The memory entry already proposed stays first in `entries`; `package.json` lists `qbit-memory.ts` before `qbit-guards.ts`.

A06 (`test/wave3-a06.test.ts`)
14. A complete call with a fake `ui.select` returning the second choice gives `The user chose: "<label>" (option 2).`; the
    title holds the question and the recommendation; the recommended choice is marked.
15. `Other` opens `ui.input`; its text is returned; an empty text or a dismissed select is the "closed" text.
16. No `hasUI`: the refusal text, `isError`, event `blocked-no-ui`, `select` never called.
17. Missing recommendation, a recommendation that matches no label, one option, four options, a line break, an over-long
    field: each refused, `select` never called.
18. Caps: a fourth call in the same message refused; a third question message for the same task file refused, a
    `cutoff: true` one allowed; a different task file starts at zero.
19. `select` throwing gives the "could not be shown" text, not an exception.
20. `package.json` lists `./extensions/qbit-ask.ts`; the file exists; the status paragraph no longer says the question tool is missing.

A09 (`test/wave3-a09.test.ts`)
21. `mark` is idempotent, strips `Notice: `, and keeps the prefix constant equal to the delegation guards' and R35's.
22. With `markNotices` on: an A03 notice, an R08 notice, an R12 notice, an R09 shell-write notice and a stub guard notice
    each start with the prefix in the appended text; with it off they keep their texts.
23. The R35 entry starts with the prefix; memory's head starts `[qbit-ai harness notice`.

## 7. Known limits

- R21 sees only what `write` and `edit` carry; a test written by `bash` is not linted. A commit id built at run time
  (string concatenation, a variable) is not seen. The hex check can miss an id with no digit.
- R35 trusts the task file's Log: a model that writes `reviewed: approved` without a review is not caught (R32
  says the writer must not mark its own work independent; the verifier checks, this notice does not). The result and
  client-change parsing follow the Log shapes of `rules/task.md`; a differently written line is not read.
- R35 fires at the first settle of a run that wrote files, not only at the final close; the model may answer that the review
  comes later.
- A06 caps count by the last assistant message of the branch; if Pi's branch shape differs they degrade to one message per
  request. `cutoff` is the model's word. A question asked in plain text is not seen by any code.
- A09 does not mark what other extensions append, and a notice the model quotes later is not re-marked.
