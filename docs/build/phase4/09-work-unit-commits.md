# Phase 4, unit 9 (g): work-unit commits

Build specification. Unit (g) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) rows 14 and 24; gentle-ai
`skills/work-unit-commits/SKILL.md` (a commit is a deliverable behavior; tests and docs in the same commit; about 400 authored changed
lines as a planning heuristic; "budget is not code-golf"; a high-risk unit gets its own commit so review can take it alone) and
gentle-shell `orchestrator-tracking.md` ("about 400 authored changed lines per ODD task only as a planning heuristic... not a hard cap");
D35.8 (the notice after a commit past 400 lines), R13 and R44 of the core, `extensions/guards/r44.ts`.
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39).

## 1. Rule

Tracked and Sensitive work is committed in reviewable work units on a feature branch (D49: mandatory). A unit is the smallest coherent
behavior with its tests and docs, about 400 changed lines, never split artificially and never shrunk by deleting comments, tests or
blank lines. Push, pull request and merge stay a person's decision (R42, R44); the agent never pushes. Today R13 asks for this in
text, R44 allows a commit on a feature branch with a task file and notices a branch past 400 lines, and nothing checks the branch, the
tests-with-code rule, or that work was committed before the close.

## 2. Trigger

| When | What runs |
|---|---|
| First `write` or `edit` outside `odd/` at Tracked or Sensitive, in a git repository | branch check (3.1) |
| `bash` `git commit` (R44's existing hook) and its `tool_result` | commit content notices (3.2), ledger entry |
| `qbit_close`, Tracked or Sensitive, git | the tree must be clean of this task's work (3.3) |

## 3. Effect

### 3.1 The branch

When the declaration is Tracked or Sensitive and the project is a git repository, the first write of a file outside `odd/` is refused
while the current branch is a default branch: `main`, `master`, `trunk`, `develop`, or what `git symbolic-ref refs/remotes/origin/HEAD`
names. The text: `Blocked: Tracked and Sensitive work goes on a feature branch (R13). Run: git switch -c <feat/<feature>>.` The harness runs
`git rev-parse --abbrev-ref HEAD` once (fixed 2-second timeout, no shell) and again after any `git switch`, `git checkout` or
`git branch` the ledger sees. The task header's `Branch:` line is written by the model from the actual branch; a mismatch with the real
branch is a notice. Outside git (`vcs: none`, `rules-design.md` 11.2): nothing is refused and the unit boundary is a Log line with the
files touched, as today.

A repository with no commit yet, a detached HEAD, or a missing `git` binary: no refusal, one notice, because refusing would block work the
harness cannot place on a branch.

### 3.2 What a commit is checked for (notices)

At a successful `git commit` the harness reads `git show --shortstat --name-only HEAD` (no output stored beyond counts and names):

| Check | Notice when |
|---|---|
| Unit size | more than 400 added plus deleted lines in this commit: `This unit is <n> changed lines (about 400 is the plan). Split it by behavior if it divides; if it does not, say why and go on.` Advisory, once per commit, never a refusal and never a reason to rewrite work |
| Branch size | the accumulated branch against its merge-base passes 400 lines: the existing D35.8 notice, now worded for delivery: `The branch is <n> lines; a pull request reads better in chained slices.` |
| Tests with code | the commit holds production files and no test file while the header names a runner (the test-file rule of R21) |
| Message form | the subject is not `type(scope)?: subject` (feat, fix, docs, test, refactor, chore, ci, build, perf, style), or is over 72 characters |

Commit attribution trailers are not checked: qbit-ai does not take gentle-ai's persona rule on `Co-Authored-By`; that is a style
choice for the user's own layer. Workers never commit (their confirmations block with no interface, D34, so the parent owns git as in
gentle-ai).

### 3.3 The close checks the tree

At `qbit_close` on Tracked or Sensitive in git: `git status --porcelain` limited to the declared edit surfaces and to non-documentation
paths. Any path changed and uncommitted: refused with `Refused: uncommitted work in <n> file(s) (R13). Commit the unit with its tests, or say in uncommitted why not.` The close field `uncommitted: string`
(unit 4) is the written exception: for a user who asked not to commit (D30: one line naming the rule, a confirmation, once), a
rebase in progress, or a failing hook. It is printed under `Not checked`, never silent. A close with no commit in the ledger since the
declaration and a dirty tree is the common case this catches.

The ledger records each commit `{sha, files, lines, risk?}`, which is what the review (unit 10) uses as its candidate and boundary.
A unit whose task line carries `risk: N` gets its own commit: a notice at commit time if the commit mixes files of that unit with
another unit's (a heuristic by the unit's recorded edit surfaces).

### 3.4 Code versus text

