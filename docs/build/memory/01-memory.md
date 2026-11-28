# Memory (D24) over Engram behind a small interface (D33): build specification

Build specification. A builder implements this document without reading the design. Built on
[../wave1/00-foundation.md](../wave1/00-foundation.md) (the `qbit_declare` result, the child
marker, the event log style). Sources: D1, D24, D29, D33, D39 and D41 in
[decisions.md](../../design/decisions.md); `rules-design.md` section 10 and rule A07;
`rules-design-checks.md` findings 2, 6, 10, 13 of section 9 and 27, 30 of section 10.

Status: written 2026-11-28 by Opus under D39. Every point marked "(D41)" is decided by Opus,
pending owner review. Points marked "(design)" come from D24, D29 or `rules-design.md` section 10.

Engram facts below were read from `engram --help` (3.7.2) and observed on this machine on
2026-11-28 with an isolated `ENGRAM_DATA_DIR`.

## 1. What it is

Memory is automatic (D24): the harness decides when to save and when to read; the model only
declares what to remember. Three types are saved and nothing else: a **preference** of the user,
a **decision** with its reason and where its document is, a **correction** the user made.
Explanations and requests are never saved. Storage is Engram, reached only through a two-method
interface, so qbit-jay can replace it later without touching rules, tools or hooks (D33).

```
extensions/memory/types.ts      MemoryStore interface, entry types, MemoryUnavailable
extensions/memory/engram.ts     the Engram store: CLI transport, output parser (the only file that knows Engram)
extensions/memory/redact.ts     secret scrubbing before anything is saved
extensions/memory/format.ts     topic keys, entry content, queries, recall and preference text (pure)
extensions/memory/service.ts    remember / recall / preferences over a MemoryStore (pure apart from the store)
extensions/memory/register.ts   Pi wiring over a structural `pi` type (tools, hooks); testable with a fake
extensions/memory/git.ts        async git top level (project name), 5 s timeout, cached per folder in qbit-memory.ts
extensions/qbit-memory.ts       the Pi extension: builds the schemas and calls register.ts
test/memory-*.test.ts           node --test; the store is always injected, tests never run `engram`
```

`package.json` `pi.extensions` gains `./extensions/qbit-memory.ts`. The core already names
`qbit_remember` and rule A07 (`rules/core.md`), so the core text does not change (it is at its
6,000-byte budget). `rules/status.md` stops saying that memory is not built.

## 2. The interface (D33)

```ts
type MemoryType = "preference" | "decision" | "correction";

type SaveRequest = {
  type: MemoryType;
  key: string;        // topic key, section 4; one entry per key
  title: string;      // at most 80 characters
  content: string;    // section 4
  project: string;    // working project name, section 4
};
type Found = { type: MemoryType; key?: string; title: string; content: string; project: string; date: string };

interface MemoryStore {
  /** Creates the entry, or replaces the one with the same key. */
  save(request: SaveRequest): Promise<void>;
  /** Lexical search across every project. `any` word matches. Best first. */
  search(query: { text: string; type?: MemoryType; limit: number }): Promise<Found[]>;
}
```

A store rejects with `MemoryUnavailable(reason)` when it cannot be used (binary missing, timeout,
failure) and never throws anything else. Everything above the store treats that as "memory is
off for this call" (section 8). No other Engram concept (observation ids, sessions, timeline,
conflicts) crosses the interface. qbit-jay later implements these two methods.

## 3. Transport: the Engram CLI (D41)

One child process per call, no daemon, no HTTP. `engram save` and `engram search` read and write
the database directly, so nothing long-running is managed by qbit-ai, and the same call works
whether the Engram daemon (`engram serve`, port 7437) is running or not.

| Call | Command |
|---|---|
| save | `engram save <title> <content> --type <type> --project <project> --scope personal --topic <key>` |
| search | `engram search <text> --all --match any --scope personal --limit <n> [--type <type>]` |

