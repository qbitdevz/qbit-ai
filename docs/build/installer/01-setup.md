# Installer, piece 1: setup on the launcher's first run (D25)

Build specification. Specs: S2 S3 S6 of `odd/tasks/build-all.md` (task T5). Sources: D2 (parts 2, 8),
D3, D4, D7, D22, D23, D25, D33, D39, D40, D41 in [decisions.md](../../design/decisions.md);
`rules-design.md` sections 6 and 11 ("First launch"); [01-personal-layer.md](../personal-design/01-personal-layer.md).
Format as in `docs/build/wave1/`.

Status: written 2026-11-28. Points marked **D43** are decided by Opus, pending owner review.

## 1. Rule

D25: no separate installer and no bundled tools. The user installs qbit-ai with one command and starts
it with `qbit`; the launcher's first run prepares the qbit-ai home: it checks the prerequisites, creates
the home, runs the personal-layer import (D23, built in `bin/personal.mjs`, reused as is), records that
setup ran and prints a short summary. Updating, backing up and diagnosing wait for the full installer.
Tools (Engram, qbit-vault) stay installed by the user (D7, D25, D33): setup reports them, never installs.

## 2. Trigger

1. First run: the launcher starts and `<home>/qbit-setup.json` does not exist or cannot be parsed (D43.1).
2. Explicit: the sole argument is `setup` or `--setup` (`qbit setup`). It always runs, whether or not the
   file exists, and does not start Pi (D43.2). Any other use of those words (more arguments) goes to Pi.
3. Otherwise (file present): setup is silent and does not run. The personal import keeps its own trigger
   (D40: every start, only when `<home>/AGENTS.md` is missing), so a second run prints nothing.

## 3. Effect

`runSetup(...)` in `bin/setup.mjs`, called by `bin/qbit.mjs` before spawning Pi. Every probe is injected
(PATH lookup, Pi version, Node version, platform, clock) so tests never depend on the machine.

1. Create the home (`mkdir -p`). Never inside `~/.pi` (already enforced by `resolveHome`).
2. Run `importPersonal` (unchanged). Its outcome goes in the summary.
3. Check, each reported as `ok`, `missing` or `warn`:
   - **pi** (required): found on PATH (on Windows with `PATHEXT`); version from `pi --version` run with
     `PI_CODING_AGENT_DIR` set to the home, 10 s timeout. A version not in `TESTED_PI` is `warn`
     ("not one of the tested versions: <list>; going on", D25, D4: never a block). Unreadable version:
     `warn`, "version unknown". Not on PATH: `missing`, "install Pi globally first" (D43.3).
   - **node** (required): major >= 22 (D43.4); lower is `warn` (it is already running).
   - **git** (required for the project workflow, A03/A16 style commands): on PATH or `missing`.
   - **engram** (optional): `QBIT_ENGRAM_BIN` if set, else `engram` on PATH. Enables memory (D24, D41);
     missing: memory is off, one line says so at the first session anyway.
   - **qbit-vault** (optional): on PATH. Enables the credential guard's pointer (A12, D33); missing: the
     guard still blocks, and tells the agent to ask the user.
   Optional tools never turn the result into a failure and are never installed or configured.
4. Record `<home>/qbit-setup.json`: `{ "version", "node", "pi", "at" }` (D43.1). Written only when Pi
   was found, so a first run without Pi is repeated until Pi exists (D43.3). A write failure adds one line
   and does not stop the launch.
5. Print the summary (at most 12 lines, D43.5): header with version and home, one line per check, one line
   for the personal rules, and the next step. First-run summary goes to stderr like the launcher's other
   lines and the launch goes on; the explicit command prints to stdout, starts nothing, and exits 0, or 1
   when a required check is `missing`.
6. Never touches credentials: it reads no `auth.json`, no secrets, no Pi directory except the import's
   one read of `~/.pi/agent/AGENTS.md` (D40.1); it writes only inside the home.

