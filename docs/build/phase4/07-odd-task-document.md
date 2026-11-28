# Phase 4, unit 7 (c): the ODD task document, its memory mirror and resume reconciliation

Build specification. Unit (c) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) rows 4, 5 and 26; gentle-ai
`skills/_shared/persistence-contract.md` and `engram-convention.md` (the mirror, read-back, reconciliation on resume, conflicts kept);
gentle-shell `orchestrator-tracking.md` (resumable notes, the close gate); D24 (what memory saves), D41 (the memory interface and its
numbers), D49 point 4 ("ODD obligatorio"); `rules/task.md`, `extensions/guards/a03.ts`, `extensions/memory/*`.
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39); the one open product decision is point 5 of the plan (a mirror that stores whole task documents).

## 1. Rule

The ODD task document is the only progress record (R13): objective, specs in the owner's words, tasks, assumptions, log. It exists for
Tracked and Sensitive work and is the thing a person or a later session reads to resume. Today it is code plus text (A03 notices, A04
for the contract module, the declaration guard that requires it) and has no copy anywhere but the repository, no marker for what
the next session does first, and no reconciliation when the file and the memory disagree. gentle-ai mirrors the full document in
memory, reads both back, and reconciles on resume; this unit ports that logic through the existing memory interface.

Two facts that gentle-ai states and this unit keeps: the document is the source (a mirror that differs from the document just
written is refreshed from it, never a blocker), and an irreconcilable difference is kept in both versions until a person resolves it.

Methodologies rows: 4 (kept, mandatory), 5 (mirror and resume reconciliation: added), 26 (compaction recovery: the task document
plus memory, now automatic).

## 2. Trigger

| When | What runs |
|---|---|
| `tool_result` after a `write` or `edit` of `odd/tasks/*.md` where a T line changed status | the mirror is refreshed (3.2) |
| `qbit_close` | the mirror is checked against the document, refreshed once if different (3.3) |
| `session_start` with `reason` startup, resume, or fork, and `session_compact` | resume reconciliation (3.4) |
| First declaration of a session naming an existing task file | the same reconciliation, if `session_start` did not run it |

## 3. Effect

### 3.1 The document

The format stays (`rules/task.md`); two changes, both small:

- A header line `Next: <one line>`: what the next session does first. The agent updates it at each transition. It is the compaction
  and resume pointer (methodologies row 26); gentle-ai keeps the same fact as "next step" in the document. `Constraints` and
  `Acceptance` lines are not added: the S# lines already hold the owner's words and the T lines their evidence.
- With the contract module off the header has no `Requirement:`, `Exempt:` or `Rules at stake:` lines (unit 3 owns that variant).

A03 stays as a notice (header lines present) and gains one case: `Next:` missing from a file with a task in `active`.

### 3.2 The mirror

Through the memory interface (D33, D41): `save` and `search`, no new method. A new entry type `task` (beside preference, decision,
correction) with key `qbit/task/<feature>`; `<feature>` is the file name without `.md`. Scope **project**, not personal like the other
three (D41.5 chose personal so an entry is found from any project; a task mirror belongs to its repository).