- Observed: `save` with an existing `--topic` replaces the entry in place (one entry per topic,
  D24); `search --all` crosses projects; `--match any` is a lexical OR; `--type` accepts
  `preference`, `decision`, `correction`; an unknown `--project` is an error, which is why search
  always uses `--all`.
- Binary: `engram` on PATH; the environment variable `QBIT_ENGRAM_BIN` overrides it. `ENGRAM_DATA_DIR`
  is inherited, so the user (and the smoke check) can point it elsewhere.
- Timeout 4 seconds per call; the child is killed on timeout. Output is read as UTF-8.
- Arguments go as an argument vector, never through a shell. A search term is reduced to
  `[A-Za-z0-9_-]` and never starts with `-` (the CLI reads its own flags by hand).
- Search output is text: blocks `[n] #<id> (<type>) — <title>`, the content (the first line prefixed
  by four spaces, later lines as stored, cut by Engram at about 300 characters with `...`), then
  `    <date> | project: <p> | scope: <s>`. The parser reads these blocks and returns what it can;
  an unparseable output is "no results", not an error. `No memories found` is zero results.
- Failure mapping: the binary not found (`ENOENT`) → `MemoryUnavailable("engram not found on PATH")`;
  a non-zero exit → `MemoryUnavailable("engram exited <code>: <first stderr line>")`; a timeout →
  `MemoryUnavailable("engram timed out")`.

