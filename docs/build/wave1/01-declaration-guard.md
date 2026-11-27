# Wave 1, piece 1: the declaration and task-file guard (A14, A03)

Build specification. Built on [00-foundation.md](00-foundation.md). Sources: A14 and A03 in
`rules-design.md` section 9; section 4.2 (the declaration paragraph and its table of refusals);
the task file template in `rules/task.md`; D16, D19, D20, D34 in
[decisions.md](../../design/decisions.md).

Status: written 2026-11-27. Nothing here is built. Points marked **Open** are not decided.

## 1. Rule

D20: "the harness blocks that first write until the declaration exists, and shows it to the
user". D34 fixes the frequency: "one declaration before the first write after each user message,
unless an earlier declaration in the session named a task file that still exists and is not
closed". D20: the harness does not judge the text; it refuses four mechanical cases (section 4).

Primary session only: a process with `isChild` true does not run this guard (R45). Switched off
only by `guards.A14: "off"` (D15).

## 2. The tool `qbit_declare`

Registered by the extension with `pi.registerTool`. Parameters:

| Name | Type | Required |
|---|---|---|
| `understood` | string, non-empty | yes |
| `assumed` | string; `"nothing"` when nothing is assumed | yes |
| `level` | `"Routine" \| "Tracked" \| "Sensitive"` | yes |
| `rulesAtStake` | string array of `RN-nn`; empty means none | yes |
| `interface` | `"none" \| "existing screen" \| "new screen"` | yes |
| `taskFile` | project-relative path under `odd/tasks/` ending in `.md` | when `level` is not Routine |
| `reason` | string, the reason for the level | yes; may be empty only at Routine |

Tool description, verbatim: `Declare what you understood before the first write of a task: what
you understood, what you assume, the level, the business rules at stake, whether it touches an
interface, and the task file. Writes are refused until this is called. The user sees it.`

### 2.1 What it does

1. Validates the parameters against section 4. A refused declaration returns `isError: true`
   with the refusal text and records nothing.
