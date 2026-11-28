# Wave 1, piece 0: the shared guard foundation

Build specification. A builder implements this document without reading the design. Sources:
D15, D19, D32, D34 in [decisions.md](../../design/decisions.md); `rules-design.md` sections 9,
11.2, 11.3. Every guard of wave 1 (pieces 1 to 5) is built on this piece, so it is built first.

Status: written 2026-11-27, corrected after the paper check the same day. Nothing here is built.
Points marked **Open** are not decided. Points marked **proposed** are this document's detail,
not an owner decision; a builder follows them unless the owner changes them.

## 1. What it is

One Pi extension module that registers, once, the handlers `session_start`, `input` (piece 1
section 5), `tool_call` and `tool_result` (piece 1 section 7), and the tool `qbit_declare`
(piece 1 section 2), and runs the wave 1 guards in a fixed order. Each guard is a pure function; the module is the only
code that touches Pi (11.3: "every call into Pi goes through one thin module").

```
extensions/qbit-guards.ts          Pi wiring only: handlers, ctx.ui.confirm, event writing
extensions/guards/types.ts         GuardInput, GuardVerdict, GuardEvent
extensions/guards/settings.ts      reading and validating settings (section 3)
extensions/guards/events.ts        the event log (section 4)
extensions/guards/tools.ts         tool-name normalisation and path extraction (section 5)
extensions/guards/<id>.ts          one file per guard (pieces 1 to 5)
test/guards-*.test.ts              node --test, no Pi process needed
```

`package.json` `pi.extensions` gains `./extensions/qbit-guards.ts` next to `qbit-core.ts`.

## 2. The guard contract

```ts
type GuardInput = {
  tool: string;            // normalised name (section 5)
  input: Record<string, unknown>;
  paths: string[];         // absolute, normalised (section 5)
  command?: string;        // bash only
  cwd: string;
  projectRoot: string;     // git top level, or cwd when vcs is none
  vcs: "git" | "none";
  isChild: boolean;        // section 6
  settings: Settings;
  task?: { file: string; level: "Routine" | "Tracked" | "Sensitive" };  // piece 1 section 6
};

type GuardVerdict =
  | { kind: "allow" }
  | { kind: "deny"; id: string; reason: string }               // never asks
  | { kind: "confirm"; id: string; title: string; question: string; reason: string };
```

Order in one `tool_call` (proposed): settings protection (F0, section 3), credential guard (A12),
shell guard (R44), interface guard (A15), declaration guard (A14), contract guard (A04). The first verdict that is not `allow` decides; later guards do not run.

The module turns a verdict into Pi's answer:

| Verdict | `ctx.hasUI` | Result | Event outcome |
|---|---|---|---|
| allow | any | nothing returned | none |
| deny | any | `{ block: true, reason }` | `denied` |
| notice (from a guard, never blocks) | any | the text is appended to the call's `tool_result` (proposed) | `notice` |
| confirm | true, user says yes | nothing returned | `confirmed` |
| confirm | true, user says no | `{ block: true, reason: "The user declined: <question>" }` | `declined` |
| confirm | false | `{ block: true, reason: <no-UI reason> }` | `blocked-no-ui` |

No interface means `ctx.hasUI` is false: print and json modes, and workers. RPC mode forwards
dialogs, so `hasUI` is true there (`pi.md` section 3.1, `ctx.ui`); D34's mention of RPC is read
that way. No-UI reason, verbatim (D34): `Needs the user's confirmation: <question> No interface is
available here, so it was not run. Ask the user; if they agree, it runs from a session that can
ask them.`

A guard switched off by setting (section 3) is skipped and writes nothing.

## 3. Settings (D15)

D15: a protection in code "is switched off only by an explicit named setting, never by a sentence
in the personal file". `rules-design.md` section 9: every code rule has a `guards.<ID>` setting.
The file names, paths and keys below are proposed. Two files, both JSON:

| File | May contain | Owner |
|---|---|---|
| `<qbit home>/settings.json` (default `~/.qbit-ai/agent/settings.json`) | `guards.<ID>: "on" \| "off"` for `A03`, `A04`, `A12`, `A14`, `A15`, `R44`, `F0` | the user |
| `<project root>/.qbit/settings.json` | `interface.extensions`, `interface.exclude` (piece 4); `writerAgents` (pieces 1 and 5), default `["worker", "gentle-ai-worker", "jd-fix-agent"]`; `contract.path` (piece 5) | the user |

- **Prose never switches a guard off.** A personal rule that would switch off a guard does not
  (D15 second point, unchanged by D28; `rules-design.md` section 10, contradictions table). A
  request in the user's own message against a guard (D30) does not lift it either: D30's detail
  says "a protection enforced in code keeps its own confirmation or setting".
- Missing file or missing key: every guard is on; lists take their defaults.
- A project file cannot switch a guard off (proposed). A `guards` key there is ignored and the session start
  message names it once: `.qbit/settings.json: "guards" is ignored here; guards are switched
  off only in <home settings path>.` Reason: the agent writes inside the project.
- A file that does not parse: every guard on, defaults, one line at session start naming the file
  and the parse error.
- **F0 (decided, D35):** both settings files are protected: a `write` or `edit` on either path is
  denied before any guard, reason `Settings files are edited by the user, not the agent. Tell the
  user the exact change to make.`, event guard `F0`. Reason: a guard the agent can switch off by
  editing a file is not a protection. Consequence: the user edits `interface.exclude` and the
  other project keys by hand. Known limit: a shell write is not seen. The owner confirms F0 or
  drops it.
- Settings are read at `session_start` and reread when either file's modification time changes.

## 4. The event log (D32)

D32: "Built from wave 1: every guard writes its event from the first version." D32 leaves the
event format, the log place and the review open. **Everything in this section is proposed** so
wave 1 can write data; the D32 design pass may change it, and the version field `v` lets a later
reader tell the formats apart. Decided (D35): kept for wave 1 until the D32 design pass.

- **Place.** `<qbit home>/events/<YYYY-MM>.jsonl`, one JSON object per line, append only.
- **Line**, all fields required unless marked:

```json
{"v":1,"ts":"2026-11-27T19:40:12.345Z","guard":"A12","outcome":"denied",
 "tool":"read","project":"D:/Proyectos/x","session":"<pi session id>","child":false,
 "detail":"matched .env*"}
```

- `outcome` is one of `denied`, `confirmed`, `declined`, `blocked-no-ui`, `notice`, `error`,
  `declared` (piece 1 section 8).
- `detail` is at most 200 characters and never holds file contents, command output or a secret.
  The credential guard writes the matched pattern, not the path (piece 3).
- **Never in the way.** Writing the event happens after the verdict is decided. A failed write
  never changes the verdict; the first failure in a session prints one line
  `qbit events: not written (<error>)` and later failures are silent.
- **Cap.** A month file over 5 MB is not appended; one line at session start says so. Retention
  is the review's decision (D32 open).
- **Open:** the review that reads the log and writes proposals (D32); nothing in wave 1 reads it.

## 5. Tool names and paths

- **Names.** (proposed) A tool name is normalised by removing a leading `mcp__custom-tools__` and lower-casing.
  Guards match the normalised names `read`, `write`, `edit`, `bash`, `grep`, `find`, `ls`.
- **Open, to verify first:** whether `tool_call` sees bridge names `mcp__custom-tools__*`
  (`rules-design.md` open point 6). Build step 1 is a session check: one `read` through the bridge
  with a logging handler, recording the name `tool_call` receives. If the name has another shape,
  section 5 is amended before any guard is built. The same check records whether `input` fires
  once per user prompt and not for an extension's continuation (piece 1 section 5).
