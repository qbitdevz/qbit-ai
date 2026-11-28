# Context budget: what qbit-ai puts in front of the model, measured

Measured 2026-11-28 with `scripts/measure-context.mjs` on a real Pi 1.6.0 session. Task: `odd/tasks/product-parity.md`, P1, S2 and S7.
Build spec: [01-phase0.md](../build/phase0/01-phase0.md). This answers the "Not measured separately" rows of
[product.md](product.md) section 4.2 and is the exit evidence of Phase 0a for the meter.

## How it was measured

One session, Haiku 5.5 through the Claude bridge (`claude-bridge/claude-haiku-5-5`), first message "Reply with the single word: ok",
`pi -e <qbit-ai worktree> --mode rpc` started in an empty temporary git folder with `QBIT_HOME` in a temporary folder,
`QBIT_MEMORY=off`, and `PI_CODING_AGENT_DIR` pointing at the owner's qbit home only so the model could be reached (the credential
file was never read or copied; sessions were written to a temporary `--session-dir`). Three runs:

| Run | Pi arguments added | What it shows |
|---|---|---|
| **B (the table below)** | `--no-skills --skill <worktree>/skills` | qbit-ai on a clean machine: only qbit's skill is listed |
| A | none | the same, on the owner's machine: 68 skills from his global folders are listed as well |
| C | no `-e`, `--no-skills` | bare Pi through the same bridge, to isolate what qbit-ai adds |

What the transcript exposes. Pi writes the first system message into the session file and into the RPC `message_end` event
with every prompt section by name (`preamble`, `tools`, `rules`, `docs`, `addendum`, `project_context`, `skills`, `cwd`) and every
tool declaration (`toolsAdded`), and it records the usage of the first call (`docs/session-format.md`). So the layers below are read,
not guessed. Tokens are bytes divided by four, rounded up (the convention of `docs/reference/assembly.md`); the real first-call
tokens come from the provider's usage line.

To repeat it: run Pi as above, then `node scripts/measure-context.mjs <session .jsonl or the RPC output>`. `--static` measures
the layers qbit-ai controls straight from the repository, with no session.

## Per-layer table (run B, clean machine)

| Layer | Bytes | ~Tokens (bytes / 4) | Read from |
|---|---|---|---|
| Pi's own prompt (preamble 126, tool list 274, rules 589, docs 1,290, cwd 62, section tags 23) | 2,364 | 591 | sections `preamble`, `tools`, `rules`, `docs`, `cwd` |
| **qbit-ai core** | 6,149 | 1,538 | section `addendum`, before the mode paragraph |
| **Mode paragraph** (organic) | 117 | 30 | section `addendum`, the `Mode:` paragraph |
| **Tool declarations, qbit-ai's** (9 tools) | 5,740 | 1,435 | `toolsAdded`, JSON of name, description, parameters |
| Tool declarations, Pi's (read, bash, edit, write) | 2,712 | 678 | `toolsAdded` |
| **Skills listing, qbit-ai's** (interface-design) | 430 | 108 | section `skills`, its entry |
| Skills listing, heading | 324 | 81 | section `skills`, the rest |
| Context files (AGENTS.md, CLAUDE.md) | 0 | 0 | section `project_context`: absent (empty folder, empty qbit home) |
| First user message | 30 | 8 | first user message |
| **Total read from the transcript** | **17,866** | **4,467** | |
| **Real first call** (provider usage: input 2, cache read 4,051, cache write 5,542) | | **9,595** | provider usage |
| Not explained by the layers | | 5,128 | see "What is not in the transcript" |

qbit-ai's share of the bytes read: core, mode, its tools and its skill are 12,436 of 17,866 bytes (70%).

### Tool declarations, per tool (bytes of the JSON declaration; the description alone in brackets)

| Tool | Owner | Declaration | [Description] |
|---|---|---|---|
| subagent_run | qbit-ai | 1,376 | [598] |
| edit | Pi | 1,148 | [326] |
| qbit_declare | qbit-ai | 1,130 | [372] |
| qbit_ask | qbit-ai | 1,116 | [270] |
| qbit_remember | qbit-ai | 804 | [285] |
| read | Pi | 653 | [303] |
| bash | Pi | 512 | [248] |
| write | Pi | 399 | [127] |
| subagent_continue | qbit-ai | 382 | [222] |
| qbit_recall | qbit-ai | 316 | [131] |
| subagent_cancel | qbit-ai | 217 | [87] |
| subagent_status | qbit-ai | 206 | [94] |
| subagent_result | qbit-ai | 193 | [63] |

The parameters (schemas) and names are about 63% of qbit-ai's declaration bytes (5,740 B declared, 2,122 B of descriptions). The ceilings of this
phase cover the descriptions, which are text a person writes; the schemas are a Phase 4 item.

## What the differences say (real tokens)

