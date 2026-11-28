# Personal layer, piece 1: import of the user's own rules (D23)

Build specification. Specs: S2 S3 S6 of `odd/tasks/build-all.md` (task T1). Sources: D23, D25,
D28, D29, D39, D40 in [decisions.md](../../design/decisions.md); `rules-design.md` sections 6, 10,
11.4 ("Personal", "First launch"). Format as in `docs/build/wave1/`.

Status: written 2026-11-28. Points marked **D40** are decided by Opus, pending owner review.

## 1. Rule

D23: the personal layer reaches the qbit-ai home once; after that the file belongs to the user
and qbit-ai never rewrites it. D25: the launcher's first run does it, no installer yet. D28: on a
contradiction the qbit-ai rule wins and the user is told.

## 2. Trigger

Every launcher start, after the home directory exists: `<home>/AGENTS.md` does **not** exist.
If it exists (even empty), nothing happens: no read, no comparison, no output.

## 3. Effect

`importPersonal({ env, userHome, home })` in `bin/personal.mjs`, called by `bin/qbit.mjs` before
spawning Pi. Source: `QBIT_PERSONAL_SOURCE` if set, else `<userHome>/.pi/agent/AGENTS.md` (D40.1).

1. Source missing: no file is written. Silent when the source was the default; one line when
   `QBIT_PERSONAL_SOURCE` was set and does not exist (D40.3).
2. Source present: the text is copied to `<home>/AGENTS.md` without the blocks other tools manage
   (D40.2): from an opening comment `<!-- ns:name ... -->` to the next closing comment
   `<!-- /ns:... -->` of the same namespace, both included. An opening comment with no closing one
   is kept as it is. The rest is copied byte for byte (no numbering, no edits; D40.5).
3. The text is written to a temporary file in the same folder and put in place only when complete
   (a hard link, which fails when the target exists; a rename after a new existence check where
   hard links are not available), then the temporary file is removed. An existing file is never
   overwritten, even if one appeared between the check and the write (the result is `exists`). If
   the write fails, no `AGENTS.md` and no temporary file remain, so the next launch tries again.
4. One line on stderr: `qbit-ai: imported your rules from <source> into <target> (<n> bytes; <k>
   managed blocks left out). The copy is yours; qbit-ai will not rewrite it.` A read or write
   failure prints one line (`qbit-ai: could not import personal rules: <reason>`) and the launch
   continues (D40.4).

How it reaches the model: Pi loads `<agent dir>/AGENTS.md` as a user context file in every session
(`configuration.md`, context files), and the launcher sets the agent dir to the home. So the
content reaches the model through Pi; the extension injects nothing (D40.7). The core's `{P}` is
the same path: `personalRulesPath` reads `PI_CODING_AGENT_DIR`, which the launcher sets to the
home, so `{P}` is `<home>/AGENTS.md`. It is a pointer for the on-demand use (the deployment rule,
D12.5), as the design says.

D28 precedence is text in the core (A13: a personal rule that contradicts a qbit-ai rule does not
apply and is reported as Set aside; against a host instruction it wins, except the security
policy). Nothing here changes that text; a test pins it.

## 4. Tests (written first, each seen failing)

`test/personal.test.ts`:
1. Home without `AGENTS.md` and a source: the file is created with the source's text; one line returned.
2. Home with `AGENTS.md`: untouched, byte for byte, and no line (also when empty).
3. Source missing, default: nothing created, no line. Source from `QBIT_PERSONAL_SOURCE` missing: no file, one line.
4. `QBIT_PERSONAL_SOURCE` overrides the default; the default is `~/.pi/agent/AGENTS.md`.
5. Managed blocks (`eco-update:managed-block`, `gentle-ai:`) are left out with their markers; text outside, the `user-owned` comment included, is kept; an unclosed opening is kept; the line states the count.
6. Never overwrites: a second call after the first changes nothing even if the source changed.
7. A source that is a directory or unreadable: no throw, one line, no file.
   A write that fails midway (injected file system): `failed`, no `AGENTS.md`, no temporary file left, and a later run imports. A file that appears between the check and the write: `exists`, untouched, no temporary file.
8. `bin/qbit.mjs` wiring: a launcher run with a fake `pi` on `PATH` (home in a temp dir) creates the file on the first run, prints the line, and prints nothing on the second.
9. `{P}`: `personalRulesPath` for the launch environment of `buildLaunch` equals `<home>/AGENTS.md`; the filled core contains that path; Pi's context file is that path (same file the import writes).
10. The core keeps the D28 sentences in A13 (set aside; host instruction wins; security exception).

## 5. Known limits

- No choice of parts (D23 says the installer shows the files and the user chooses): the launcher
  copies the whole file minus managed blocks. The user edits the copy.
- No numbering `P1...` and no contradiction list at import (D40.5, D40.6): both are "proposed" in
  `rules-design.md` and need a harness hook; A13 relies on the model numbering by order. Detection
  of contradictions stays with the model (open point 23).
- Two copies can drift apart (D23, accepted).
- Managed-block stripping is by comment markers only; a tool that uses other markers is copied whole.
- Other global rule files (`CLAUDE.md`, `~/.agents/`) are not read.
- The copy is local; its content is not scanned for secrets.
