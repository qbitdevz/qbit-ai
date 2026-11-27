# The D32 review

Design for the self-improvement review of D32, with the owner's choices of D38. This is a
design document, not a build specification: per D18, the build specification is written from
it.

## 1. What it does, in one paragraph

The guards already log events (`extensions/guards/events.ts`, D35 item 1). When the owner runs
`/qbit-review`, the agent reads the events since the last review, finds patterns, and writes one
proposal file. The owner marks each proposed change approved or rejected. An approved change is
applied later by an ordinary Tracked task. Nothing in this flow changes a rule.

## 2. Input

- Files: `~/.qbit-ai/agent/events/<YYYY-MM>.jsonl`, every month since the date of the last
  proposal file (all months when there is none).
- Records with `trial: true` are skipped (section 5).
- Fields used: `ts`, `guard`, `outcome`, `tool`, `project`, `child`, `detail` (schema in
  `extensions/guards/types.ts`, `GuardEvent`).
- Not read: memory (D24), task files, transcripts. User corrections and checks that did not run
  are not logged yet (D38, scope).

## 3. Trigger and notice

- `/qbit-review` is a command registered by the qbit-ai extension. It runs only when the owner
  types it.
- At session start the extension checks two numbers: the days since the newest file in
  `proposals/`, and the non-trial events written since then. When the days reach 30 or the
  events exceed 50, it prints one line:
  `qbit: review due (34 days, 72 events). Run /qbit-review.`
  With no proposal file yet, the clock starts at the first event.
- The check reads file names and counts lines; it calls no model.

## 4. What the review looks for

Patterns, each with a minimum count, so one event never makes a proposal:

| Pattern | Signal | Possible proposal |
|---|---|---|
| Repeated denial | Same `guard` and `detail` `denied` 3+ times in 2+ sessions | The rule is unclear to the model; reword it, or move it earlier in the core |
| Declined confirmation | `declined` 3+ times for the same R44 rule | The confirmation fires on harmless commands; narrow the pattern |
| Always confirmed | `confirmed` 10+ times, never `declined` | The confirmation may be noise; propose removing it (never for R44-hard) |
| Recurring notice | Same A03 or R44 `notice` 3+ times | The task template or commit habit needs a rule or a template change |
| Errors | Any `error` | A guard failed closed; propose a fix (a code task, not a rule change) |
| Cap reached | A month file at 5 MB | Logging is too verbose; propose a change to what is logged |

These thresholds are a starting estimate, like the D21 limits; the first real reviews correct
them.

## 5. Trial events

`trials/run.sh` sets `QBIT_TRIAL=1` for the run. The event writer adds `trial: true` when that
variable is set. The field is additive, so `v` stays 1 and old records stay valid (missing means
`false`). The 11 events logged so far all come from trial runs; the first review marks them as
trials by their `project` path under the temp folder and says so in its file.

## 6. Proposal file

`~/.qbit-ai/agent/proposals/<YYYY-MM-DD>.md`, written once per review, never edited by the
agent afterwards.

```markdown
# Review 2026-12-28

Events read: 2026-11-28 to 2026-12-28, 214 records (31 trial records skipped).

## P1. Reword the declaration requirement in the core

Status: pending            <- the owner writes approved or rejected
Rule: A14 (core, section "Before the first write")
Evidence: denied "no declaration" 7 times in 5 sessions, 3 projects; examples: ...
Change: <the exact new wording, or the exact code change>
Confirm with: trial task d on Haiku 5.5, 2 runs; expected 2 of 2 declared before writing
Applies to: qbit-ai package | personal layer
```

- One section per change, numbered P1, P2, and so on.
- `Applies to` says where the change lands: the qbit-ai package (its rules or guard code) or the
  owner's personal layer (D23). This decides which repository the Tracked task runs in.
- A review with no pattern above its threshold still writes its file, saying "no proposals", so
  the notice clock restarts.

## 7. Approval and applying

- The owner edits `Status:` by hand. The agent never writes `approved`.
- An approved proposal becomes a Tracked task in the repository named by `Applies to`, citing the
  proposal file and number as its reason (rule 2 of the Working Agreement: exempt as internal
  technical work). The task runs the trial named under `Confirm with` and records the result.
- A rejected proposal stays in its file. The next review does not propose the same change again
  unless the evidence has at least doubled; when it does, it cites the earlier rejection.

## 8. Retention (proposed, not decided)

The 5 MB monthly cap stays. Month files older than 12 months may be deleted by the owner; the
review deletes nothing. To be confirmed by the owner when the build specification is written.

## 9. Not covered

- User corrections (D24) and checks that did not run: they need the task close and memory first.
- Cross-project learning (finding 13 of `rules-design-checks.md`).
- Any automatic run: excluded by D38.