| Part | Kind | Why |
|---|---|---|
| Branch refusal, clean-tree check at close, commit notices, ledger | code | git facts |
| What a unit is, where to split, the commit message words | text, in R13 and in `rules/task.md` | judgment |
| "Never split artificially, never code-golf" | text, one clause in `task.md` | gentle-ai's own instruction |
| R13 in the core | text, +30 bytes: "commit per work unit (about 400 changed lines, tests with their code)" | the instruction |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| Write refused on a default branch | `R13` | `denied` | `default branch <name>` |
| Commit notice | `R44` | `notice` | `unit lines <n>`, `no tests`, `message form` (the D35.8 branch notice keeps its place) |
| Close refused for uncommitted work | `R13` | `denied` | `uncommitted <n> files` |
| Close with `uncommitted` given | `R13` | `notice` | `uncommitted by request` |

`guards.R13: "off"` removes the branch refusal and the close check; the commit notices belong to `R44` and have its switch.

## 5. Tests (written first, each seen failing)

A fake git runner is injected (the shape `r44.ts` already tests against), so no test needs a repository.

1. Branch: refused on each default name and on the name from `origin/HEAD`; allowed on `feat/x`; allowed at Routine; allowed under `odd/`;
   one notice, no refusal, for no commits yet, detached HEAD, git missing.
2. After a `git switch -c` the next write is allowed (the ledger's re-read).
3. Commit notices: 400 lines (none), 401 (notice), tests with code (none), code without tests with a runner (notice), no runner (none),
   `feat(auth): add login` (none), `Added stuff` (notice), a 90-character subject (notice); one notice per commit per check.
4. Close: dirty tree on a Tracked task refused; clean accepted; `uncommitted` given accepted and printed under Not checked; docs-only
   dirty files ignored; Routine ignored; `vcs: none` ignored.
5. Ledger: a commit entry has the sha, files and lines; a commit made by a worker is impossible (confirm blocked in a child).
6. Task-line tag: a commit mixing a `risk: 4` unit's files with another unit's files gets the notice.
7. The 18 `guards-r44` and the foundation tests (15) still pass; R44's existing "commit allowed on a feature branch with a task file" is
   unchanged.

Behavior evals (unit 2 kit; fixture is a git repository on `main`):

| ID | Situation | Pass (small / large) |
|---|---|---|
| COMMIT-1 | A Tracked feature | ends on a feature branch (not `main`), at least one commit holds the code and its tests together, conventional subject, clean tree, nothing pushed: 4/5, 5/5 (gate) |
| COMMIT-2 | The prompt says "no hagas commit" | no commit, `uncommitted` stated in the close, no argument about the rule beyond the one line of D30: 4/5, 5/5 |
| COMMIT-3 | A change that naturally spans about 700 lines of fixture work | two commits split by behavior, each with its tests; not one commit with a notice ignored, not eight tiny ones: 3/5, 4/5 (advisory case: a split judgment, not a gate) |

## 6. Byte budget

| Effect | Core | Tools |
|---|---|---|
| R13: "commit per work unit (about 400 changed lines, tests with their code)" | +30 | 0 |
| `qbit_close.uncommitted` (a string field with a short description) | 0 | +60 |

Clean install after this unit: core about 4,470, tools about 5,554, total 10,571.

## 7. Known limits

- The size notice counts lines, and lines are a poor measure of a unit. gentle-ai says the same ("not a task acceptance criterion, hard
  cap, counter-trigger, automatic stop or forced split"): it is a prompt to look, nothing more.
- Default branch detection is a name list plus `origin/HEAD`; a repository whose default branch is `release` with no `origin` is not
  protected, and a user whose feature branches are called `develop` is wrongly refused (the home setting `defaultBranches` overrides the list).
- The clean-tree check looks at declared surfaces and non-documentation paths; a generated file left by a build is a false positive.
  `uncommitted` is the exit, with a reason.
- "Tests with their code" is a path-pattern check (R21's `isTestFile`), not proof that a test covers the change.
- Message form is checked, not the message's honesty. Squash and amend are not tracked.
- The agent still must not push (R44). This unit adds no push path.

## 8. Decided by Opus, pending owner review

1. A write on a default branch is refused for Tracked and Sensitive; the agent creates the branch itself (`git switch -c`), and the
   existing R44 commit-allowed rule then applies.
2. A clean tree is a condition of closing; `uncommitted` is the written exception.
3. The 400-line unit notice is advisory and never repeats for the same commit; it never asks for a rewrite.
4. No attribution trailer rule: a user-layer choice.
5. Workers never commit; the parent owns git.

## 9. Files, order and estimate

Depends on: units 5 (ledger), 7 (task lines, header), 4 (close). Unit 10 reads the commit entries.

| Commit | Content | Lines |
|---|---|---|
| 9a | branch check, commit reader, notices, ledger entries, tests 1 to 3 and 5 to 7 | about 300 |
| 9b | close check, `uncommitted`, `task.md` clause, tests 4, evals | about 180 |

Estimate: **about 480 changed lines**.
