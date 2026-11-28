# Delegation, piece 1: qbit-ai's own runner (D21, D9)

Build specification. Built on `docs/build/wave1/00-foundation.md` (settings, events, `QBIT_AI_CHILD`).
Sources: D9, D21, D36, D39 in [decisions.md](../../design/decisions.md); `rules-design.md` section 5
(the two modes, models and caps, what a delegated agent receives, cut-offs) and section 6 (R45);
Pi's `json.md` and `cli.md`. Open points are decided in D42 (decided by Opus, pending owner review).

Status: written 2026-11-28. Nothing ported from gentle-pi: the runner is written from the design and
Pi's documented CLI (D3, D36). No gentle-pi file is copied, so no licence header applies.

## 1. What it is

An extension, `extensions/qbit-delegation.ts`, registers five tools; the logic is in
`extensions/delegation/` and has no Pi imports except in the extension file.

| Tool | What it does |
|---|---|
| `subagent_run` | Starts one worker (a child `pi` process) and, by default, waits for it. Returns the worker's report |
| `subagent_continue` | Continues a cut-off worker in the same session (A08), with a new window of caps |
| `subagent_status` | One run, or the list of runs of this project |
| `subagent_result` | The report of a finished run (for `background` runs) |
| `subagent_cancel` | Stops a running worker (its session is kept and can be continued) |

```
extensions/qbit-delegation.ts      Pi wiring only: the typebox schemas and registerTool
extensions/delegation/register.ts  the five tools over the runner (structural types, so tests use a fake `pi`)
extensions/delegation/roles.ts     the four roles: tools, role body, defaults
extensions/delegation/config.ts    models and caps from the home settings, with defaults
extensions/delegation/brief.ts     the brief a worker receives; the report cap
extensions/delegation/events.ts    reads the child's JSONL events (turns, answer, files touched)
extensions/delegation/process.ts   the real child spawn (the only place that starts a process)
extensions/delegation/runner.ts    run, continue, status, result, cancel; limits; run records
extensions/delegation/unit.ts      the unit key of A08
extensions/delegation/state.ts     the runner shared by the extensions of one process (a globalThis slot), read by the guards
test/delegation-*.test.ts          node --test; the spawn is injected, no model is ever started
```

`package.json` `pi.extensions` gains `./extensions/qbit-delegation.ts`. In a worker
(`QBIT_AI_CHILD=1`) the extension registers nothing: workers cannot delegate.

## 2. Roles

| Agent | Tier | Tools (`--tools`) | Receives | Report |
|---|---|---|---|---|
| `explore` | small (D21) | `read,grep,find,ls` | task | answer to the question, at most 2,000 bytes |
| `worker` | medium | `read,grep,find,ls,edit,write,bash` | task, `Spec:`, surfaces | Result / Not checked / Extras / files touched |
| `verify` | strong | `read,grep,find,ls,bash` | task, `Spec:` | a verdict per S# and per RN (R32) |
| `review` | strong (proposed in the design) | `read,grep,find,ls` | task, `Spec:` | findings, blocker or advisory, at most 5 |

`worker` is the writer. `rules/core.md` and the design say `subagent_run writer` (the core is checked byte for byte
against the design, so it is not changed); `writer` is accepted as another name for `worker` by the guards and
the runner, so A14 and A04 (whose `writerAgents` default is `["worker", ...]`) stop it too. Any other `agent`
value is refused with the list of valid names. Each role body is a short text in `roles.ts`, handed to the child as a
file through `--append-system-prompt <file>`. A body never mentions the core, levels or modes (R45).

## 3. The child process

One child per run. By default it is started as `pi` on PATH exactly as `bin/launch.mjs` does (`buildSpawn`, so the
Windows `.cmd` shim works). A host that bundles Pi sets `QBIT_PI_COMMAND` (below) and the child is started from that instead:

```
pi --mode json -e <package root> --model <model> --tools <role tools> --session-dir <home>/workers/<id>/session
   --no-skills [--skill <path> ...] [--no-context-files, explore and review]
   --append-system-prompt <home>/workers/<id>/role.md "<one-line message>"
```

**Host contract: `QBIT_PI_COMMAND`.** qbit-ai never depends on the host (docs/product/product.md section 3); a host that
bundles Pi provides the Pi command through this environment variable, set before Pi starts so the runner inherits it.