| Run | Real first call | Skills listed |
|---|---|---|
| C. Bare Pi through the bridge | 4,803 | 0 |
| B. qbit-ai, clean machine | 9,595 | 1 |
| A. qbit-ai on the owner's machine | 22,037 | 68 (67 of the owner's, plus qbit-ai's) |

1. **qbit-ai adds about 4,800 real tokens** to bare Pi (9,595 minus 4,803; run C was measured before two description edits of this
   phase, which do not change it). Its layers hold 12,760 bytes (12,436 plus the 324-byte skills heading), so the real figure is
   about 2.7 bytes per token, not 4: **bytes / 4 undercounts qbit-ai's text by about 1.5 times** on this model (rule IDs, tables and
   JSON schemas tokenize densely). One model and one run: read it as an order of magnitude. The byte ceilings are exact; the token
   column is an estimate.
2. **The owner's own skills are the largest layer on his machine**: 67 other skills plus the listing heading are 31,322 bytes and about 12,440 real tokens
   (22,037 minus 9,595), 56% of that first call. qbit-ai does not hide them; `qbit doctor` is to show the count and the bytes
   (product.md 4.2). The trials' "about 19,800 tokens" for qbit-ai were this case, not the clean one.
3. **The core is about 1,500 estimated tokens, roughly 16% of the clean first call** (the product document said 8% of the 19,800
   with the skills listing in it).

## What is not in the transcript, and how it was estimated

| Item | State |
|---|---|
| Provider-side overhead | The Claude bridge runs the model through its own agent layer. Bare Pi measures 1,271 tokens by bytes and 4,803 real: about 3,500 tokens are the bridge's and the tokenizer's, and they are in every run. They are not qbit-ai's. Obtained by difference (run C), not read. |
| Exact tool serialization | The meter counts `JSON.stringify({name, description, parameters})`. The provider serializes it its own way; the difference is inside the 5,128 unexplained tokens. |
| Context files | 0 B in this run (no AGENTS.md in the empty folder or the qbit home). The meter reads `project_context` when there is one (tested with a synthetic file). |
| Memory recall, harness notices, the declaration result | Not in the first call. Memory was off (`QBIT_MEMORY=off`). Not measured; product.md 4.2 keeps their proposed ceilings. |
| Core as injected against the file | The file is 5,965 bytes; the session holds 6,149. The `{R}` (four times) and `{P}` placeholders are replaced by absolute paths, 184 bytes here. The 6,000-byte test (S3) reads the unresolved file, so the real core can pass 6,000 on a machine with long paths. See D50. |
| Dangling pointer found | The core says "formats: {R}/report.md" and `rules/report.md` does not exist. Not fixed here (Phase 4 rewrites the core). |

## Ceilings enforced by a failing test

`test/context-budget.json` holds one ceiling per layer qbit-ai controls: today's bytes plus 10%, rounded up to 10, except the
core, which keeps its 6,000 B ceiling. `test/context-budget.test.ts` fails when a layer passes its ceiling, when a tool, skill or
rules file has no ceiling, and when a ceiling sits more than 15% (plus 10 B) above its text, so ceilings fall as text shrinks.
The "Product target" column is the Phase 4 goal from product.md 4.2; the ceiling is not moved there yet because it would not be
a measurement.

| Layer | Measured (B) | Ceiling (B) | Product target (Phase 4) |
|---|---|---|---|
| Core (`rules/core.md`) | 5,965 | 6,000 | 6,000 |
| Mode paragraph, organic / full delegation | 116 / 244 | 130 / 270 | 300 |
| qbit_declare description | 372 | 410 | 300 |
| qbit_ask description | 270 | 300 | 300 |
| qbit_remember description | 285 | 320 | 300 |
| qbit_recall description | 131 | 150 | 300 |
| subagent_run description | 598 | 660 | 300 |
| subagent_continue / status / result / cancel | 222 / 94 / 63 / 87 | 250 / 110 / 70 / 100 | 300 |
| interface-design frontmatter description | 248 | 280 | 160 |
| rules/task.md | 1,496 | 1,650 | 2,000 |
| rules/review.md | 1,373 | 1,520 | 2,000 |
| rules/test.md | 828 | 920 | 2,000 |
| rules/status.md (empty; mechanism to delete in Phase 4) | 0 | 0 | deleted |
| Always loaded by qbit-ai (core + larger mode + all tool descriptions + skill descriptions) | 8,579 | 9,440 | |

Two descriptions were shortened while writing the duplication lint, because they restated core text: `qbit_ask` 414 to 270 B,
`qbit_remember` 506 to 285 B (see the build spec). The ceilings above are after that; the session above was run after it too.

Not under a ceiling in this phase, and why: Pi's own prompt and tools (not ours; reported above), the parameters of each tool schema
(no test can read them without Pi's packages; Phase 4), memory recall and notices (no measurement yet), the user layer (doctor, Phase 2
of qbit-shell).
