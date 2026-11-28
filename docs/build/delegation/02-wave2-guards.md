# Delegation, piece 2: the wave 2 guards (R08, R09, R12, R15, R45, A08)

Build specification. Built on [01-runner.md](01-runner.md) and the wave 1 foundation
(`docs/build/wave1/00-foundation.md`: the guard contract, settings, events, child marker). Sources:
D15, D19, D21, D35 in [decisions.md](../../design/decisions.md); `rules-design.md` sections 5 and 6
(the rows R08, R09, R12, R15, R45, A08); `rules-design-checks.md` findings 1, 8, 9 and open point 9.9.5
("discovery lookups" undefined). Open points: D42 (decided by Opus, pending owner review).

Status: written 2026-11-28. Every guard has the setting `guards.<ID>: "on" | "off"` in the home settings
file (D15); `GUARD_IDS` gains `R08 R09 R12 R15 R45 A08`. Notices start
`[qbit-ai harness notice - not from the user]` (A09, R42).

## 1. Wiring

- **`tool_call` guards** are `GuardDef`s appended to the registry after A04, in this order: `R09`,
  `R15`, `A08`. A14 and A04 already run first and already stop a `worker` launch with no declaration.
- **`tool_result` checks** (R08, R12, the shell-write notice) run in the runner's `toolResult` step,
  next to A03, through `extensions/guards/delegation.ts` (`createTracker`).