- Value: a JSON array `[executable, ...args]` of non-empty strings (qbit-shell: `[process.execPath, "<bundled pi cli.js>"]`).
- Set and valid: the runner spawns exactly that executable with an argument array and no shell, then the `args` of the
  array, then the worker arguments above (`--mode json -e <package root> ...`). On Windows no cmd quoting applies, so the
  executable must be a real program (`node.exe`), not a `.cmd` shim; a path with spaces is fine.
- Unset or empty: `pi` from PATH, as above.
- Set but invalid (not JSON, not a non-empty array, an item that is not a non-empty string, or an item with CR, LF or NUL):
  `subagent_run` and `subagent_continue` are refused with a message naming `QBIT_PI_COMMAND`; nothing is started and
  there is no fallback to `pi`.
- Every other safety is unchanged: `-e <package root>` before anything a model influences, `QBIT_AI_CHILD`, surfaces.

- **The task travels on stdin**, not in the argument list (a long brief breaks the Windows `cmd`
  quoting). Pi prepends piped stdin to the first prompt (`cli.md`), so the brief ends with a blank
  line and the argument is the fixed line `Carry out the task above.` Checked in the smoke run.
- **JSON mode, not RPC.** In JSON mode `ctx.hasUI` is false, so a confirmation in a worker blocks
  as the foundation says (section 6) and nothing has to answer dialogs. The session ends when the
  prompt settles; the exit code is the child's.
- `-e <package root>` comes first, before any argument a model can influence (skills, session), so
  no later argument can push the guards out of the command line. The runner refuses a `spec`, `skills`
  entry or surface holding a control character (CR, LF, NUL, any below U+0020, DEL), and `quoteForCmdShim`
  throws on CR, LF or NUL: on a Windows shim a newline would cut the command line (B1). It loads this package in the child as the launcher does, so A12, R44 and A15
  apply to workers (foundation section 6). `PI_CODING_AGENT_DIR` is inherited, so the child sees the
  same home and provider.
- **Environment:** `QBIT_AI_CHILD=1` (R45), `QBIT_AI_ROLE=<agent>`, `QBIT_AI_RUN=<id>`, and for a
  worker `QBIT_AI_SURFACES=<JSON array>` (the edit-surface check, 02-wave2-guards.md R09). The array is the
  parsed, project-relative form of each surface (an absolute path inside the project becomes relative, a glob
  stays a glob). A worker with no surfaces gets `[]`, which means read only: it fails closed (M1). A surface
  the guards would not accept (`.git`, `node_modules`, a segment ending in a space or dot, outside the project)
  is refused by the runner too.
- The session file is found in `--session-dir` after the first event. Continuing uses
  `--session <file>`.

## 4. Models and limits (D21)

