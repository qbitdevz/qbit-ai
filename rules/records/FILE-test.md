---
id: FILE-test
kind: text
layer: detail
order: 20
file: test.md
max: 920
---
## detail
# Test first (R19, long form)

Source: docs/design/rules-design.md section 4.3 and the R19 text of section 7. Only what the design states is written here.

1. For each S# and each RN at stake, one failing test, named after the RN. Watch it fail (RED).
2. One test per existing command that shares the changed code, proving its old behavior. The differential method: a copy of the base in scratch, never `git stash`.
3. Scratch lives outside the worktree and is never deleted by a worker (R21). With no git, the copy is of the edit-surface files, taken before the first write.
4. Known environmental failures are reported, not hidden.

No runnable test or no clear outcome: say why, run the nearest check, never invent a runner. Never invent RED/GREEN.

Exit: RED observed and written on the Tasks line, or the exception stated.
