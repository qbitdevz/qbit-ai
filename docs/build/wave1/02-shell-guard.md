# Wave 1, piece 2: the shell guard (R44)

Build specification. Built on [00-foundation.md](00-foundation.md); reads the session task state
of [01-declaration-guard.md](01-declaration-guard.md) section 6. Sources: R44 in `rules-design.md`
section 9 and section 4.4 items 3 and 6; section 11.2; D19 ("confirmation on push and destructive
actions"), D34 in [decisions.md](../../design/decisions.md); the gentle-shell lists in
`docs/reference/gentle-shell.md` section 3.3.

Status: written 2026-11-27. Nothing here is built.

**Port (D36).** Built by porting gentle-pi 5.0.0 `lib/destructive-command-guard.ts` and `tests/destructive-command-guard.test.ts` (MIT; keep the notice
"Copyright (c) 2025 Mario Zechner" with the source path in each ported file). The lists and the
messages of this document win where they differ (D34, D35); every ported test that still applies
stays, and each difference is listed at the top of the ported file.

## 1. Rule

R44: "Hard denies and data-loss confirmations; data rewrite check (4.4); `git commit` allowed with
a Tracked or Sensitive task file on a non-default branch, else `ctx.ui.confirm`; push, rebase,
publish confirm; not a git repository: section 11.2."

D34: qbit-ai writes its own copy of the gentle-shell list. Applies to `bash` in every process.
Switched off only by `guards.R44: "off"` (D15). Decided (D35): the hard denies of section 3
stay on even then, as in gentle-shell, where configuration cannot lift them; the one exception to
the off setting of `rules-design.md` section 9.

Exemptions: none by process or mode; children are covered in section 4 and foundation section 6.

## 2. Reading a command

The command is split into simple commands on `;`, `&&`, `||`, `|` and newlines. In each, leading
`VAR=value` assignments and `sudo`, `env`, `command`, `nohup`, `time` are skipped; for `git`, the
options `-C <dir>` and `-c <k=v>` are skipped before the subcommand. Each simple command is
checked on its own; the strictest verdict of all of them wins (deny over confirm over allow).
Commands inside `$( )`, backticks and `bash -c "<...>"` are checked too, one level deep.

## 3. Hard denies (never asked, never lifted)

| Command | Matches |
|---|---|
| Recursive remove of a root | `rm` with `-r`/`-R`/`--recursive` (alone or in a cluster such as `-rf`) whose target is `/`, `/*`, `.`, `..`, `~`, `~/`, `$HOME`, `${HOME}`, or a drive root such as `C:\` or `/c/` |
| `git reset --hard` | any form |
| `git clean` with force | `-f`, `--force`, or a cluster containing `f` |
| Force push | `git push` with `-f`, `--force`, `--force-with-lease`, `--force-if-includes`, or a refspec starting with `+` |
| `chmod -R 777` (also `0777`, `a+rwx`, `ugo+rwx` and the like), `chown -R` | any target |

The `+refspec` form of force push is added to the gentle-shell list (proposed): it forces the same
way.

Reason: `Blocked: "<simple command>" can destroy work and is never run by the agent. If it is
really needed, the user runs it themselves.` Event outcome `denied`.

## 4. Confirmations (data loss and delivery)

Each asks `ctx.ui.confirm(title, question)`; without an interface it blocks (foundation section 2).
In a child process that means every one of them blocks, matching gentle-shell's "children cannot
authorize data loss".

| Command | Title |
|---|---|
| `git push` (not forced) | `Push` |
| `git rebase` | `Rebase` |
| `git branch -D` / `--delete --force` | `Delete branch` |
| `git reset` (not `--hard`), `git restore`, `git checkout -f`/`--force`, `git stash drop`, `git stash clear` | `Discard changes` |
| `rm` recursive on any other target | `Recursive delete` |
| `find` with `-delete` or `-exec rm` | `Delete files` |
| `git clean` (not forced; it normally refuses, but a config can allow it) | `Discard changes` |
| `npm publish`, `pi remove`; `pnpm publish`, `yarn publish` (added, proposed) | `Publish` / `Remove package` |

Question text: `Run "<simple command>" in <cwd>?`. Confirmed once applies to that one call only;
the next call asks again (D30's "the confirmation is not remembered").

## 5. Data rewrites (section 4.4 item 6)

A **data command** is:
- `psql`, `mysql`, `mariadb`, `sqlite3` whose SQL text (from `-c`, `-e` with or without a space,
  `--command=`, `--execute=`, the trailing argument, or a here-string) contains, case-insensitive, `UPDATE`, `DELETE`, `DROP`, `TRUNCATE`, `ALTER` or
  `INSERT ... ON CONFLICT ... DO UPDATE`; a `-f <file>` argument counts as a data command whatever
  the file holds;
- a migration run: `alembic upgrade|downgrade`, `prisma migrate deploy|reset|dev`, `prisma db
  push`, `drizzle-kit push|migrate`, `knex migrate:*`, `python manage.py migrate`, `rails
  db:migrate|rollback|reset`, `npx sequelize db:migrate*`.

For a data command:
1. No open task file (piece 1 section 6), or the task file holds no line starting `Data change:` →
   deny: `Blocked: "<simple command>" rewrites stored data. Add to the task file a "Data change:"
   line with a backup or export path, a dry run and a rollback, then run it again.`
2. The line exists but its backup path does not exist → deny. The backup path is the text after
   the word `backup` or `export` up to the next ` |`, trimmed (so a path may hold spaces): `Blocked: the backup
   "<path>" named in "Data change:" does not exist.`
3. Otherwise confirm, title `Data change`, question showing the full `Data change:` line and the
   command.

Section 4.4 also says: "When `Data change:` exists, confirm the first `bash` command that is not a
recognized read or test command." This piece does it once per task file: the first such command
after the line appears asks, title `Data change`, and later ones do not. Only a confirmed yes
marks it as asked (the confirm verdict's `onConfirmed`, stored through the runner with
`pi.appendEntry` so it survives resume); after a no, or with no interface, the next such command
asks again. A **read or test command**
is one whose first word is `ls`, `cat`, `head`, `tail`, `grep`, `rg`, `find` (without `-delete`),
`git status|log|diff|show`, `node --test`, `npm test`, `pnpm test`, `pytest`, `go test`, `cargo test`.

The line's format is the one in `rules/task.md`:
`Data change: backup <path> | dry run <result> | rollback <how>`. A line with one of the three
fields missing or empty counts as missing in step 1, and the deny text names the field.

## 6. Commits (R44, section 4.4 item 3)

In a git repository, a `git commit`:
- is allowed with no question when the session has an open task file at level `Tracked` or
  `Sensitive` (piece 1 section 6) and the current branch is not the default branch;
- otherwise confirms, title `Commit`, question `Commit on <branch> with no Tracked task file open?`
  or `Commit directly on the default branch <branch>?`.

The default branch is read once per session: `git symbolic-ref --short refs/remotes/origin/HEAD`,
then `main` if it exists, then `master`. With `vcs: none` (section 11.2) the commit rules do not
apply; hard denies, confirmations and data rewrites still do.

## 7. Events (D32)

`guard: "R44"`. `detail` is the rule that fired and the first 80 characters of the simple command,
with anything after `-p`, `--password`, `PGPASSWORD=`, `://user:` cut out:
`hard-deny git reset --hard`, `confirm push git push origin feat/x`, `data-change missing line`.

## 8. Known limits

- A script that is not recognized (`node fix.js`, `make reset`) is not seen; section 4.4 leaves it
  to the verifier.
- A command built at run time (a variable, `eval`, a file run with `sh`) is not seen.
- The SQL check reads text, so `DELETE` inside a string literal of a read query confirms too.
- **Decided (D35):** the line count after a commit (R44 row, `tool_result`; section 4.4 item 3, "a
  notice"). The design gives no threshold or base. Proposed: after a successful `git commit`,
  append `Notice: <n> lines changed since <default branch>` when `n` passes 400 (the slice size
  of the ODD workflow). Event outcome `notice`. Built with this piece; add a test.
- **Not in this piece:** `bash_background` and `monitor`, which qbit-ai does not ship. Decided (D35): when another package provides them,
  they get the same guard, by the same tool-name list.

## 9. Tests (written first, each seen failing)

1. Each hard deny of section 3 is denied with the exact text, also with `guards.R44: "off"`,
   including `sudo rm -rf /`, `cd x && git reset --hard`, `git -C repo push --force`, `git push
   origin +main`.
2. `rm -rf node_modules` confirms (`Recursive delete`); `rm -rf ~` is a hard deny.
3. Each confirmation of section 4 asks with its title; a yes allows that call once, the next
   identical call asks again; a no blocks with the declined reason.
4. In a child (`hasUI` false) `git push` blocks with the no-UI reason.
5. `psql -c "DELETE FROM users"` with no task file is denied (step 1); with a `Data change:` line
   naming a missing backup, denied (step 2); with an existing backup, confirms (step 3).
6. `psql -c "SELECT 1"` is allowed; `alembic upgrade head` is a data command.
7. After `Data change:` appears, the first `node scripts/x.js` asks and the second does not; `npm
   test` never asks.
8. `git commit` on `feat/x` with a Tracked task file is allowed; on `main`, or with no task file,
   it confirms; with `vcs: none` it is allowed.
9. The event `detail` of `psql postgres://u:pw@h/db -c "DROP TABLE t"` does not contain `pw`.
10. `git status && git log` is allowed with no event.
11. `bash -c "git reset --hard"` and `echo $(git push --force)` are hard denies (one level deep).
12. A `Data change:` line with an empty `rollback` field is denied naming `rollback`; a backup path
    with spaces is read whole.
13. The default branch comes from `origin/HEAD`, else `main`, else `master`.
14. A confirmed and a declined call each write their event (`confirmed`, `declined`).
