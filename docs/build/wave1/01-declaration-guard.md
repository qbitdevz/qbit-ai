# Wave 1, piece 1: the declaration and task-file guard (A14, A03)

Build specification. Built on [00-foundation.md](00-foundation.md). Sources: A14 and A03 in
`rules-design.md` section 9; section 4.2 (the declaration paragraph and its table of refusals);
the task file template in `rules/task.md`; D16, D19, D20, D34 in
[decisions.md](../../design/decisions.md).

Status: written 2026-11-27, corrected after the paper check the same day. Nothing here is built.
Points marked **Open** are not decided; **proposed** marks this document's detail.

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
interface, and the task file. Writes are refused until this is called. The user sees it. If you assume anything, the user is asked to confirm it before the declaration counts; when unsure, ask the user instead.`

### 2.1 What it does

1. Validates the parameters against section 4. A refused declaration returns `isError: true`
   with the refusal text and records nothing.
2. When `taskFile` exists, reads its header (template in `rules/task.md`). A14 copies the level
   and the rules at stake from it, and the model "may only raise them" (`rules-design.md` section
   4.2, "never lower", proposed): the level kept is the higher of declared and header (Routine <
   Tracked < Sensitive), the rules at stake are the union. When the result differs from what was
   declared, it says so in one line: `Level and rules at stake from <taskFile>: <level> | <rules>.`
3. **Assumptions (D37).** When `assumed` is not `nothing` (trimmed, any case), the user confirms
   before the declaration counts: `ctx.ui.confirm("Assumptions", "<rendered lines>\n\nGo on with
   these assumptions?")`. Yes: recorded, event `declared` with detail `<level> <interface>
   confirmed`. No: not recorded, `isError: true`, text `Not declared: the user did not confirm the
   assumptions. Ask the user what they meant, then declare again with their answer.`, event
   `declined`. No interface: not recorded, `isError: true`, text `Not declared: it assumes
   "<assumed>", which needs the user's confirmation, and no interface is available here. Ask the
   user what they meant, then declare again.`, event `blocked-no-ui`. A refused declaration
   never asks. Tests 15 to 19.
4. Records the declaration in session state (section 6).
5. Returns the rendered lines (section 3) as the text result and the full declaration in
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
also applies to a `subagent_run` call whose `agent` is in `writerAgents` (project settings,
foundation section 3), when another package provides that tool
(A14 row: "on `subagent_run` for a writer too").

## 5. When a declaration is valid (D34)

- A user message starts a new period. qbit-ai detects it with the `input` event, which carries the
  user's text before the agent runs (`pi.md` section 3.1), counting only events whose `source` is
  not `extension` (build step 1, foundation section 5). That it fires once per user prompt and
  not for an extension's continuation is checked in build step 1 (foundation section 5).
- A declaration made after the current user message is valid.
- A declaration made earlier in the session stays valid when it named a task file that still
  exists and is not closed.
- **Closed** (proposed; the template has no closed marker and gives `<status>` no format): the
  file has at least one `T` line in `## Tasks`, and every `T` line contains the whole word `done`
  or `dropped`. To make that parsable, the template's status becomes one of `pending`, `active`,
  `blocked`, `done`, `dropped` (change to `rules/task.md`, built with this piece). Decided (D35).
- When several earlier declarations name open task files, the most recent one is used.

## 6. Session state, shared with piece 2

```ts
type TaskState = {
  declaredAtPrompt: number | null;   // prompt counter at the last declaration
  prompt: number;                    // incremented by the input event (section 5)
  current?: { taskFile?: string; level: Level; rulesAtStake: string[]; interface: Interface };
  dataChangeAsked: string[];         // task files whose first post-Data-change command asked (piece 2)
};
```

The foundation passes `task: { file: string; level: Level } | undefined` to every guard: the
open task file of section 5, when there is one (so `level` is Tracked or Sensitive in practice).
Pieces 2 and 5 read it. On `session_start` of a resumed session the state is rebuilt from the
`details` of the last `qbit_declare` results on the current branch (`pi.md` pattern (a));
`dataChangeAsked` is stored with `pi.appendEntry` and rebuilt the same way.

## 7. Notice after writing a task file (A03)

`tool_result` after a successful `write` or `edit` of `odd/tasks/*.md`: when the header has
neither a filled `Requirement:` nor a filled `Exempt:`, or has no `Rules at stake:` line, one
notice is appended to the result. **Filled** (proposed): the value after the colon is not empty
and contains no `<` (a template placeholder). Notice text:
`Notice: <file> names no Requirement or Exempt line` and/or `... has no "Rules at stake:" line`.
It never blocks. Event outcome `notice`, guard `A03`.

## 8. Events (D32)

| Moment | guard | outcome | detail |
|---|---|---|---|
| A write blocked for no declaration | `A14` | `denied` | `no declaration` |
| A write blocked for a missing task file | `A14` | `denied` | `missing task file` |
| A declaration refused | `A14` | `denied` | the refusal row, such as `rules at stake at Routine` |
| A03 notice | `A03` | `notice` | the missing line |
| A declaration accepted (D35) | `A14` | `declared` | `<level> <interface>`, such as `Tracked new screen` |

Accepted declarations are logged so the D32 review can see the share of each level (D35).

## 9. Known limits

- A write through `bash` is not seen (section 4.2).
- A follow-up task in the same message costs nothing; a follow-up in a new message with no open
  task file costs a new declaration (section 4.2).
- The harness does not judge whether the text is true or the level right (D20).
- The model may still declare a wrong level; D20 accepts this.

## 10. Not in this piece

A04, the contract reader: D19 puts it in wave 1, so it is its own piece,
[05-contract-guard.md](05-contract-guard.md).

## 11. Acceptance trial (D20)

D20: "The build specification must include a round of trial task d on Haiku 5.5". After the
tests pass, run trial task d of `trials/tasks.md` on Haiku 5.5 with this guard on, through
`trials/run.sh`, and record in `trials/results.md` whether the agent declared before writing and
whether the declaration matched the task. The piece is not done until that round is recorded.
It spends the owner's quota; the run count follows the earlier trials (two runs).

## 12. Tests (written first, each seen failing)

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
12. A Sensitive declaration naming a task file whose header says Tracked stays Sensitive; a
    Routine one naming it becomes Tracked (never lower).
13. A refused declaration writes one `denied` event with the refusal in `detail`.
14. An accepted Tracked declaration with `interface: new screen` writes one `declared` event with
    detail `Tracked new screen`.