- **Result of build step 1 (2026-11-27, probe `trials/probe/event-log.ts`, Haiku 5.5 through the
  Claude bridge, print mode, qbit home):** `tool_call` received the plain names `read` and `bash`
  with input keys `path` and `command`; no `mcp__custom-tools__` prefix appeared. The
  normalisation stays as a harmless fallback. `input` fired once for the prompt, with `source:
  "interactive"` even in print mode, before `before_agent_start`. Pi's docs say a message sent with
  `pi.sendUserMessage` reaches `input` with `source: "extension"`, and an `agent_before_settle`
  continuation goes back to the agent start without passing `input` (extensions.md, the agent
  lifecycle chart). So piece 1 counts an `input` as a new user message only when its `source` is
  not `extension`. Not observed: an interactive session with two prompts, and a real continuation.
- **Paths.** Taken from `input.path`, `input.file_path`, `input.paths` (array) when present.
  Relative paths resolve against `ctx.cwd`. Separators become `/`; on Windows the comparison is
  case-insensitive and a drive letter is upper-cased. `~` expands to the home directory.
- **Bash.** `command` is passed raw; each guard parses what it needs (pieces 2 and 3). A guard
  never runs the command.

## 6. Child processes

A worker started by qbit-ai's runner carries `QBIT_AI_CHILD=1` (the name is proposed) (R45; `rules-design.md` 11.3: "qbit-ai's
own runner sets its own marker"). `isChild` is true when it is set. It exempts the process from
A14 and A04 only; A12, R44 and A15 apply in every process. A child has no task state, so in a
child every data command of piece 2 section 5 is denied and every confirmation blocks (no UI).

Decided (D35): a worker started by another runner (gentle-pi's `GENTLE_PI_AGENTS_CHILD`) is not a
child; only `QBIT_AI_CHILD` counts.

## 7. Failure inside a guard

Pi blocks a tool when a `tool_call` handler throws (`pi.md` §3.1, fail-safe). The module catches
each guard's exception itself and returns
`{ block: true, reason: "qbit guard <ID> failed: <message>. The call was not run." }`, writes an
`error` event, and the first failure in a session also prints `guards: <ID> failed (<message>)`.

Decided (D35): a guard that throws fails closed (the call is blocked). This replaces the "guards
off: <reason>" wording of `rules-design.md` 11.3.

## 8. Session start

At `session_start` the module, once:
1. runs `git rev-parse --show-toplevel` in `ctx.cwd`; success gives `vcs: git` and the project
   root, failure `vcs: none` with the root at `cwd` (11.2);
2. reads the settings (section 3), and rereads them on any later call when either file's
   modification time changed;
3. prints at most one line when something is off: a guard set `off`, a settings parse error, the
   event cap reached. Nothing is printed when all is normal.

## 9. Tests (written first, each seen failing)

1. A deny verdict returns `{ block: true, reason }` and writes one `denied` line.
2. A confirm verdict with a fake `ui.confirm` returning true allows and writes `confirmed`; false
   blocks with `The user declined: <question>` and writes `declined`.
3. A confirm verdict with `hasUI: false` blocks with the exact no-UI reason and writes
   `blocked-no-ui`.
4. `guards.A12: "off"` in the home file skips A12 and writes nothing; the same key in the project
   file is ignored and named once at session start.
5. A settings file that does not parse leaves every guard on and names the file.
6. `write` on either settings path is denied with the exact reason, event guard `F0`.
7. An unwritable events folder leaves the verdict unchanged and prints the one line once.
8. A guard that throws blocks with the exact failure reason and writes `error`.
9. `mcp__custom-tools__Read` normalises to `read`; `C:\x\.ENV` and `c:/x/.env` compare equal on
   Windows; a relative path resolves against `cwd`.
10. Order: a call that both credential and interface guards would stop is stopped by A12 only.
11. A settings file changed during the session is reread on the next call.
12. `~/x` expands to the home directory; `session_start` in a git folder gives `vcs: git` and the
    top level, outside one `vcs: none` and `cwd`.
13. With every guard on and a valid settings file, `session_start` prints nothing; with
    `guards.R44: "off"` it prints one line naming it.

## 10. Not in this piece

The guards themselves (pieces 1 to 5), the D32 review, retention, memory (D24, D33), and shell
writes, which no wave 1 guard sees.
