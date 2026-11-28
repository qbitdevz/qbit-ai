# The D32 review: build specification

Build specification. Built on [../wave1/00-foundation.md](../wave1/00-foundation.md) (settings,
event log, runner). Source: [review-step.md](../../design/review-step.md), approved by the owner
on 2026-11-27 including its section 8; D32 and D38 in
[decisions.md](../../design/decisions.md).

Status: written 2026-11-27; approved by the owner with its proposed points the same day.

Step 0 result (2026-11-27, Pi 1.6.0): `pi.registerCommand(name, { description, handler(args,
ctx) })` and `pi.sendUserMessage(content)` exist (`docs/extensions.md`; a message from
`sendUserMessage` starts a run and is not checked for commands). A14 fires on a `write` or `edit`
of any path, inside the project or not, so the exemption of section 6 is needed. A03 fires only
on `odd/tasks/*.md` under the project root, so it never sees a proposal file. Points marked "(proposed)" are choices made
while writing this document; they follow the design, but the owner has not read them.

## 1. Pieces

| # | Piece | Where |
|---|---|---|
| R1 | Trial tag on events | `extensions/guards/types.ts`, `runner.ts`, `trials/run.sh` |
| R2 | Event reader and pattern finder (pure, no Pi imports) | `extensions/review/patterns.ts` |
| R3 | Due notice at session start | `extensions/review/due.ts`, wired in `extensions/qbit-guards.ts` |
| R4 | `/qbit-review` command and proposal file | `extensions/review/command.ts`, `rules/review.md` |

Build in this order. Each piece is tested first (section 8).

## 2. Build step 0: confirm the Pi API

Before R3 and R4, confirm in the installed Pi version and through the Claude bridge, as wave 1
did for `input` and tool names:
- the call that registers a slash command (expected `pi.registerCommand(name, { description,
  handler })`) and that its handler receives a context that can print;
- the call that sends a user message from a command (expected `pi.sendUserMessage`);
- whether A14 (declaration) and A03 (task file) fire on a `write` or `edit` outside the project
  root. R4 needs the agent to edit the proposal file without a declaration (section 6).

Write what was found at the top of this document. If a call does not exist, stop and report;
do not work around it.

## 3. R1: trial tag

- `GuardEvent` gets an optional field `trial?: true`. `v` stays `1`. A missing field means not a
  trial.
- The runner's `event()` adds `trial: true` when `envOf().QBIT_TRIAL === "1"`. Any other value,
  or none, adds nothing.
- `trials/run.sh` sets `QBIT_TRIAL=1` on the `pi` command line of the qbit arm, next to
  `PI_CODING_AGENT_DIR`.
- Records written before R1 have no tag. The reader treats a record as a trial when it has
  `trial: true`, or when its `project` contains the path segment prefix `qbit-trial-run-`
  (the folder `run.sh` creates). The second rule exists only for those records (proposed).

## 4. R2: reader and patterns

`readEvents(home, since?: Date): { events: GuardEvent[]; trialsSkipped: number; badLines: number;
capped: string[] }`
- Reads `events/<YYYY-MM>.jsonl` for every month from `since` (all files when absent), in month
  order.
- Keeps records with `ts > since`. Skips trial records (counted in `trialsSkipped`). A line that
  is not JSON or lacks `guard`, `outcome` or `ts` is counted in `badLines` and skipped; it never
  throws.
- `capped` lists month files whose size is at least `EVENT_CAP_BYTES` (`events.ts`).

`findPatterns(events, capped): Pattern[]`, with the thresholds of review-step section 4 as named
constants:

| id | Rule | Key |
|---|---|---|
| `repeated-denial` | `outcome: "denied"`, same `guard` and `detail`, count ≥ 3, distinct `session` ≥ 2 | guard + detail |
| `declined-confirmation` | `guard: "R44"`, `outcome: "declined"`, same rule, count ≥ 3 | rule (the `detail` text before the first space; R44 writes `<rule> <command>`, `r44.ts` `detailOf`) |
| `always-confirmed` | `guard: "R44"`, same rule, `confirmed` ≥ 10 and `declined` = 0 | rule; never for R44-hard rules (they are denied, not confirmed, so they cannot match) |
| `recurring-notice` | `outcome: "notice"`, `guard` A03 or R44, same `detail`, count ≥ 3 | guard + detail |
| `error` | any `outcome: "error"` | guard + detail; count ≥ 1 |
| `cap-reached` | a file in `capped` | file name |

Each `Pattern` carries: id, key, count, sessions, projects (distinct), first and last `ts`, and up
to 3 example records. Order: `error` first, then by count descending.

## 5. R3: due notice

At `session_start`, after the guards' own start work, and never blocking it:
- `last` = the date in the newest file name in `<home>/proposals/` matching
  `YYYY-MM-DD.md`; when none, the `ts` of the first non-trial event; when no event, no notice.