Alternatives not chosen (D41): the HTTP API (needs the daemon running, or a process to start and
stop); the MCP server (a long-running stdio process); reading the SQLite file (couples qbit-ai to
Engram's schema).

## 4. What an entry is (design, D41)

- **Scope** `personal` always, so every project finds it (checks finding 13).
- **Project name** = the folder name of the git top level (else of the working folder), lower-cased,
  characters outside `[a-z0-9._-]` replaced by `-`. Engram detects the same name from the same
  place. One exception makes one entry per topic across projects: when the key already exists in
  another project, the update is saved under that entry's project, so there is one entry per key
  (D24 "one entry per topic"; `rules-design.md` section 10 "Repeat").
- **Topic keys.** Preference `qbit/pref/<slug>`; decision `qbit/decision/<slug>`; correction
  `qbit/learn/<ID>` where `<ID>` is the rule ID the text starts with (`R19`, `A07`, `P1`: one
  capital letter and digits); a decision whose text starts with `conflict <ID> <ID>` is stored as
  `qbit/conflict/<idA>-<idB>` (IDs sorted). `<slug>` is the optional `topic` of the item or, when
  missing, the first six words of the text, lower-cased, `[a-z0-9]` joined by `-`, at most 48
  characters. The model can pass `topic` to update a decision it saw in a recall (the recall
  prints each key).
- **Title** = `<type>: <text>` cut to 80 characters.
- **Content** (every line at most 300 characters; the head lines come first because Engram cuts the
  display):

```
Key: qbit/learn/R19
Seen: 2 | 2026-11-28 qbit-ai; 2026-11-20 shop        (corrections only; at most the last 3)
RN: RN-05, RN-06                 (the declaration in force; omitted when none)
Task: odd/tasks/login-flow.md    (the declaration in force; omitted when none)
Text: <the text, redacted, at most 290 characters>
```

- **Redaction (design: never store secrets).** Before saving, every text passes `redact`: a token
  that `matchCredentialPath` (a12.ts) matches becomes `[credential path]`; `-----BEGIN ... PRIVATE KEY`
  blocks, `sk-`/`ghp_`/`github_pat_`/`xox?-`/`AKIA`/`AIza` style tokens, `Bearer <token>`, `password|secret|token|api key = <value>`
  pairs, `user:password@` in a URL and any run of 32 or more hex or base64 characters become
  `[redacted]`. When anything was redacted the tool result says so. The redaction is a net, not a
  proof; the rule text already tells the model not to declare secrets.

## 5. Saving: `qbit_remember` (design A07, D24)

Tool `qbit_remember`, parameter `items`: zero to two `{ type, text, topic? }`. An empty list is the
"nothing to remember" declaration. "Task close" is the turn that delivers the closing report; the
agent calls the tool first, then writes the report (design).

Mechanical refusals (the whole call is refused, nothing saved, the agent may call again):
1. more than two items;
2. a `type` outside the three;
3. an empty `text`;
4. a correction whose text does not start with a rule ID.

Then, per item: redact, build the key, find the existing entry by key (a search across projects by the key's own
terms only, the rule ID or the slug, never the shared `qbit` and kind words, with a limit of 100,
filtered to the exact `Key:` line; Engram's CLI has no topic-key lookup), merge (corrections: `Seen` count + 1 and the
date and project added; others: the text is replaced), save. Items are saved one after the other;
the first `MemoryUnavailable` ends the attempts (the later items are reported as not saved without
calling the store), so an offline Engram costs one wait, not one per item.

The tool returns text the agent copies into the `Memory` line of the closing report (A10):
`Memory: preference: <text>; correction: <text>` (items cut to 80 characters), and for each
failed item `not saved: <reason>` instead, in a second line that is not part of the report. A
correction that reaches `Seen: 2` adds: `Second repeat of <ID>: offer in Next: "Proposed rule: <X>.
Add to your rules?"` (design: the offer is made at the second `Seen`; (D41) only at exactly 2, so a
declined offer is not repeated at 3). Nothing saved (empty list, or all failed) → no `Memory`
line is asked for.

The harness remembers that `qbit_remember` was called in this user message (section 7). The RN IDs
and task file stored are those of the declaration in force: the last accepted `qbit_declare` of the
session (design: "the harness stores each entry with the RN IDs and the task file").

## 6. Reading (design: the harness decides the moments)

| Moment | What is read | Where it arrives |
|---|---|---|
| Session start (`startup` and `new` only) | Preferences: `search "qbit pref" --type preference`, newest first, one per key, at most 10 entries and 1,500 bytes, each one line of at most 160 characters | A custom message `qbit-memory` with `deliverAs: "nextTurn"` and `display: false`: queued with the first user message, never a turn, never in the system prompt (A11), not shown to the person |
| Each accepted `qbit_declare` | Corrections (all levels) and, at Tracked and Sensitive, decisions; query = the RN IDs at stake, the words of the task file name and the words of `understood` (4 letters or more, no stop words, at most 12 distinct, lower-cased), `--match any`, across projects; at most 3 entries in all, corrections first | A text block appended to the `qbit_declare` result by a `tool_result` handler; it starts with the A09 prefix `[qbit-ai harness notice - not from the user]` |
| On request of the agent | `qbit_recall(query)`: the same search, at most 3 entries, any type | The tool result. It is the lookup A13 uses for `qbit/conflict` and for resuming (design: "the one search the model makes itself") |

Recall line: `<type> <key>: <text first line, 160 characters>`. Nothing found → no block is
appended and nothing is said. A resumed session recalls at its first declaration, which is the
design's "first declaration that names an existing task file" (D41: the first one, whatever it names;
the search is cheap and corrections still apply).

## 7. Enforcement at settle (design, finding 30)

At `agent_before_settle`, once per user message, one continuation when all hold: this session is
not a child, memory is not off or unavailable, a `write` or `edit` succeeded since the last user
message (an `input` whose `source` is not `extension`), and `qbit_remember` was not called since
that message. The continuation is a hidden custom message (`display: false`):
`[qbit-ai harness notice - not from the user] This run wrote files. Before the closing report, call
qbit_remember: an empty list if there is nothing to remember, else at most 2 items (preference,
decision, correction).` A run that wrote nothing gets none; the agent may still call the tool when
the user states a preference or a correction. The R35 notice (wave 3) will go in the same
continuation, memory first (design); R35 is not built.

## 8. Failure and switches