No `doctor` command: diagnosing waits for the full installer (D25). `qbit setup` is the on-demand check.

## 4. Installation from GitHub

`npm install -g github:qbitdevz/qbit-ai` exposes `qbit` (package.json `bin`). Checked in this build:

- `bin/qbit.mjs` has the shebang; npm creates the `qbit` shim (a `.cmd` on Windows).
- `files` lists `bin`, `extensions`, `rules`, `skills` (D43.6). The tests, trials, docs and task files
  stay out of the pack; `README.md` and `package.json` are always in.
- No `node_modules` at runtime: the bin uses only `node:` modules; the extensions import `@earendil-works/*`
  and `typebox`, which Pi's own loader provides. `@earendil-works/pi-coding-agent` stays a peer dependency
  and is marked optional (`peerDependenciesMeta`), so npm does not install a second copy of Pi (D4, D43.7).
- `engines.node` is `>=22` (D43.4).
- From a clone: `npm link` (or `npm install -g .`) gives the same command.

## 5. Tests (written first, each seen failing)

`test/installer.test.ts`:
1. `findOnPath`: finds a file in a PATH directory, honours `PATHEXT` on win32, ignores directories and missing files.
2. `parseVersion` takes the first `x.y.z` of any text; none gives undefined.
3. All good: pi tested, node ok, git ok, engram and qbit-vault found: every line `ok`, result ok.
4. Pi missing: `missing`, result not ok; Pi version outside `TESTED_PI`: `warn`, result still ok; unreadable version: `warn`.
5. Node 20: `warn`; node 22 and above: ok.
6. engram and qbit-vault missing: reported `missing` with what each enables; result still ok; `QBIT_ENGRAM_BIN` is the engram probe when set.
7. First run (no marker): home created, import done and reported, marker written with version, node, pi and a timestamp; summary at most 12 lines.
8. Second run (marker): nothing returned; the personal import alone may still speak (home file missing) and nothing else.
9. `force`: runs again with a marker present and rewrites it.
10. Pi missing: marker not written, so the next call runs again.
11. Unparsable marker counts as first run; unwritable marker gives one line and no throw.
12. Setup writes only inside the home (directory listing) and leaves a `~/.pi/agent/auth.json` byte for byte; `bin/setup.mjs` does not contain the string `auth.json`.
13. `isSetupCommand`: `["setup"]` and `["--setup"]` yes; `["setup","x"]`, `[]`, `["-p","setup"]` no.
14. Launcher, end to end with a fake `pi` and `git` on PATH and a temp `QBIT_HOME`: first run prints the summary on stderr and starts Pi; second run prints nothing; `qbit setup` prints the report on stdout, does not start Pi (fake pi records its calls: only `--version`), exit 0; without `pi` on PATH `qbit setup` exits 1.
15. `package.json`: `bin.qbit` exists with a shebang; `files` covers every directory the manifest and the launcher use (`pi.extensions` paths, `pi.skills`, `rules`); no `dependencies`; the peer is optional; `engines.node` set.
16. The pack file list (`npm pack --dry-run --json`) contains `bin/qbit.mjs`, `rules/core.md`, `extensions/qbit-core.ts`, a skill and no test, trial or docs file.

## 6. Known limits

- The Pi version check is a membership test on a short list (`TESTED_PI = ["1.6.0"]`, the version of the trial runs
  and of gentle-shell's pin); it needs updating by hand when new versions are tried.
- Setup does not run again when qbit-ai is updated (D43.1); `qbit setup` does.
- The `setup`/`--setup` words are taken by the launcher only as the sole argument; a Pi prompt that is exactly
  `setup` cannot be sent as the first argument (quote more words).
- No interactive choice of what to import (D23), no update, backup, restore or doctor (D25).
- The probes read PATH only; a tool reachable some other way is reported missing. Tools are never installed.
- Verified on Windows here; the POSIX branch of the PATH probe and the shim is tested with injected platform values only.
