# Wave 1, piece 3: the credential guard (A12)

Build specification. Built on [00-foundation.md](00-foundation.md). Sources: A12 in
`rules-design.md` section 9 ("Listed paths blocked for read, write, edit, grep, find, ls and
shell words"); D33 and D34 in [decisions.md](../../design/decisions.md); the gentle-shell list in
`docs/reference/gentle-shell.md` section 3.2 item 4.

Status: written 2026-11-27. Nothing here is built.

**Port (D36).** Built by porting gentle-pi 5.0.0 `lib/sensitive-paths.ts` and the path-tool evaluation in `extensions/gentle-ai.ts` (`evaluateSensitivePathTool`, `findSensitiveCommandPath`)` and `tests/sensitive-path-tools.test.ts` (MIT; keep the notice
"Copyright (c) 2025 Mario Zechner" with the source path in each ported file). The lists and the
messages of this document win where they differ (D34, D35); every ported test that still applies
stays, and each difference is listed at the top of the ported file.

## 1. Rule

D34: "Blocked for every path tool and shell word, never read. The message points to qbit-vault
when it is installed, otherwise tells the agent to ask the user."

- Applies in every process, children included, and in both modes (organic, full delegation).
- Runs first after F0 in the guard order (foundation section 2). It only denies; it never asks.
- Exemptions: none (no process, mode or path is exempt; only `guards.A12: "off"`).
- Switched off only by `guards.A12: "off"` in the home settings file (D15).

## 2. The list (qbit-ai's own copy, D34)

A path matches when any of its segments, or the segment pair shown, matches. Comparison is
case-insensitive on every platform (a credential named `.ENV` is still one).

| Pattern | Matches |
|---|---|
| `.ssh` | a directory segment `.ssh` |
| `.credentials` | a segment `.credentials` |
| `library/keychains` | the pair of segments |
| `.aws/credentials` | the pair of segments |
| `.config/gh/hosts.yml`, `.config/gh/hosts.yaml` | the three segments |
| `secrets/` | a directory segment `secrets` |
| `.env*` | a file name starting with `.env` |
| `.envrc`, `.netrc` | the file name |
| `auth.json` | the file name |
| `*.pem`, `*.key`, `*.p12`, `*.pfx` | the extension |

Decided (D35): `.env.example`, `.env.sample` and `.env.template` are exempt from `.env*`; they
are templates projects commit. Known limit: a real secret placed in one is not protected.

## 3. Where it looks

- **Path tools** `read`, `write`, `edit`, `grep`, `find`, `ls`: every path from foundation section
  5. For `grep` and `find`, the search root and any glob or pattern argument that names a path are
  checked; a search whose root contains a matching directory is not blocked, only one that names
  it. Decided (D35): a `grep` over a whole project that would read `.env` files is not blocked
  and its result is not filtered; a known limit.
- **Shell** `bash`: the command is split into words on whitespace and on `; | & < > ( )`, quotes
  removed. Each word that looks like a path (contains `/`, `\`, `.` or `~`) is matched against
  the list. A match anywhere denies the whole command. Each word is also split on `=`, `:` and
  `@` and every part is matched, so `curl -d @.env`, `--file=.env`, `git show HEAD:.env` and
  `VAR=.env` are denied (found by the code review of 2026-11-27). Words starting with
  `--include=`, `--exclude=`, `--exclude-dir=`, `--glob=` or `--iglob=` are not split: they name
  a filter, not a file to read.

## 4. Effect

`{ block: true, reason }`, with one of two texts (D33, D34):

- qbit-vault present:
  `Blocked: this path matches "<pattern>", a credential file. The agent never reads or writes
  credential files. Use qbit-vault to use the credential without seeing it.`
- qbit-vault absent:
  `Blocked: this path matches "<pattern>", a credential file. The agent never reads or writes
  credential files. Ask the user how they want to provide what you need; never ask them to paste
  a secret into the conversation.`

**qbit-vault present** (decided, D35): checked once at `session_start`, an executable `qbit-vault` on
`PATH`, or a home setting `vault: "qbit-vault"`. The Pi docs read so far do not show how an
extension lists the configured MCP servers, so that check is not used.

## 5. Event (D32)

`guard: "A12"`, `outcome: "denied"`, `detail: "matched <pattern> via <tool>"`. The path itself is
not written, since a path can name a client or a secret's purpose.

## 6. Known limits

- A path built at run time (`cat $(echo .e"nv")`, a variable, base64) is not seen. gentle-shell
  names the same gap as unsolved.
- A program that reads a credential file itself (a test runner loading `.env`) is not stopped;
  only the agent's own reads are.
- Content already in the conversation is not removed.

## 7. Tests (written first, each seen failing)

1. `read` of `.env`, `config/.env.local`, `C:\Users\x\.ssh\id_ed25519`, `certs/server.PEM` is denied
   with the exact text for the vault state in the test.
2. `write` and `edit` of `secrets/db.txt` are denied.
3. `ls ~/.aws/credentials` through `bash`, and `cat .netrc | head`, are denied; `ls src` is not.
4. `read` of `src/environment.ts`, `docs/keys.md`, `auth.json.md` is allowed (no false match).
5. The same denial happens when `isChild` is true.
6. With the vault present the qbit-vault text is used; absent, the ask-the-user text.
7. The event has guard `A12`, outcome `denied`, the pattern in `detail` and no path.
8. `read .env.example` is allowed; `read .env.production` is denied.
9. `guards.A12: "off"` in the home file allows `read .env` and writes no event.
10. `.aws/credentials` and `.config/gh/hosts.yml` match as pairs; `docs/aws/credentials.md` does
   not; a file inside `secrets/` matches, a file named `secrets.md` does not.
11. `grep -r TOKEN .env` and `find .ssh` are denied; `grep -r TOKEN src` is not.