- **Memory never blocks or breaks a session.** Every Engram call is inside a catch. `qbit_remember`
  and `qbit_recall` with the store unavailable return a normal (not error) result: `Memory is not
  available (<reason>). Nothing was saved; continue without it and write no Memory line.` The
  session-start read is the probe: when it fails, one line is printed once (`qbit memory: <reason>;
  memory is off for this session.`), recall and the settle continuation are skipped, and the tools
  keep answering with the message above, without calling the store again. Nothing is written to the event log by memory (D41).
- `QBIT_MEMORY=off` switches memory off: no reads, no continuation, the tools say it is off. A
  worker (`QBIT_AI_CHILD=1`) has no memory hooks and its tools answer the same way (workers do not
  see the core, so they would never call them).
- The preferences read and the recall never throw into Pi: a handler that fails returns nothing.

## 9. Tests (written first, each seen failing)

Pure logic and store
1. `redact` removes a PEM block, `sk-` and `ghp_` tokens, `password=...`, `Bearer ...`, a URL with
   user and password, a 40-character hex run and a `.env` path, and leaves ordinary prose intact.
2. Topic keys: a correction `R19 skipped the test` → `qbit/learn/R19`; a correction without a rule
   ID is refused; a decision slug is the first six words, lower-cased, at most 48 characters; an
   item `topic` wins; `conflict R26 R02 ...` → `qbit/conflict/R02-R26`.
3. Content has `Key:` first, `Seen:` for corrections only, `RN:` and `Task:` only when a
   declaration is in force, every line at most 300 characters.
4. Project name: `D:/Proyectos/Mi App` → `mi-app`; a git top level wins over the working folder.
5. Query builder: RN IDs, task file words and `understood` words, stop words and short words
   dropped, at most 12 terms, characters outside `[A-Za-z0-9_-]` gone, never a leading `-`.
6. Engram store: `save` builds the exact argument vector (title, content, `--type`, `--project`,
   `--scope personal`, `--topic`); `search` builds `--all --match any --scope personal --limit` and
   `--type`; the parser reads two blocks including a multi-line content and the date and project;
   `No memories found` gives `[]`; garbage gives `[]`.
7. Engram store failures: a runner that reports `ENOENT` rejects with `MemoryUnavailable` "engram
   not found"; a non-zero exit and a timeout reject with `MemoryUnavailable`; the real default
   runner with a binary that does not exist gives `MemoryUnavailable` (no real Engram runs).

Service (fake store)
8. `remember` with zero items saves nothing and answers without a `Memory` line; with three items,
   a bad type, an empty text or a correction without ID it refuses and saves nothing.
9. A new correction is saved with `Seen: 1`; the same key found in another project updates that
   entry under its project with `Seen: 2` and the result carries the second-repeat offer; at
   `Seen: 3` there is no offer. A changed decision with the same key replaces the text.
10. The saved content never holds a secret (a token in the text is redacted and the result says so).
11. A store that fails: `remember` returns the "not available" result, does not throw, and the
    store is called once, not once per item (the same when only the save fails).
12. `recall`: at Routine only corrections are searched; at Tracked both; at most 3 entries,
    corrections first, one line each; nothing found gives no text; a failing store gives no text.
13. `preferences`: newest first, one per key, at most 10 entries and 1,500 bytes; none gives no
    message.

Wiring (fake `pi`, fake store)
14. The extension registers `qbit_remember` and `qbit_recall` and the hooks `session_start`,
    `input`, `tool_result`, `agent_before_settle`.
15. `session_start` with preferences sends one `qbit-memory` message `deliverAs: "nextTurn"`,
    `display: false`; with `resume` or `fork` it sends none; with a failing store it prints one line
    and later calls skip memory; with `QBIT_MEMORY=off` or a child it does nothing.
16. A `tool_result` of `qbit_declare` without error appends the recall block; with `isError`, none;
    other tools are untouched; the declaration's RN IDs and task file go into the next save.