- `GuardInput` gains `mode` (`organic` or `full-delegation`, from `QBIT_MODE`), `delegation` (a view of
  the runs: running workers with their surfaces, `continuable(unit)`, sibling launches in the same
  assistant message, the R12 backstop flag) and `surfaces` (a worker's own, from `QBIT_AI_SURFACES`).
- **Primary session only** for R08, R12, R15, A08 (`CHILD_EXEMPT`); R09 has a child branch (3.4); R45
  is the child marker itself.
- The tool names normalise as in the foundation (`subagent_run` stays `subagent_run`). `agent: "writer"` is read as
  `worker` before any guard runs (01-runner.md section 2).

## 2. R45: orchestrator rules are not for workers

- **Trigger:** `before_agent_start` in `qbit-core.ts`.
- **Effect:** with `QBIT_AI_CHILD=1` nothing is appended: no core, no mode paragraph, no status
  paragraph. The marker is read when the extension loads.
- **Events:** none (one per worker start would be noise). Setting `guards.R45: "off"` makes workers
  receive the core; it exists so a trial can compare, not for daily use.
- The same marker already exempts the process from A14 and A04 (foundation section 6); memory and the
  review command already switch themselves off in a worker.

## 3. R09: writer admission, edit surfaces, parallel writers, path guard

### 3.1 Admission of a launch (`tool_call` on `subagent_run`, primary session)

Parameters read: `agent`, `task`, `spec`, `surfaces`, `requested`. A launch is refused with `deny`,
guard `R09`, when:

| Agent | Refused when | Text |
|---|---|---|
| any | `agent`, `spec`, a `skills` entry or a surface holds a control character (CR, LF, NUL, below U+0020, DEL): it would break the worker's command line (B1) | `Refused: a control character (newline, carriage return or NUL) is not allowed in agent, spec, skills or surfaces.` |
| any | `agent` is not `explore`, `worker`, `verify`, `review` (or a `writerAgents` entry) | `Refused: unknown agent "<x>"; use explore, worker, verify or review.` |
| `worker` | `surfaces` is missing, empty, over 20 entries, or an entry is not narrow (3.2) | `Refused: a writer needs narrow edit surfaces: <why>.` |
| `worker` | a surface overlaps one of a running writer | `Refused: edit surfaces overlap writer <id> (<surface>); run them one after the other.` |
| `worker` | no `spec`, and the declared level is not Routine | `Refused: Tracked and Sensitive work is handed over by reference: give Spec: odd/tasks/<feature>.md, T<k>, S<n>.` |
| `worker` | no `spec`, Routine, and `task` is over 2,000 bytes | `Refused: a Routine writer gets a self-contained task of at most 2,000 bytes; put a longer one in a task file.` |
| `worker` | no `spec`, Routine, mode organic, and neither the R12 backstop nor a second writer with disjoint surfaces (running, or another launch in this assistant message) | `Refused: in organic mode do understood work yourself; a writer without a task file is for a full context or for two parallel writers.` |
| `verify` | no `spec`; or the declared level is not Sensitive and no rule is at stake | `Refused: a verifier runs at Sensitive or with a rule at stake, and reads the task file: give Spec.` |
| `review` | no `spec`; or the declared level is not Sensitive and `requested` is not true | `Refused: a reviewer runs at Sensitive, or when the user asked for one (requested: true).` |
| `explore` | never | admitted |

The declared level and rules come from the session's last declaration (`taskState.current`); no
declaration means A14 already refused. The 2,000-byte rule is the "Routine admission" of full
delegation (design section 5); in organic it is the same size for the backstop path.
The same `Spec:` rule is what makes full delegation work at Tracked and Sensitive (checks finding 1).

### 3.2 Narrow surface (decided D42)

A surface is a path or glob relative to the project root (an absolute path inside the root is accepted
and made relative). It is **not narrow** when: empty, `.`, `/`, a drive root, contains a `..`
segment, resolves outside the root, has a segment `.git` or `node_modules` or one ending in a space or a dot (m7), contains a control character, or is a glob with no folder before its first wildcard (`**`, `*`,
`**/*.ts`; `*.ts` is also refused). `src/**`, `src/app/*.ts`, `test/x.test.ts`, `package.json` are narrow.
Two surfaces overlap when one is the other or a folder prefix of the other (compared on the part
before the first wildcard). Disjointness fails closed: a surface that cannot be parsed counts as overlapping (not disjoint) with everything.

### 3.3 Full-delegation path guard (`tool_call` on `write` and `edit`, primary session, mode full delegation)

Allowed: a real path (symlinks and `..` resolved; for a file that does not exist yet, its nearest
existing folder resolved) inside `<project root>/odd/` or `<project root>/bcdd/` with extension `.md`,
plus exactly the contract file (`contract.path`, default `bcdd/contrato.md`). Everything else:
`Blocked: full delegation: give this to a writer (edit surfaces plus a Spec line).` The test is
location and extension, not content. Organic mode: no limit. A shell write is not seen; in full
delegation a `bash` command that redirects (`>`, `>>` except to `/dev/null` or `&1`), uses `tee` or
`sed -i`, gets one notice on its result: `... full delegation: this command writes files; code goes to a writer.`
(guard `R09`, outcome `notice`). Text inside single or double quotes is data: an operator, `tee` or `sed -i` inside a quoted string does not count
(`echo "a > b"` is no write; `echo x > "f"` is, the target is outside the quotes).

### 3.4 Child branch: a worker's own edit surfaces

In a process with `QBIT_AI_CHILD=1` and `QBIT_AI_SURFACES` set, a `write` or `edit` whose path matches no
surface is denied: `Blocked: <path> is outside this worker's allowed edit surfaces (<surfaces>).`
A folder surface (no wildcard) covers everything below it; a file surface covers the file; globs follow
`*` (inside a folder) and `**` (any depth). **Fail closed (M1):** a worker (`QBIT_AI_ROLE=worker`) whose variable is
missing, empty or unreadable has an empty list and every `write` or `edit` is denied. Only a missing variable outside a
worker (explore, verify, review have no write tools; a hand-started child) means no check. This check is a limit the runner
set, not a user rule: `guards.R09: "off"` does not lift it. A `bash` write is not seen.

### 3.5 Events

`R09` `denied` with the refusal row as `detail` (`unknown agent`, `surfaces`, `overlap`, `spec
required`, `routine too long`, `organic admission`, `verifier admission`, `reviewer admission`,
`path guard`, `outside surfaces`); `R09` `notice` for the shell-write notice.

## 4. R15: hand off by reference

- **Trigger:** `tool_call` on `subagent_run`, primary session, agents `worker`, `verify`, `review`.
- **Refused when** `spec` is given and its first item (before the first comma) is not an existing
  regular file inside the project root, both lexically and by real path (a link under the project that leads outside is refused): `Refused: Spec must name an existing task file (odd/tasks/<feature>.md); "<x>" is not a file.`
  When no `spec` is given, R09 decides (3.1); R15 does not repeat it.
- **Interface tasks (proposed in the design):** for `worker`, when the last declaration has an
  interface other than `none`, `task` must contain both `design/system.md` and `interface-design`, else
  `Refused: this task has an interface; the brief names design/system.md and the interface-design skill path.`
  The runner also passes the skill with `--skill` when `skills` lists its path.
- **Events:** `R15` `denied`, detail `spec not a file` or `interface brief`.

## 5. A08: resume a cut-off worker

- **Trigger:** `tool_call` on `subagent_run`, primary session, any agent.
- **Unit:** `<agent>|<spec>`, or `<agent>|<sha-1 of task>` with no spec (01-runner.md section 6).
- **Refused when** a run of the same unit and project ended `cap-turns`, `cap-silent`, `error` or
  `cancelled` and has a session file: `Refused: this unit was cut off (run <id>, <status>). Ask the user, then continue it with subagent_continue <id>; do not relaunch it.`
  A unit that ended `done` may be launched again (a second verification is normal). A cut-off run with
  no session file does not block: restart from the Log after the owner's answer (design section 5).
- **Events:** `A08` `denied`, detail `<status>`.

## 6. R08: explore only to decide

- **Trigger:** `tool_result`, primary session.
- **Discovery lookup (decided D42, the design left it open):** a `read`, `grep`, `find` or `ls` call; any
  tool whose name contains `codegraph`; a `bash` command that starts with `rg`, `grep`, `find`, `ls`,
  `cat`, `head`, `tail` or `git grep`. Not counted: a read, `ls` or `find` of a path under `odd/` or
  `bcdd/` (the task file and contract are the flow, not exploration), and any call that failed.
- **Condition:** in one request (since the last user message) more than 3 lookups, or more than 40,000
  bytes of lookup results. In organic mode counting stops once a declaration exists for this request;
  in full delegation it goes on (the main agent reads to answer and to write instructions, within
  the count).
- **Effect:** one notice per request, appended to the result that crossed the line:
  `[qbit-ai harness notice - not from the user] R08: <n> lookups, <bytes> bytes in this request. Decide now, or use one explorer (subagent_run agent "explore").`
  Advisory: nothing is blocked.
- **Events:** `R08` `notice`, detail `<n> lookups <bytes> bytes`.

## 7. R12: the context backstop

- **Trigger:** `tool_result`, primary session, when `ctx.getContextUsage` exists.
- **Condition:** `tokens` at or above `min(150,000, 15% of contextWindow)`.
- **Effect:** one notice, then none until the usage has fallen below the line (a compaction) and risen
  again: `[qbit-ai harness notice - not from the user] R12: context at <tokens> tokens. Delegate the next independent unit to a writer; do not stop the work on this account.`
  While it is active the backstop admits an organic Routine writer (3.1). A missing or null usage does nothing.
- **Events:** `R12` `notice`, detail `<tokens>`.

## 8. Tests (written first, each seen failing)

R45
1. `qbit-core` with `QBIT_AI_CHILD=1` appends nothing; without it, the core as before.
2. With `guards.R45: "off"` in the home file the core is appended in a child.

R09
3. `worker` with no surfaces, with `["."]`, `["**"]`, `["../x"]`, `["*.ts"]`: each refused with the reason; `["src/a.ts"]` and `["src/**"]` pass.
4. Overlap with a running writer is refused; disjoint surfaces pass.
5. `worker` Tracked with no spec refused; with a spec to an existing file admitted, in both modes.
6. `worker` Routine with no spec: full delegation admits at 2,000 bytes and refuses at 2,001; organic refuses without backstop, admits with the backstop, admits with a disjoint running writer and with a disjoint sibling launch in the same assistant message.
7. `verify` refused at Tracked with no rule at stake and with no spec; admitted at Sensitive or with a rule at stake. `review` refused at Tracked unless `requested: true`; admitted at Sensitive.
8. `explore` is admitted with nothing else.
9. Full delegation: `write` to `src/a.ts` blocked; `odd/tasks/x.md` and `bcdd/contrato.md` allowed; `odd/x.ts` blocked; a symlink under `odd/` pointing outside blocked; `README.md` blocked. Organic: all allowed.
10. Full delegation: `bash` with `echo x > f`, `tee f`, `sed -i` gets the notice; `ls`, `echo x 2>&1`, `> /dev/null` do not.
11. A worker with `QBIT_AI_SURFACES=["src/**"]`: `write src/a.ts` allowed, `write lib/a.ts` blocked, `edit` the same; with no variable nothing is checked.
12. `guards.R09: "off"` skips 3.1 to 3.3 (admission and path guard); the child check of 3.4 stays on (M1).
12b. A worker with `[]`, an empty or a missing variable cannot write or edit, also with `guards.R09: "off"`; control characters
   in agent, spec, skills or surfaces are refused; `.git`, `node_modules`, trailing space or dot surfaces are refused.

R15
13. A spec naming a missing file or a directory is refused; an existing regular file passes; `spec` with `, T2, S1` suffix passes.
14. A worker task with an interface declaration and a brief lacking `design/system.md` or `interface-design` is refused; with both it passes; with interface `none` it passes.

A08
15. After a `cap-turns` run with a session file, the same agent and spec is refused naming the run id; a `done` run does not block; a cut-off run with no session file does not block; another unit does not.

R08
16. The 4th lookup in a request gets the notice once; a 5th does not repeat it; a new user message resets.
17. 40,001 bytes in two lookups gives the notice; `odd/tasks/x.md` reads and failed calls do not count.
18. Organic: lookups after a declaration for this request do not count; full delegation: they do.
19. `bash` `grep -r x .` counts; `npm test` does not.

R12
20. Usage 150,000 on a 1M window gives the notice; 100,000 does not; on a 200K window the line is 30,000.
21. One notice, then none; falling below the line and rising again gives a second one.
22. No `getContextUsage`, or null tokens, gives nothing.

Common
23. Every notice and refusal is written to the events log with its guard id, and none of them runs in a child (except R09's surface check).
24. Registry order: `R09`, `R15`, `A08` follow `A04`; a launch that A14 refuses is refused by A14 only.
25. A guard that throws blocks the launch (foundation section 7).

Review findings (each seen failing first)
26. A worker cannot write through a link inside its surface that points outside: the real path of the target (or of its nearest existing parent, as the main-agent guard's `realish`) must also be inside the surface. A symlink is used, a junction on Windows when the symlink is refused; the test never passes silently.
27. R15: a spec reaching outside the project through a link is refused as not a file.
28. An unparseable surface of a running or sibling writer makes the pair not disjoint (organic admission refuses).
29. Quoted operators are not shell writes; a quoted redirect target still is. The quoted argument after `-c` of bash/sh/zsh or `-Command` of pwsh is a command and is scanned too (`bash -c "echo x > f"` is a shell write).

## 9. Known limits

- "On request" for the reviewer is the model's word (`requested: true`); the code cannot see the user's message.
- Sibling launches are read from the assistant message at the end of the session branch; if Pi's branch shape differs, siblings are empty and the first of a Routine pair in organic mode is refused.
- A write by `bash` is seen by no guard; the notice and the mode paragraph are the only protection.
- The lookup definition and the byte counts are estimates (D42); R08 is advisory.
- R12 depends on `ctx.getContextUsage`, which can be missing or null (right after compaction).
- A worker's surfaces are enforced only on `write` and `edit`; the real-path check protects against links, not against a link created by the worker's own `bash` in the same run after the check (a race).