Home settings file (`<home>/settings.json`, the user's, protected by F0), key `delegation`; every key
optional; a value of the wrong type is ignored and the default stands:

```json
{ "delegation": {
  "models": { "explore": "claude-haiku-5-5", "worker": "claude-sonnet-5-5", "verify": "claude-opus-5-5", "review": "claude-opus-5-5" },
  "caps": { "worker": { "turns": 40, "silentMinutes": 10 } },
  "maxParallel": 2 } }
```

| Role | Turns | Silent minutes |
|---|---|---|
| explore | 12 | 5 |
| worker | 40 | 10 |
| verify | 30 | 10 |
| review | 20 | 10 |

Estimates (D21, open point 25 of the design): adjust after the first sessions. The main agent's model is
the user's own; a role set to `inherit` passes no `--model`.

- **Turn cap.** A `turn_start` event beyond the cap stops the worker (it completes `turns` turns).
- **Silent cap.** No event line on the child's stdout for the role's minutes stops it. While a tool
  is executing (`tool_execution_start` without its end) the limit is three times as long.
- **Parallel.** At most `maxParallel` (2) runs at once; a third `subagent_run` is refused, not queued:
  `Refused: 2 workers are already running (<ids>). Wait for one to finish or cancel it.`
- **At a cap, or on any end that is not a clean finish** (provider quota, error, cancel), the process
  is stopped (the whole tree on Windows: `taskkill /T /F`) and the run ends `cap-turns`, `cap-silent`,
  `error` or `cancelled`. **Nothing retries or continues it.** The result tells the main agent to ask
  the user (A06 shape, core table row "Worker cut off or at a cap") and, after the answer, call
  `subagent_continue`.
- **No wall-clock cap** besides these two (D21 names only turns and silent minutes).

## 5. What a worker receives and returns

Brief (stdin), in this order: `Task: <task>`; `Spec: <spec>` when given; `Allowed edit surfaces:`
one per line (worker; `none, read only` for the others); a closing line naming the report shape.
`task` is at most 8,000 bytes (a longer one is refused: put it in the task file and hand it over by
reference, R15). Never the core, the level rules or the mode paragraph (R45).

Report: the child's last assistant message, cut to **2,000 bytes** (`[cut at 2000 bytes]`). The tool
result is:

```
subagent <id> <agent> <status>; turns <n>; session <path>
<report>
Touched (write/edit calls seen): <paths or none>        (worker only)
Cut off: ask the user ... then subagent_continue <id>    (only when status is not done)
```

`Touched` comes from the `write` and `edit` tool calls in the child's events: it is what the main agent
lists before any continue (design 5, "Half-written files"); a write made through `bash` is not seen.

## 6. Continue, status, result, cancel

- `subagent_continue(id, message?)`: only for a run whose status is not `running` and not `done` and
  that has a session file. Same `id`, a new process with `--session <file>`, a new cap window. The
  prompt is `message` or the default `Continue where it stopped; do not repeat completed steps.`, plus
  `Re-read these files first: <touched files>` (the first 20).
- `subagent_status(id?)`: a line per run: id, agent, status, turns, unit, seconds since the last event.
- `subagent_result(id)`: the report of a finished run again; `still running` otherwise.
- **Workers do not outlive the session (M2).** The extension handles `session_shutdown` and kills every live
  worker (each ends `cancelled`). Every record stores its owner: `parentPid` (the session process) and `parentSession` (Pi session id).
  **Startup sweep (R3, R4-001).** Several qbit-ai sessions share one home, so a `running` record is swept only when its
  `parentPid` is no longer alive (checked with signal 0, nothing is killed to find out); a record of a live parent is not
  read into this runner, not rewritten and its process is not looked up. A swept record becomes `error` at once (records are
  usable when the runner is created); a record with no `parentPid` (written before owners were saved) becomes `error` and
  its pid is not trusted or killed. The process work then runs asynchronously (`runner.swept` resolves when done) and never
  blocks registration: one batched lookup of the command lines of all swept pids (one `Get-CimInstance` or `ps` call, 10 s
  timeout, async), and a pid whose command line names `workers/<id>/session` and `--mode` (so it is the pi the record started,
  not a reused pid) has its process tree stopped; any other process is left alone. The same pass deletes **finished**
  records (not `running`) older than 30 days (by `endedAt`); it deletes only the folder name it read from the workers folder, a direct child (no separator, no `..`) whose record id equals that name, otherwise it skips and leaves it (R4-prune-id-from-record). The sweep snapshots each orphan's pid when collecting; after the lookup it skips any record that is running again or whose pid changed, so a run continued meanwhile keeps its new pid and status (R3-sweep-race). The process layer (alive, command lines, kill) is injected in tests.
  Residual risk: a reused parent pid keeps an orphan record from being swept until that pid is gone too.
- **Hard stop (R3).** A kill (cap, cancel, `killAll`) arms a grace timer (5 s). If the child has not closed or exited by
  then, or had no pid to kill, the run is finished anyway with the kill's status (`cap-turns`, `cap-silent` or `cancelled`) and
  an error note, and its slot is freed. A child that never started (error event, code 127) finishes at once, also when `kill()` is called on it.
- A synchronous failure to start the process ends the record `error` at once (m5). A result lists the first 20
  `Touched` paths and "and N more" (m6). On POSIX the run also ends on the `exit` event if `close` has not come 500 ms later (m9).
- `subagent_cancel(id)`: stops the process; status `cancelled`. The tool's abort signal does the same
  for a run that waits for it.
- **Run records.** `<home>/workers/<id>/run.json` (id, agent, unit, project, status, turns, session
  file, touched files, times) is written at start and at every end, so a restarted session can
  continue, ask for results, and A08 can find a cut-off unit. The record holds the child's `pid` while it runs, and its owner (`parentPid`, `parentSession`). A record that cannot be written never
  fails a run. Finished records older than 30 days are pruned at startup (above).
- **Unit.** `<agent>|<spec>` when a spec is given, else `<agent>|<sha-1 of the task>` (A08).

## 7. Events (D32)

The runner writes no guard events. The guards of piece 2 write theirs.

## 8. Tests (written first, each seen failing)

Spawn, clock and file system are injected; a fake child plays recorded JSONL lines.

1. `buildChildArgs` for each role gives the model, tool list, session dir, `--no-skills`, `-e`, role
   file and fixed message; `explore` and `review` add `--no-context-files`; `inherit` omits `--model`.
2. The environment holds `QBIT_AI_CHILD=1`, role and run id; a worker also `QBIT_AI_SURFACES`.
3. The brief has Task, Spec and surfaces in order; a task over 8,000 bytes is refused.
   Verification findings, each seen failing first: `-e` before `--skill`/`--session`; control characters in spec,
   skills or surfaces refused and nothing spawned; `quoteForCmdShim` throws on CR/LF/NUL (B1); a worker with no
   surfaces gets `[]` (M1); `killAll`, the orphan sweep (kill only on a matching command line) and the
   `session_shutdown` handler (M2); the child gets relative surfaces (m2); a throwing spawn ends `error` (m5); Touched
   capped at 20 (m6); `.git`/`node_modules`/trailing space or dot refused (m7); POSIX `exit` fallback (m9; skipped on Windows).
4. A fake child that settles gives status `done`, the last assistant text as the report, the turn count.
5. A report over 2,000 bytes is cut and marked; the cap counts bytes, not characters.
6. A `turn_start` beyond the turn cap kills the child; status `cap-turns`; the session file is kept.
7. No output for the silent minutes kills it (fake clock); `cap-silent`; a running tool triples the limit.
8. The `write` and `edit` calls of the events become `Touched`; a `read` does not.
9. A non-zero exit with no settled event is `error` with the stderr tail; a final assistant message
   with an error stop reason (quota) is `error` carrying the provider's message.
10. A third run while two run is refused with the exact text; after one ends it is accepted.
11. `subagent_continue` on a `cap-turns` run spawns with `--session <file>` and the touched files in
    the prompt; on a `done` or running run it is refused; a successful continue ends `done`.
12. `subagent_cancel` kills and gives `cancelled`; the abort signal does the same.
13. `run.json` is written; a new runner over the same home finds the cut-off unit and can continue it.
14. A bad `agent` is refused with the valid names; `models` and `caps` from the settings file override
    the defaults and a wrong type is ignored.
15. In a process with `QBIT_AI_CHILD=1` the extension registers no tool.
16. The real spawn, with a stand-in command that echoes events, reads LF-framed lines, including a
    line split across two chunks and a `U+2028` inside a string.
17. Review findings, each seen failing first: two runners on one home, the second never kills or rewrites the first's live worker, and sweeps it
    once its parent is dead (R3-startup-sweep); the sweep is asynchronous, makes one lookup for all pids and prunes records older than 30 days,
    only finished ones (R4-001); a child that ignores the kill is finished after the grace period, a child that exits in time clears the timer, the real
    spawn with a missing folder reports code 127 and `kill()` on it finishes (R3-kill-noop); the prune never deletes outside or other than the folder read (id `../x`, id differing from its folder), a run continued during the lookup keeps its pid and status, and registration completes while the lookup is pending (behavioral test, replaces the source grep).

## 9. Smoke check (2026-11-28, real Pi)

`pi --mode rpc` with this package, model `claude-bridge/claude-haiku-5-5`, a temp folder holding `a.txt`. The
prompt asked for one `subagent_run` (`explore`) to read `a.txt` and try `.env`. Result: the child ran with the
default model `claude-haiku-5-5` (bare id resolved), 2 turns, 34 s in all; the answer came back as the tool result
(`status done`); the events log holds an A12 denial with `child: true` from the child's read of `.env`, which shows
`QBIT_AI_CHILD=1` and the `-e` package load reached the child. A second call of the same arguments with
`--session <file>` answered from the earlier turn (the same session continues). R45 checked in real Pi on the JSON stream of two one-line runs of the same command: with `QBIT_AI_CHILD=1` the system
prompt has no "qbit-ai core" and no `subagent_run`; without it, both appear. Not run for real: two workers at
once, a cap, the Windows tree kill, `worker` writing files.

## 10. Known limits

- A write by `bash` in a worker is not seen (`Touched`, surfaces).
- The caps are estimates; a model that is slow but not silent can run long inside them.
- No automatic fallback of model at a cap or quota (D21): one question to the owner.
- The package is loaded in the child with `-e`; a package also installed in the home's settings
  would load twice. The launcher is the supported start (D25).
- Tool names `subagent_*` are the same as gentle-pi's; both packages in one home would clash.
- Not measured: cost and wall time of full delegation for qbit-ai (D9).