2. When `taskFile` exists, reads its header (template in `rules/task.md`): the `Level:` and the
   `Rules at stake:` values replace the declared ones (A14: "copies level and rules at stake from
   the task file header"). When they differ, the result says so in one line:
   `Level and rules at stake taken from <taskFile>: <level> | <rules>.`
3. Records the declaration in session state (section 6).
4. Returns the rendered lines (section 3) as the text result and the full declaration in
   `details`, so the state can be rebuilt on resume.

**Recall.** A14 says the result carries the memory recall (`rules-design.md` section 10). Memory is
not in wave 1; the result carries none until the memory piece is built (D24, D33).

## 3. What the user sees (D20, section 4.2)

The tool result is shown to the user as is, rendered by the tool's own result renderer:

```
Understood: <understood>  Assumed: <assumed>
Interface: <interface>                              (only when not none)
Level <level> | RN <ids or none> | <reason>         (only at Tracked and Sensitive)
```

The agent does not print these lines itself.

## 4. Refusals

### 4.1 Of the declaration (section 4.2 table)

| Refused when | Text | Source |
|---|---|---|
| `rulesAtStake` non-empty and `level` Routine | `Refused: business rules are at stake (<ids>), so the level is at least Tracked.` | D16 |
| `interface` is `new screen` and `level` Routine | `Refused: a new screen adds behavior a person can see, so the level is at least Tracked.` | section 4.2 |
| `level` Tracked or Sensitive and `reason` empty | `Refused: a Tracked or Sensitive task needs a reason for its level.` | section 4.2 |
| `level` not Routine and `taskFile` absent or not under `odd/tasks/` | `Refused: a Tracked or Sensitive task names its task file under odd/tasks/.` | R13 |

A missing task file is not a refusal of the declaration: the agent writes it next (section 4.2:
the refusal is "a write outside `odd/`").

### 4.2 Of a write (`tool_call` on `write` and `edit`)

| Blocked when | Text |
|---|---|
| No valid declaration (section 5) | `Blocked: call qbit_declare before the first write of this task.` |
| The valid declaration is Tracked or Sensitive, its task file does not exist, and the path is outside `<project root>/odd/` | `Blocked: the task file <taskFile> does not exist yet. Write it first.` |

Writes under `odd/` are always allowed once declared, so the task file can be created. The guard
also applies to a `subagent_run` call whose `agent` is in `declaration.writerAgents` (project
settings, default `["worker", "gentle-ai-worker"]`), when another package provides that tool
(A14 row: "on `subagent_run` for a writer too").

## 5. When a declaration is valid (D34)

- A user message starts a new period. qbit-ai detects it with `before_agent_start`, which fires
  once per user prompt.
- A declaration made after the current user message is valid.
- A declaration made earlier in the session stays valid when it named a task file that still
  exists and is not closed.
- **Closed** (proposed; the template has no closed marker): every `T` line in `## Tasks` has the
  status `done` or `dropped`, and the file has at least one `T` line. **Open:** the owner confirms
  or names another marker.
- When several earlier declarations name open task files, the most recent one is used.

## 6. Session state, shared with piece 2

```ts
type TaskState = {
  declaredAtPrompt: number | null;   // prompt counter at the last declaration
  prompt: number;                    // incremented by before_agent_start
  current?: { taskFile?: string; level: Level; rulesAtStake: string[]; interface: Interface };
};
```

The foundation passes `task: { file: string; level: Level } | undefined` to every guard: the
open task file of section 5, when there is one. Piece 2 reads it for the commit rule and the
`Data change:` line. On `session_start` of a resumed session the state is rebuilt from the
`details` of the last `qbit_declare` results on the current branch (`pi.md` pattern (a)).

## 7. Notice after writing a task file (A03)

`tool_result` after a successful `write` or `edit` of `odd/tasks/*.md`: when the header has
neither a filled `Requirement:` nor a filled `Exempt:`, or has no `Rules at stake:` line, one
notice is appended to the result:
`Notice: <file> names no Requirement or Exempt line` and/or `... has no "Rules at stake:" line`.
It never blocks. Event outcome `notice`, guard `A03`.

## 8. Events (D32)

| Moment | guard | outcome | detail |
|---|---|---|---|
| A write blocked for no declaration | `A14` | `denied` | `no declaration` |
| A write blocked for a missing task file | `A14` | `denied` | `missing task file` |
| A declaration refused | `A14` | `denied` | the refusal row, such as `rules at stake at Routine` |
| A03 notice | `A03` | `notice` | the missing line |

An accepted declaration writes no event. **Open** (D32's review): whether accepted declarations
and their levels should be logged too, since the review may want the share of each level.

## 9. Known limits

- A write through `bash` is not seen (section 4.2).
- A follow-up task in the same message costs nothing; a follow-up in a new message with no open
  task file costs a new declaration (section 4.2).
- The harness does not judge whether the text is true or the level right (D20).
- The Haiku 5.5 trial D20 asks for has not run (`rules-design-checks.md` section 10).

## 10. Not in this piece

A04, the contract reader that checks the REQ and RN a task file cites: D19 wave 1 names the
declaration and the task-file guard, not A04. **Open:** its wave.

## 11. Tests (written first, each seen failing)

1. A `write` with no declaration is blocked with the exact text; after `qbit_declare` at Routine,
   the same write is allowed.
2. After a new user message, the Routine declaration no longer counts: the next write is blocked.
3. A Tracked declaration naming an existing open task file stays valid across user messages; once
   every `T` line is `done`, the next write after a new message is blocked.
4. A Tracked declaration naming a missing task file: `write src/a.ts` is blocked with the
   missing-file text, `write odd/tasks/x.md` is allowed, and after it `write src/a.ts` is allowed.
5. Each refusal of 4.1 returns `isError: true` with its exact text and records nothing.
6. A task file with `Level: Sensitive` and `Rules at stake: RN-02` overrides a declared Tracked
   with none, and the result names it.
7. The rendered result has the start line only at Tracked and Sensitive, and `Interface:` only
   when not none.
8. With `QBIT_AI_CHILD=1` the guard does not run: a write with no declaration is allowed.
9. `subagent_run` with `agent: "worker"` and no declaration is blocked; with `agent: "explore"` it
   is not.
10. Writing a task file with no `Requirement:`/`Exempt:` appends the A03 notice and writes a
    `notice` event; it does not block.
11. After a resumed `session_start`, a declaration from before the restart naming an open task file
    is still valid.