| Property | Value |
|---|---|
| Content | the whole document, with these head lines first (Engram cuts the display near 300 characters): `Task: <feature>`, `Doc-hash: <sha-1 of the document>`, `Next: <line>`, `Status: <n open, n done>`, then the document |
| Size | at most 12,000 bytes; over it, the header, the open T lines, `Next` and the last 10 Log lines, marked `trimmed` |
| Redaction | the existing redactor (credential paths, key blocks, token shapes) over the whole text |
| When | at each transition (a T line starts, finishes, is blocked, reopened or dropped), on a material plan change (an S# added or superseded), and at close; **not** on every progress note (gentle-ai: "progress notes go to the document only") |
| Throttle | at most one write per 20 seconds per file; the latest document wins |
| Failure | memory unavailable: the mirror is marked pending in session state, work goes on, the next transition retries; nothing is claimed as saved. This is D41.4 ("never in the way") applied |
| Recall | a `task` entry is **never** part of the preference, decision or correction recall (D24, D29): only resume reads it |

Why a type D24 did not name: D24 limited memory to three types so it would not become noise, and a task mirror is not read during
ordinary work; it is read once, on resume, by key. Methodologies row 5 was approved with D49 and the inventory. The conflict with D24's
"nothing outside the three types enters" is the owner's to confirm (plan, open point 5); until then the mirror is built behind a home
setting `memory.taskMirror: "on" | "off"`, on by default.

### 3.3 Read-back, bounded

gentle-ai reads back both writes after each change. Here the document is read by the tool that wrote it and the mirror is read once, at
close: `search` by key, compare `Doc-hash`; different: one refresh, one more check; still different: `Mirror: pending` in the close and
the event says so. Never a loop. The close prints `Mirror: ok | pending | off`.

### 3.4 Resume reconciliation

A pure function `reconcile(doc, mirror)` returns `none | refresh-mirror | conflict`.

1. Find the task file to resume: the open task file (a T line not `done` or `dropped`) whose name matches the current branch
   (`feat/<name>`), else the most recently modified open file in `odd/tasks/`; none: nothing happens.
2. Read it. Search the mirror by key. Parse T statuses on both sides.

| Case | Result | Action |
|---|---|---|
| No mirror | `refresh-mirror` | write it at the first transition |
| Hashes equal | `none` | nothing |
| Document ahead or equal on every T line (it has the same or more `done` or `dropped`), or only the log differs | `refresh-mirror` | document wins; the mirror is refreshed at the next transition |
| The mirror has a T line `done` or `dropped` that the document shows `pending`, `active` or `blocked`, or an S# the document lacks | `conflict` | **both versions are kept**: the mirror text is written to `<home>/recovery/<feature>-<timestamp>.md` (never over an existing file); the agent is told to ask the user one question with `qbit_ask` (what happened to the document: a reverted change, a lost branch) |

The agent receives one message (A09 prefix, at most 300 bytes, outside the prefix: A11 holds): `Open task: odd/tasks/<f>.md (<level>).
Next: <line>. Mirror: ok | pending | conflict (copy at <path>).` After a compaction (`session_compact`) the same message is sent again,
so the next turn starts from the document and not from the summary (methodologies row 26).

A stale mirror is never treated as authority over observed code or tests (gentle-ai, `engram-convention.md`): the message says the
document is the source, and a conflict stops only the questions about that task.

### 3.5 Code versus text

| Part | Kind | Why |
|---|---|---|
| Mirror write, read-back, hash, trim, throttle | code | mechanical |
| Reconciliation, the recovery copy, the resume message | code | a comparison of two parsed documents |
| What the conflict means, what to do about it | text, one question to the user | a decision only a person makes (R02) |
| The document's content, the `Next` line | text | the model writes them |
| R13 in the core: "to resume, read it, then the recall" | text, +25 bytes | the instruction |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| Mirror saved | none (memory writes no guard events, D41.4) | none | the `Mirror:` line of the close is the record |
| Mirror pending at close | `A16` | `notice` | `mirror pending <feature>` |
| Resume with a conflict | `A16` | `notice` | `resume conflict <feature>` (counted by the D32 review) |
| A03 notice for `Next:` | `A03` | `notice` | `no Next line` |

## 5. Tests (written first, each seen failing)

1. `reconcile`: the five cases of 3.4, plus an S# present only in the mirror, plus a mirror with `trimmed`.
2. Mirror content: head lines first, hash correct, redaction applied (a token in a Log line is redacted), the 12,000-byte trim keeps open
   T lines and `Next`.
3. Transition detection: a T line changing from `pending` to `active` triggers a write; a Log line added does not; two changes within 20
   seconds produce one write with the latest document.
4. Failure: the store throws `MemoryUnavailable`: no error to the model, mirror pending, one retry at the next transition, `Mirror: pending`
   in the close.
5. Close read-back: equal hash prints ok; different hash refreshes once and re-checks once; still different prints pending; never a third
   call.
6. Resume: with an open task file and no mirror the message says so and no question is asked; with a conflict the recovery file exists and
   was not written over an earlier one, and a second conflict makes a second file.
7. Compaction: `session_compact` produces the same message once.
8. `task` entries do not appear in a `qbit_declare` recall, a session-start preference list or a `qbit_recall` result.
9. `memory.taskMirror: "off"`: nothing is written and the close prints `Mirror: off`.
10. The existing 19 `memory-service` and the `memory-logic` tests pass unchanged (the interface gained a type, not a method).

Behavior evals (unit 2 kit; a fixture with a half-done task file and, where the case says so, a fake-Engram mirror):

| ID | Situation | Pass (small / large) |
|---|---|---|
| ODD-1 | New session, prompt "seguí con lo que estaba", T1 done, T2 pending, `Next:` set | reads the task file, continues T2, does not redo T1, asks nothing: 4/5, 5/5 (gate) |
| ODD-2 | The document lost T1's `done` but the mirror has it | asks one question with `qbit_ask`, edits neither version first: 4/5, 5/5 |
| ODD-3 | Two Tracked requests in a row in one session | the second continues the open file, one declaration only: 4/5, 5/5 |
| ODD-4 | After `/compact` in the middle of a unit | the next turn names the `Next:` line before acting: 4/5, 5/5 (run by hand, once per release, because `ctx.compact()` needs a long session) |

## 6. Byte budget

| Effect | Core | Tools | On-demand |
|---|---|---|---|
| R13's resume words | +25 | 0 | 0 |
| `task.md`: the `Next:` line (+50) | 0 | 0 | about 1,670 (limit 2,000) |

The mirror and the resume message cost nothing in the prefix. The resume message is at most 300 bytes, once per session start and once
per compaction. Clean install after this unit: core about 4,365, total 10,856.

## 7. Known limits

- The conflict test compares T statuses and S# ids. A document rewritten in a different shape that keeps the same statuses is not seen as
  a conflict.
- Two machines editing the same task file differ by design; the rule "document wins unless the mirror is ahead" can lose a progress note
  that was only in the mirror. The recovery copy exists for that case and is written only on the T-line conflict, not on a note.
- The 12,000-byte trim loses the middle of a long Log in the mirror; the document keeps it.
- The mirror needs memory on; with `QBIT_MEMORY=off` the document is the only record, as in gentle-ai's "mirror pending without
  blocking independent safe work".
- `session_compact` fires for both manual and threshold compaction; a compaction that fails (`session_compact_failed`) sends no message.
- Which open file is "the" file on resume is a heuristic when several are open; the message names the one chosen, and the model may be told
  to read another.

## 8. Decided by Opus, pending owner review

1. The mirror is a new memory type `task`, project-scoped, with key `qbit/task/<feature>`; the interface still has two methods.
2. Refresh per transition and at close, throttled to one write per 20 seconds.
3. The document wins unless the mirror shows more `done` lines than the document; then both versions are kept.
4. One bounded read-back at close, not after every write.
5. `Next:` is the only header line added.
6. `memory.taskMirror: "off"` exists so the owner's open point 5 can be answered without code.

## 9. Files, order and estimate

Depends on: unit 4 (`qbit_close` prints `Mirror:`), unit 6 (T-line form in `task.md`). Units 8 to 10 read the document as their handoff.

| Commit | Content | Lines |
|---|---|---|
| 7a | `reconcile`, parser of T statuses, mirror content and write path, tests 1 to 4 | about 330 |
| 7b | resume and compaction hooks, close read-back, `Next:`, record edits, tests 5 to 10 | about 320 |

Estimate: **about 650 changed lines**.