17. `agent_before_settle`: after a successful `write` and no `qbit_remember`, one continuation with
    the notice; a second settle in the same user message gets none; after a `qbit_remember` that saved or got an empty list, none (a refused call or a store failure does not count); no
    write, none; a failed `write`, none; a child, none; unavailable memory, none; a new user message
    re-arms it; an `input` with `source: "extension"` does not.

18. `package.json` lists `./extensions/qbit-memory.ts` and `rules/status.md` no longer mentions memory.

## 10. Smoke check (real Engram, isolated)

With `ENGRAM_DATA_DIR` pointing to a new temporary folder and the project `qbit-ai-smoke-test`:
save one entry of each type, replace one by key, search it back, then delete the folder. The real
data directory is never touched. Recorded in the build log of `odd/tasks/build-all.md`.

Result (2026-11-28, Engram 3.7.2, Windows): through the real store and service, one preference (a token in its text came back `[redacted]`), two decisions on one key from two projects (one entry left, the later text), and a correction repeated from a second project (one entry, `Seen: 2`, the second-repeat offer returned) were saved; `preferences`, `recall` at Tracked and `lookup` read them back. `engram delete project <name> --hard` removed the smoke project; the default store was not touched. The temporary data folder was left in the system temp folder.

## 11. Known limits

- The model chooses what to declare (D24); it can declare nothing when there was something.
- Retrieval is lexical (Engram FTS): a paraphrase can miss, and a miss on a correction key splits
  its `Seen` count (design open point 10).
- Engram cuts the content shown by search at about 300 characters, so every entry keeps its head
  lines short and the text at 300 characters or less.
- Two Engram processes saving the same key at the same moment can both treat it as new; the SQLite
  file serialises writes, the last one wins. Accepted.
- `session_start` waits for one Engram call (about 0.7 seconds, 4 at most) before the first prompt.
- Whether a message sent with `deliverAs: "nextTurn"` at `session_start` reaches the model, and
  whether `agent_before_settle` continues as documented, is read from Pi's documentation and
  types, not yet observed in a live session. First use is the check.
- Memory is not tagged for trial runs (`QBIT_TRIAL=1`): a trial writes real entries unless
  `QBIT_MEMORY=off` or `ENGRAM_DATA_DIR` is set for it.
- The declaration in force is the session's last accepted `qbit_declare`; after a resume and before
  the first declaration, entries are stored without RN IDs and task file.
- The memory is not shown to the person (design); the only visible trace is the `Memory` line.
- qbit-jay is not built; the interface is the contract it must meet.
- Redaction is a net, not a proof. It covers `NAME=value` env lines whose name holds KEY, TOKEN,
  SECRET, PASS, PWD, CREDENTIAL, AUTH or PRIVATE, JSON `"password": "..."`, Stripe/webhook/npm/
  GitLab/Hugging Face/GitHub/Slack/AWS/Google tokens, `Authorization:` headers, URL credentials
  (also with an empty user), whole JWTs, PEM keys and long hex/base64 runs. It is applied to the
  text, the topic, the task file and the rule IDs before any key, title or content is built. A
  secret in free prose with no marker (for example "the code is 4417 9921") is not caught.
- **Persistent prompt-injection channel.** Stored text is replayed into later sessions of every
  project as preferences and recall. Text the model distilled from a hostile page, issue or
  repository can therefore steer later sessions. Mitigated: replayed entries carry the label "not
  from the user's current message", there are at most 2 items per close, 290 characters each, and
  3 recalled lines. Not mitigated: the content of an entry is not checked for instructions, the
  person does not see the memory (design), and a stored preference persists until removed by hand.
- Memory crosses personal and Tec5 projects by design (D24, D41). The Working Agreement rule 4
  keeps the two infrastructures separate and this does not enforce that for memory: a Tec5
  preference or decision can be recalled in a personal project and the reverse. Recorded for the
  owner's review.