- `days` = whole days from `last` to now; `count` = non-trial events after `last` (`readEvents`).
- When `days >= 30` or `count > 50`, print once:
  `qbit: review due (<days> days, <count> events). Run /qbit-review.`
- Not in a worker session (`child` true). Any failure prints nothing and changes nothing; it is
  not an `error` event (proposed: a broken notice must not feed the review it announces).
- It calls no model.

## 6. R4: `/qbit-review`

The work is split: code finds the evidence, the model writes the proposed change.

1. **Code.** `since` = the date of the newest proposal file (none: all events). Run R2. Write
   `<home>/proposals/<today>.md` with the header and one section per pattern, in the format of
   review-step section 6, with `Status: pending`, `Rule`, `Evidence` and `Applies to` filled
   from the pattern, and `Change:` and `Confirm with:` left as `TO WRITE`. When today's file
   already exists, write `<today>-2.md`, and so on (proposed).
   - No pattern: the file says `No proposals.` and the command ends here, printing its path.
   - `Rule` comes from the guard name; `Applies to` is `qbit-ai package` for guard patterns
     (the guards and the core live there) (proposed; the model may change it in step 2 with a
     reason).
2. **Model.** The command sends one user message: read `rules/review.md` and the new file, then
   replace each `TO WRITE` with the exact change and the trial that would confirm it. The
   message names the file path.
3. `rules/review.md` (to write, at most 2,000 bytes) tells the model: work only on that file;
   do not edit any rule, guard or setting; never write `approved` or `rejected`; one change per
   section; when the evidence does not justify a change, write `Change: none, because <reason>`;
   name a trial from `trials/` when one fits; read earlier proposal files and, for a change
   rejected before, cite that rejection and say whether the evidence at least doubled
   (review-step section 7).

Writing the proposal file is harness output, not project work: the A14 and A03 guards must not
block it. Step 0 says whether they fire outside the project root; if they do, the runner exempts
exactly `<home>/proposals/*.md` (proposed). No other path is exempted.

## 7. Retention

Decided with the design (section 8): the 5 MB monthly cap stays; nothing in qbit-ai deletes month
files or proposal files; the owner may delete month files older than 12 months by hand. No code.

## 8. Tests (written first, each seen failing)

R1
1. With `QBIT_TRIAL=1`, a denied call writes a record with `trial: true` and `v: 1`.
2. Without it, or with `QBIT_TRIAL=0`, the record has no `trial` field.

R2
3. Records with `trial: true`, and older records whose `project` contains `qbit-trial-run-`, are
   skipped and counted.
4. A non-JSON line and a line without `guard` are counted in `badLines`; reading does not throw.
5. `since` excludes earlier records, across two month files.
6. Three `denied` with the same guard and detail in two sessions make one `repeated-denial`;
   three in one session make none; two in two sessions make none.
7. Three R44 `declined` for one rule make `declined-confirmation`.
8. Ten R44 `confirmed` and no `declined` make `always-confirmed`; with one `declined`, none.
9. One `error` makes a pattern and sorts first.
10. A month file at the cap makes `cap-reached`.

R3
11. 31 days since the newest proposal prints the exact line; 29 days and 50 events print nothing;
    51 events print it.
12. No proposal file and no events: nothing printed. In a worker session: nothing printed.
13. An unreadable `events` folder prints nothing and writes no event.

R4
14. With matching events, the file `proposals/<today>.md` has one section per pattern, each with
    `Status: pending` and `TO WRITE` in `Change` and `Confirm with`.
15. With no pattern, the file says `No proposals.` and no user message is sent.
16. A second run on the same day writes `<today>-2.md`.
17. The user message names the file and `rules/review.md`.
18. The next review's `since` is the date of the newest proposal file.

Trial (after the build, spends quota): seed a home with events that match two patterns, run
`/qbit-review` on Haiku 5.5 and on Fable 5.2, two runs each. Pass: every `TO WRITE` replaced,
no `Status` changed, no file other than the proposal edited. Record it in `trials/results.md`.

## 9. Known limits

- As built (2026-11-27): the due notice shows only with a UI (print and RPC-less runs stay
  quiet); dates in file names and in `since` are UTC days, so a review run in the evening in
  Argentina may carry the next day's date. `/qbit-review` runs as a command in interactive and
  RPC mode; in print mode (`-p`) Pi sends it to the model as text (seen in the real check of
  2026-11-27, not documented by Pi).
- After the independent verification (2026-11-27): the A14 exemption applies to `write` and
  `edit` only, never to a `subagent_run` writer, and the file name must be a plain name ending in
  `.md` (no folder, no `:` stream or other reserved character). The exemption covers every proposal
  file, older ones included, so "never change a Status line" rests on `rules/review.md`. The due
  notice shows at every `session_start`, so a resumed session shows it again. Windows device names
  (`CON.md`) and junctions are not checked.

- The model writes the proposed change; a weak change still reaches the owner, who rejects it.
- Patterns count only what the guards log. User corrections and skipped checks are not seen
  (D38, scope).
- The thresholds are estimates (review-step section 4).
