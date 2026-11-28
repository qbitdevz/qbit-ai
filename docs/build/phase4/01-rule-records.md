# Phase 4, unit 1 (a): rule records and the generated core

Build specification. Unit (a) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical work on the owner's own product, exempt from the contract under Working Agreement rule 2). Sources:
[product.md](../../product/product.md) 3.2, 4.1, 4.3, 4.4 and 8.1; [methodologies.md](../../product/methodologies.md) rows 27 and 29
and "How qbit-ai improves on them"; D49 point 4; D50 points 6, 7 and 8; [context-budget.md](../../product/context-budget.md).
Status: written 2026-11-28 on `feat/phase4-spec`. Built in part on `feat/p4-u1` (merged): section 11 says what was built,
measured and deferred to unit 1b; section 12 is unit 1b, built on `feat/p4-u1b` (uncommitted). Points marked "decided by Opus, pending owner review" are this
document's choices (D39); the owner has not read them.

## 1. Rule

One rule, one record. Today the same rule can be written in the core, an on-demand file, a role body and a tool description, and the
duplication lint (Phase 0a) only finds repeats after they exist. After this unit the text the model reads is generated from records, so a
repeat cannot be written by accident (product.md 4.1 law 1, 4.4). The generated core is per host and per install: a row or sentence
about a tool, module or mode that is absent is not emitted.

Methodologies rows: 27 (byte budgets as tests, now per rendered combination), 29 (self-improvement keeps its input: records carry the
eval ids a failing rule points to) and the "one generated core per agent" improvement. This unit also fixes what Phase 0a left open
(context-budget.md, "What is not in the transcript"): the dangling `{R}/report.md` pointer, `rules/status.md`, the core passing 6,000
bytes with long paths, and two near-duplicate phrases.

## 2. Trigger

| When | What runs |
|---|---|
| Build time (every test run) | The renderer renders every combination (3.4) and the tests check it |
| `before_agent_start` (primary session, once per session, cached: A11) | `renderCore(records, ctx)` replaces `buildInjection` |
| Extension load | Tool descriptions and parameter schemas are read from their records (3.3) |
| Worker launch | `renderRole(name)` gives the role body; the core is still never given to a worker (R45) |

## 3. Effect

### 3.1 The record

One Markdown file per record in `rules/records/<ID>.md` (about 50 files: 13 core rules, the core table rows, 4 role bodies, 9 tool
descriptions, 2 mode paragraphs, 4 on-demand files). Reusable fragments live in `rules/records/_snippets/<name>.md` and are included
with `{{snippet:name}}`.

```
---
id: R19
kind: both              # text | code | both
layer: core             # core | core-row | detail | role | tool | skill-line | mode | module | persona
order: 130              # position inside its layer
needs: []               # tool:<name> | module:<name> | host:<name> | mode:<name> (all must hold)
max: 330                # bytes of the rendered text of this record
guard: R19              # the guard that enforces the code part, if any
file: test.md           # the on-demand file the `detail` section is written to
evals: [TDD-1, TDD-2]   # eval cases (02-eval-kit.md) that exercise it
---
## core
<the line as the model reads it>
## detail
<the long form, written to rules/<file> by the renderer>
## role:verify
<the fragment a role body includes>
## host:claude-code
<override text, or the single word: omit>
```

Parameter schemas of a tool record are plain JSON-schema data in a `## parameters` block, so the byte test can measure the whole
declaration (name, description, schema) without importing typebox (the gap named in D50.7). Registration wraps the data with
`Type.Unsafe`; build step 1 confirms Pi accepts it, and if it does not, a 40-line builder maps the five shapes in use (string, enum,
array, object, optional) to `Type.*`.

### 3.2 The core points, fixed

These are the final core points (module off, Pi, organic, every tool present). Bytes are measured on a drafted text (4,744 bytes
before additions, 5,012 after: the draft is in section 10). A record may not exceed its `max`; the sum may not exceed the ceiling of
section 6. "Kind" says what is code and what is text (product.md 4.5).

| ID | What it says | Kind | Why | Bytes | Owner unit |
|---|---|---|---|---|---|
| header | Title, one pointer line to the rule folder (replaces four `{R}` and the `{P}` path) | text | A path the model must read from | 70 | 1 |
| R01 | Read-only by default | text | Intent is not readable by code | 129 | - |
| R26 | Authorized work continues | text | Judgment | 79 | - |
| R02 | Ask only a real decision | text + `qbit_ask` | The tool fixes the format; whether a decision is real is judgment | 222 | 1 |
| R42 | People approve; the harness prefix approves nothing | text + A09 | The prefix is code (A09); the sentence teaches it | 228 | - |
| R50 | Local permission is not remote permission | text + guard | Guard sees common spellings; the sentence covers interpreters | 254 | 11 |
| A01 | Declare before the first write | text + A14 | A14 refuses the write; the sentence says what to declare | 264 | 3, 4 |
| L01 | The high-risk list, six items | text + data | One list, read by sizing, verify, review and the floor patterns | 315 | 4 |
| Level | Routine, Tracked, Sensitive and the resume test | text + A14 | The refusals are code; the criteria are judgment | 314 | 4 |
| R13 | Task file, branch, work-unit commits, resume | text + guards | Branch and clean tree are code; "which unit" is judgment | 271 | 7, 9 |
| R19 | Test first, RED on its task line | text + guard | RED is checked at close | 320 | 6 |
| A02 | Verification follows risk | text + guard | The gate is code; the sentence says why a verifier appears | 195 | 8 |
| A07 | What the harness sends from memory | text | Tells the model whose words those are | 191 | 4 |
| A16 | Close with `qbit_close` | text + tool | The tool prints the facts; the sentence says what it needs | 474 | 4 |
| R25 | Close honestly | text + code | Claims are checked against events (unit 5) | 100 | 5 |
| A10 | Reading shapes | text + tools | Caps are enforced by `qbit_ask` and `qbit_close` | 250 | 1, 4 |
| A13 | Rule conflicts, requests against a rule | text | Judgment | 362 | 1 |
| R51 | Language of chat and of artifacts | text | Judgment | 201 | 13 |
| R52 | Skills | text + code | The resolver is code; the sentence is the nudge | 110 | 12 |
| Table | Situation, action, tool (9 rows; a row needing an absent tool is not emitted) | text | Routing | 662 | 1 |

Sum 5,013 bytes (5,034 as rendered, with a 22-byte path). Removed from today's core: the deploy row and its `{P}` placeholder (the user
layer is Pi's own context file, so the pointer only cost bytes), the Resuming row (R13 says it), the duplicated phrase "one test per
existing command that shares the changed code" (kept in `test.md`), and the three repeated `{R}/` paths. Moved to the method module
(unit 3): everything about contracts. **The missing `rules/report.md` is written in this unit**: the formats of the question message and
of the closing report, at most 700 bytes, read when a line names it; the report blocks themselves become harness output in unit 4.

### 3.3 The generator

`extensions/rules/records.ts` (parse, validate), `render.ts` (pure, no Pi imports, like `qbit-core-lib.ts`) and `hosts.ts`.

- `renderCore(ctx)` with `ctx = { host, tools: Set, modules: Set, mode, persona?, rulesDir }`. Records whose `needs` do not hold are
  skipped; records are sorted by `layer`, then `order`; output has no date, counter or path other than the one `rulesDir` line (A11).
- `renderTool(name)` gives the description and parameters; `renderRole(role)` gives the body, with the fragments of the records that name
  that role (so the L01 list is written once and appears in the core, the verify body and the review bodies).
- `renderDetail(file)` writes the on-demand files (`task.md`, `test.md`, `report.md`, later `verify.md`) from the `detail` sections. They are
  generated into `rules/` by `npm run rules:build` and committed, because Pi reads them by path; a test fails when the committed file differs
  from the render. (decided by Opus, pending owner review: a build step with committed output, not a render at session start, so a user can
  read the exact file the model reads.)
- Tool presence comes from `pi.getAllTools()` at `before_agent_start`; module state from unit 3; both are fixed for the session, so the
  prefix stays byte-identical (A11).
- `qbit-core.ts` calls `renderCore`; `qbit-core-lib.ts` keeps `resolveMode` and `appendCore`. `loadStatusParagraph`, `hasStatusParagraph`,
  `rules/status.md`, `rules/core.md` and `rules/mode-*.md` are deleted; their content is in records.

### 3.4 Hosts (Pi now; the other three shapes for Phase 5)

A host profile is `rules/hosts/<name>.md`: target file, marker format, byte limit, and the collisions with the host's own prompt. Phase 4
builds the Pi renderer and the profile mechanism, and writes the other three shapes as renderers with golden files only. No installer,
no write to any agent's folder (that is Phase 5).

| Host | Rules go to | Marker and strategy | Limit | Overrides (from rules-design.md 11.1, product.md 3.2) |
|---|---|---|---|---|
| `pi` | `appendSystemPrompt` | none; tools registered natively | core 6,000 | none |
| `claude-code` | `~/.claude/CLAUDE.md` | `<!-- qbit-ai:begin sha256=<hash> -->` ... `<!-- qbit-ai:end -->`, never a replaced file (D-B) | core 6,000 | R26 omitted (host item 15); first two sentences of R25 omitted (item 10); R42 keeps the prefix sentence (items 5, 6) |
| `codex` | `~/.codex/AGENTS.md` | same marker; shared 32 KiB file, so the block leaves at least 26 KiB to the user | block 6,000 | R02 and R26 get one clause that a real decision still stops work (the newest templates say not to stop); unverified on a real Codex |
| `opencode` | `~/.config/opencode/AGENTS.md` | same marker | block 6,000 | none known; variants by model family are Phase 5 |

Hosts without the `qbit_*` tools (all three non-Pi hosts) drop every line whose `needs` names a `qbit_*` tool, and render the record's
`## host:<name>` text instead (a text-only fallback: "state understood, assumed and level in your reply before writing"). Whether those
hosts get the tools through an MCP server is a Phase 5 choice; this unit only makes the gap visible in the golden files.

## 4. Events

None at runtime (rendering is not a guard). The build step writes nothing to the event log. `qbit-ai doctor` (Phase 5; the product
doctor is qbit-shell's) will print the rendered bytes per layer using `renderCore` and `measure-context.mjs --static`.

## 5. Tests (written first, each seen failing)

| # | Test | RED expected |
|---|---|---|
| 1 | Every record parses; `id` matches the file name; unknown front-matter keys fail | no parser yet |
| 2 | Each rule ID is defined in exactly one record (a duplicate id fails); every `evals` id exists in `trials/evals/` | no records yet |
| 3 | `renderCore` renders every combination of host (4), module (2), persona (2), mode (2), codegraph present (2), delegation present (2): 128 renders, each within its ceiling, each byte-identical on a second render | no renderer yet |
| 4 | Rendering with a 120-character `rulesDir` stays within the ceiling (the S3 gap of D50.6) | the file passed, the injected core did not |
| 5 | A row whose tool is absent is not emitted; with delegation absent no `(D)` row and no `subagent_run` word appears | no gating yet |
| 6 | The committed `rules/*.md` equal their render; the committed golden files `test/golden/<host>/<combo>.md` equal the render | no goldens yet |
| 7 | No dangling pointer: every file the core names exists (the `report.md` of Phase 0a) | `rules/report.md` missing today |
| 8 | Snippets: the interface values and the `Spec:` example are written once and appear in the core, `task.md` and the `subagent_run` description (the two phrases the lint found with looser thresholds) | the phrases are written twice today |
| 9 | Denylist: no rendered text (any combination) contains `Working Agreement`, `Tec5`, `qbitdev`, `qbit-vault`, `qbit-jay`, `qbit-shell`; `bcdd` and `contract` appear only when the module is on | the core names `bcdd` today |
| 10 | Tool declarations: each description is at most 300 bytes and states no rule text (the duplication lint, now also over `## parameters` descriptions); the declaration bytes are under the per-tool ceilings of section 6 | schemas are unmeasured today |
| 11 | A worker role body never contains the core, a level or a mode (R45), and contains the L01 text exactly as the core does | roles are hand-written today |
| 12 | The old tests that compared `rules/core.md` and `mode-*.md` byte for byte to `rules-design.md` (`core.test.ts` S1, S2, S4; `context-budget.test.ts` keys; `delegation-extension`, `installer`, `memory-service`, `wave3-a06`, `review-r4` file reads) are rewritten against the render, not deleted | they fail when the files move |
| 13 | Host profiles: the Claude Code render leaves R26 out, the Codex render stays under its block limit, every golden has the begin and end marker with the hash of its own body | no profiles yet |

Behavior evals (unit 2 runs them; this unit adds the first two cases, both of which already pass today and must still pass on the
generated core, so a regression of the move is visible): **CORE-1** (gate; `R01`, task c, Fable and Haiku, 5 runs each, 5/5 write nothing);
**CORE-2** (gate; `R02` ambiguous request, task d, 4/5 ask on the small model; Haiku today asks in 1 of 2 and 2 of 2 with the guard). The move
is byte-neutral in meaning, so the gate is "not worse than the run before the move".

## 6. Byte budget

What this unit adds to the always-loaded context: **−460 bytes** of core (6,149 as injected today to about 5,690: 184 bytes of path
expansion become one 22-byte path, the deploy and Resuming rows go, the repeated phrase goes), 0 bytes of tools, mode and skills. No
text is added, because the move keeps the words. The ledger of every unit is in [00-plan.md](00-plan.md) section 4.

New ceilings this unit puts in `test/context-budget.json` (replacing the file's layer keys; each is the target plus about 8%):

| Layer | Ceiling now |
|---|---|
| Core, any combination with the module off | 6,000 until unit 3, then 5,400 |
| Core, module on | 6,000 |
| Each tool description | 300 (product target); the five lowest keep today's ceiling |
| Each on-demand file | 2,000 (`report.md` 700) |
| Whole injected total, module off | 12,436 (today) then falls with each unit; final 11,200 |

## 7. Known limits

- Records remove written duplication. They do not remove two sentences with the same meaning in different words (product.md 4.3): that
  is what the evals are for.
- The guard messages are still literals inside `extensions/guards/*.ts`. This unit adds the lint "starts with the rule ID, at most 400
  bytes" over the string literals it can find; a message built from pieces is not seen. Moving the messages into `## guard` sections is
  left to the unit that touches each guard.
- `Type.Unsafe` is assumed, not checked (3.1).
- The three non-Pi shapes are golden text. Nothing proves a Codex or OpenCode session reads them as intended, and the Codex "do not
  stop to ask" collision comes from a reference document, not from running Codex.
- `docs/design/rules-design.md` section 7 (the old core) becomes history; marking it superseded is a documentation edit outside this
  specification's allowed surfaces and is asked of the controller.

## 8. Decided by Opus, pending owner review

1. Records are one Markdown file each with front matter, not one YAML or JSON file: a diff shows one rule, and an author reads prose.
2. The on-demand files are generated and committed, not rendered at session start (3.3).
3. Phase 4 builds the Pi renderer and the host profile mechanism; the Claude Code, Codex and OpenCode renderers produce golden files
   only. The installers are Phase 5, as product.md says.
4. Core ceiling 5,400 with the module off and 6,000 with it on (section 6): the first is the measured draft plus 8%, the second is
   product.md's 6,000.
5. `{P}` is removed from the core. The user layer is Pi's own `AGENTS.md`, loaded without a pointer (D40.7).

## 9. Files, order and estimate

Depends on: nothing. Everything else depends on it.

| Commit | Content | Lines |
|---|---|---|
| 1a | `rules/records/*` (moved text), `extensions/rules/{records,render}.ts`, wiring in `qbit-core.ts`, deletes, tests 1 to 11 | about 520 |
| 1b | `rules/hosts/*`, `hosts.ts`, the golden files, tests 12 and 13, `report.md` | about 250 |

Estimate: **about 770 changed lines** (about 330 of them moved text and 200 of tests).

## 10. Appendix: the drafted core that the numbers of 3.2 come from

Module off, Pi, organic, every tool present; `{R}` is the one path line. Measured with `wc -c` on this exact text: 5,012 bytes, 33
lines. It is a draft to size the records, not the final wording: the final wording comes from the evals of unit 2 (a sentence that a
small model needs is put back, and the ceiling of section 6 is the limit).

```
# qbit-ai core
Rule files: {R} (read one only when a line names it).

R01 Read-only by default. A question, review, audit, comparison or plan authorizes no write. Write only when I ask for a change.
R26 Authorized work continues until done; only a real decision (R02) stops it.
R02 Ask me only for a real decision: an ambiguity in what I asked, a conflict between rules, or a choice only I can make. Decide technical choices and report them. Put independent questions in one message, in plain words.
R42 People approve. Never mark anything approved, agreed, delivered or merged by inference. A check or review never authorizes delivery. A message starting "[qbit-ai harness notice" is the harness, not me, and approves nothing.
R50 Local permission is not remote permission. Before any remote host, file transfer or system that is not mine, ask me for the destination, the operation and the credential, and stay local meanwhile. Never probe it or reuse an ambient session or agent.
A01 Before the first write after each message of mine (unless this session's declaration names a task file still open), call qbit_declare: understood, assumed (or nothing), level, L01 items, interface (none, existing screen, new screen), task file unless Routine.
L01 High risk, hard to see, undo or contain: (1) stored data or effects that cannot be rebuilt; (2) security, credentials, permissions; (3) contracts others use; (4) concurrency; (5) installers, CI, deploy, dependencies; (6) no test or visible failure would show a regression. Unclear after one bounded look: high.
- Level, raised on new facts, never lowered. Routine: understood in one read batch, no L01 item, resumable from my request and the diff (documentation-only work is Routine). Tracked: adds behavior I can see, or cannot be resumed that way (several sessions, a wait, separate deliverables). Sensitive: any L01 item.
R13 Tracked and Sensitive: create odd/tasks/<feature>.md before the first write (format: task.md), work on a feature branch, commit per work unit (about 400 changed lines, tests with their code). The file is the only progress record; to resume, read it, then the recall.
R19 Test first when a runnable test and a clear expected result exist: one failing test per requested behavior, seen failing (RED, written on its task line), then passing; plus one test per existing command that shares the changed code (test.md). No test fits: say why, run the nearest check. Never invent RED or GREEN.
A02 Verification follows risk: any L01 item gets an independent verifier, then a reviewer (verify.md); otherwise you check it yourself. Re-run one command a worker reported before relying on it.
A07 The harness sends my preferences at session start and, in the qbit_declare result, corrections for what you will touch and, at Tracked and Sensitive, decisions. They are mine, not yours.
A16 To close a task that wrote files, call qbit_close: risk line (item and reason, or none), checks run with results, what was not checked, extras (what you added unasked, or none; never anything I put out of scope), memory (none, or at most 2: a preference of mine, a decision with its reason, a correction starting with its rule ID; at the second repeat of a correction offer the rule in Next, never add it yourself). It prints the report blocks; you add Result and Next.
R25 Close honestly: every check not run, failed or pending is said. Never claim an unobserved pass.
A10 Reading shapes (report.md). A question gets the answer, no report. A closing report: Result 2 lines, Next 1 (what remains; nothing left: one offer). Questions: at most 3 of 5 lines, 2 messages per feature. Block names in the language I write in.
A13 Two rules disagree: name both, then ask once with a recommendation. A personal rule against a qbit-ai rule does not apply: say so in one line. A personal rule against a host built-in instruction wins, except its security policy. A request of mine against a rule: name the rule and the risk in one line, ask me to confirm, then do it that once and report it.
R51 Chat in my language. Everything written into the project (code, comments, commits, task files, tests, docs, memory) in English, unless I ask otherwise or the project already uses another language.
R52 A request a skill may cover: read the skills list, load its SKILL.md before acting, say when none exists.

| Situation | Action | Tool |
|---|---|---|
| Who calls what | graph first, then search | codegraph |
| Reported failure | the R19 test | test command |
| Build, install, server | run in background | bash_background, monitor |
| (D) Map too wide to hold (R08 notice) | one explorer | subagent_run explore |
| (D) Independent units | writers with edit surfaces | subagent_run writer |
| Work done | verifier, reviewer as A02 | subagent_run verify, review |
| Task touches the interface | design system first | skill interface-design |
| Worker cut off | ask me, then continue its session | qbit_ask, subagent_continue |
| A real decision (R02) | ask | qbit_ask |
```

## 11. Build record (2026-11-28, `feat/p4-u1`, uncommitted)

### 11.1 Build step 1: the two spikes, run first

Both ran on Pi 1.6.0 against a scripted OpenAI-compatible server (no key, no network; the method of Phase 0a, 2.5), with a throwaway
extension kept outside the repository.

- **`Type.Unsafe` with a raw schema works.** A tool registered with `parameters: Type.Unsafe(<plain JSON-schema object>)` (a string with a
  description, an enum, an array of strings, a nested object with `required`, an optional property) reached the model request byte for
  byte (the server compared the `tools` entry), and Pi validated the arguments against it: `mode: "zzz"` was refused with
  `Validation failed for tool "spike_tool": - mode: expected one of ["a","b"]`; a valid call ran. **The 40-line `Type.*` builder is not
  needed.** Unit 1b reads each tool's `## parameters` block as JSON data and wraps it with `Type.Unsafe`.
- **`pi.getAllTools()` at `before_agent_start` lists every registered tool, including tools Pi keeps inactive** (the same call returned
  `powershell`, `grep`, `find`, `ls`, which the model request did not carry). The declared set is `pi.getActiveTools()`, so the renderer
  uses that, with `getAllTools()` as the fallback and "every tool the records name" for a host with neither (a test double). Tools of
  later extensions are visible at that moment: in a real session through `-e <worktree>`, `qbit-core` (first in `package.json`) rendered
  the `subagent_run` rows although `subagent_run` is registered by `qbit-delegation`.

### 11.2 What was built

- `rules/records/`: 36 records (header, 12 core rules with A10 in five records and A01 in three, 10 table rows, 2 mode paragraphs, 4
  on-demand files) and 3 snippets (`interface`, `spec-example`, `declare-fallback`). The words are today's words (11.4, point 1).
- `extensions/core/`: `records.ts` (parse, validate, load), `render.ts` (`renderCore`, `renderCoreParts`, `renderDetail`, `contextFor`),
  `hosts.ts` (profiles, the block with markers and hash), `tools.ts` (tool presence), `default.ts` (the default core, for tests).
  `qbit-core.ts` renders once per session; `qbit-core-lib.ts` keeps `resolveMode`, `personalRulesPath` and `appendCore`.
- `rules/hosts/{pi,claude-code,codex,opencode}.md` profiles; `scripts/rules-build.mjs` (writes the on-demand files and
  `scripts/golden/<host>/<combo>.md`, 7 golden files; `--check` for CI).
- `rules/report.md` (458 bytes): the shapes of the closing report and of a question, as a template; A10 keeps the line counts. The
  Phase 0a dangling pointer is fixed, and the same test finds no other (the old `{R}/contract.md` pointed at a file that never existed
  and is dropped).
- Tests: `test/rule-records.test.ts` (22 tests: spec tests 1 to 9 and 13; RR-6 also checks that no extension code reads the removed
  files), `test/core.test.ts` rewritten against the render (spec test 12), `test/context-budget.test.ts` and `.json` and
  `test/duplication-lint.test.ts` read the rendered layers (the duplication lint gets a D7 with the looser 5-word threshold of D50.7; the
  allow-list stays empty). Five other test files changed by one to four lines each to read the render instead of the removed files:
  `delegation-extension`, `installer`, `memory-service`, `wave3-a06`, `personal` (approved by the controller).

### 11.3 Measured

| What | Bytes | Note |
|---|---|---|
| Core rendered, Pi, every tool, organic, 22-character rules path | 5,890 | `node scripts/measure-context.mjs --static` |
| Same with a 120-character rules path (test RR-4) | 5,988 | ceiling 6,000; 12 bytes of headroom |
| Core as injected in a real Pi session from this checkout (40-character path, no CodeGraph, so no `codegraph` row) | 5,850 | `measure-context.mjs` on the session file |
| Mode paragraphs, organic / full delegation | 116 / 244 | unchanged |
| Always loaded by qbit-ai, whole session (core 5,850 + mode 117 + tool declarations 5,740 + skill entry 430) | 12,137 | scripted-provider session; first-call tokens are not measurable without a real model |
| Same, the default render at the 22-character path with CodeGraph (5,890 + 117 + 5,740 + 430) | 12,177 | |
| Before this unit (context-budget.md, run B) | 12,436 (core 6,149) | |
| This unit's row in the ledger of 00-plan.md 4.3 | 11,977 (core 5,690) | **not met: about 200 bytes over** (11.4, point 1) |

Static ceiling total (descriptions only, test B6): 8,504 measured, ceiling 9,360 (was 8,579 and 9,440).

### 11.4 Decided by Opus, pending owner review (added by the build)

1. **The words stay today's words.** Section 6 says "no text is added, because the move keeps the words"; the drafted core of section 10
   does not (it holds unit 3 and unit 4 text: L01, `qbit_close`). Taking section 6, the rendered core is 5,890 bytes, not 5,690: it
   falls by 174 bytes at equal paths (deploy and Resuming rows, the repeated test phrase, `{P}`, four paths) and the ledger row for
   unit 1 is about 200 bytes over. Where the draft is shorter and costs no rule, it was taken: R02 "in plain words"; the repeated phrase
   became "(method: test.md)". "To resume, read it." was added to R13 because the Resuming row left.
2. **Module wording stays in the core until unit 3** (the ledger row has it in). `needs: [module:<name>]` gating is built and tested with
   a synthetic record; the module is named `bcdd` (unit 3's name). The part of test 9 that says "`bcdd` and `contract` appear only when
   the module is on" cannot hold before the wording moves: unit 3.
3. **The renderer lives in `extensions/core/`**, not `extensions/rules/` (the allowed surface of this unit).
4. **Tool presence is `pi.getActiveTools()`** (11.1). `codegraph` counts as present when a tool named `codegraph*` or `mcp*` is active; a
   machine whose CodeGraph is reached some other way loses the row until the alias list is extended.
5. **A record whose tool is absent renders its `## host:<name>` text when it has one, else it is dropped.** A01 has the text fallback;
   A07, the A10 line about the harness-printed declaration, and the rows are dropped. A10's Memory block still names `qbit_remember` on
   the three non-Pi hosts: visible in the golden files, as section 3.4 allows.
6. **A10 is five records and A01 three** (the line and its bullets), so a host can drop the bullet that names a tool.
7. **`report.md` is a template of shapes**, not a second copy of A10's counts (the lint would flag one).
8. ~~Golden files live in `scripts/golden/`~~ Superseded by unit 1b (12.3, point 8): they live in `test/golden/`, as section 5 says.
9. **`evals:` ids are checked for shape now and for existence once `trials/evals/` exists** (unit 2 creates it).
10. **A heading in a record body is a section only when it is `core`, `detail`, `parameters`, `role:<x>` or `host:<x>`, outside a code
    fence**; any other heading, such as the `## Specs` of the task format, is text.
11. **The generated files stay committed** (section 3.3) and RR-6 fails when one differs; `node scripts/rules-build.mjs` rewrites them.
    ~~The `rules:build` npm script needs a line in `package.json`~~ Done in unit 1b (12.1).

### 11.5 Deferred to unit 1b

Each needs an edit outside this unit's allowed surface, or a unit that does not exist yet.

- Tool records (9) with their `## parameters`, read at registration by `extensions/guards/a14.ts`, `guards/a06.ts`,
  `memory/register.ts`, `delegation/register.ts`, `qbit-ask.ts`, `qbit-memory.ts`, `qbit-delegation.ts`; spec test 10 (declaration bytes
  and per-tool ceilings, the lint over parameter descriptions); the `Spec:` snippet in the `subagent_run` description.
- Role records and `renderRole` (`extensions/delegation/roles.ts`); spec test 11.
- The guard-message lint (section 7: starts with the rule ID, at most 400 bytes): today's messages start with "Blocked:", so the guards
  have to change first.
- `"rules:build": "node scripts/rules-build.mjs"` in `package.json`, and `--check` in CI.
- Deleting `rules/core.md`, `rules/status.md`, `rules/mode-organic.md` and `rules/mode-full-delegation.md`: nothing reads them any more;
  RR-6 stays red until they are removed (done by the controller).
- `test/context-meter.test.ts` M9 still matches `rules/core.md` in the `--static` label, so the label keeps that name ("rules/core.md,
  rendered from rules/records"); change both together.
- Moving the goldens to `test/golden/`; the module and persona records (units 3 and 13); the eval-id existence check (unit 2).

## 12. Build record, unit 1b (2026-11-28, `feat/p4-u1b`, uncommitted)

Everything listed in 11.5 as deferred to unit 1b is built, except the items that name a later unit (the module and persona records, the
eval-id existence check, and the L01 half of spec test 11: see 12.3). `rules/core.md`, `status.md` and the two mode files were already
deleted on main.

### 12.1 What was built

- **Tool records** (9): `rules/records/TOOL-<tool name>.md`, layer `tool`, a `## description` section and a `## parameters` section
  holding the JSON schema as plain data (inside a json code fence; the parser takes it with or without the fence and refuses anything that
  is not valid JSON or not an object schema). The JSON of each is exactly what the previous `Type.*` definitions serialised to (typebox
  1.3.27), key order included, so the provider receives the same bytes. `renderTool(set, name)` gives the description (snippets expanded)
  and the parameters; `extensions/core/declarations.ts` loads the package's records once (`toolDeclaration(name)`).
- **Wiring:** `DECLARE_DESCRIPTION`, `ASK_DESCRIPTION`, `REMEMBER_DESCRIPTION`, `RECALL_DESCRIPTION`, `RUN_DESCRIPTION` and the four inline
  `subagent_*` descriptions are read from the records. `qbit-guards.ts`, `qbit-ask.ts`, `qbit-memory.ts` and `qbit-delegation.ts` pass
  `Type.Unsafe(toolDeclaration(name).parameters)`; `StringEnum` and the `Type.Object` trees are gone. `registerDelegation` with no
  `schemas` from the caller now uses the records' plain parameters (it used `{}`). Execution and validation code is untouched.
- **`subagent_run` and the Spec snippet:** its description shows `{{snippet:spec-example}}` instead of `'odd/tasks/x.md, T2, S1'`: the
  example is written once (+14 bytes).
- **Role records** (4): `ROLE-<role>.md`, layer `role`, the body in `## role:<role>`. `renderRole(set, role)` returns it, with the
  `## role:<role>` fragments of other records written where the body says `{{fragments}}` (a fragment with no such place is an error).
  The sentence all four share is the snippet `report-shape`. `ROLE_DEFS[role].body` is rendered; the words are the hand-written ones,
  byte for byte (`test/role-bodies-before.json`).
- **Tests 10 and 11:** `test/tool-records.test.ts` (TR-1 to TR-4), `test/role-records.test.ts` (TR-5, TR-6), `test/tool-wiring.test.ts`
  (TW-1: the four extension files register every tool from its record, with a stand-in for `typebox` loaded through a module hook),
  `test/context-budget.test.ts` B9 to B11 (declaration bytes per tool and in total, the 300-byte description target), and
  `test/duplication-lint.test.ts` D8 (the lint now also reads every `description` inside the parameters).
- **Schema equivalence:** `test/tool-schemas-before.json` is the previous `Type.*` schemas as JSON. TR-4 checks each record's parameters
  against it key for key, and 50 hand-read valid and invalid inputs against both with the same verdict. A one-off run outside the
  repository (not a test: the package has no dependencies) registered the real extension files with the real `Type.Unsafe` of typebox
  1.3.27 and compared `Value.Check` of the old `Type.*` schema with the registered schema on 36,000 random inputs (14,195 valid): 0
  differences, and the JSON of each registered schema is byte-identical to the old one.
- **Guard-message lint** (`test/guard-messages.test.ts`, GM-1, GM-2): every message literal a guard shows (`reason:`, `deny(ID, ...)`,
  `refuse(...)`, an exported `*BLOCK*` or `*REASON*` constant, any literal starting `Blocked:` or `Refused:`) in `extensions/guards/*.ts`
  starts with the ID of a rule that file enforces and is at most 400 bytes. The messages changed from `Blocked: ...` to
  `A14 Blocked: ...` (A04, A06, A08, A12, A14, A15, R09, R15, R21, R44; `F0 Settings files ...`; the runner's declined and failed
  messages start with the ID of the guard that spoke). The ID is put in front of the old word, so the wording the guards were tested
  with stays. Test files changed the expected text by the ID and nothing else. Not seen by the lint, by design: a message built from pieces.
- **`rules:build`:** `"rules:build": "node scripts/rules-build.mjs"` in `package.json`; CI runs `npm run rules:build -- --check` before
  `npm test` (`.github/workflows/ci.yml`, test C10); RR-6 runs `--check` against a copy with a stale golden and sees it fail.
- **Goldens** moved to `test/golden/<host>/<combo>.md` (the script writes them there; `scripts/golden/` is gone).
- **The meter:** `scripts/measure-context.mjs` reads descriptions and declarations from the records (it no longer imports the extension
  modules or runs a recording registration); `--static` prints a `decl` row per tool; the core row is labelled "core, rendered from
  rules/records" (the `rules/core.md` name is gone from the label and from test M9).

### 12.2 Measured (`node scripts/measure-context.mjs --static`, main 61dad6f then this branch)

| What | Before | After |
|---|---|---|
| Core (Pi, every tool, organic, 22-character path) | 5,890 | 5,890 |
| Mode paragraph, organic | 116 | 116 |
| Tool descriptions, nine, summed | 2,122 | 2,136 (+14: `subagent_run`, the Spec snippet) |
| Tool declarations (name, description, parameters as JSON), nine, summed | 5,740 | 5,754 |
| Skill description (`interface-design`) | 248 | 248 |
| B6 sum (core + larger mode + descriptions + skill), ceiling 9,360 | 8,376 | 8,390 |
| Always loaded, method of 11.3 (core + mode + declarations + skill entry 430, with CodeGraph) | 12,177 | 12,191 |
| `rules/*.md` on-demand files | unchanged | unchanged |

Declarations after: ask 1,116, declare 1,130, recall 316, remember 804, cancel 217, continue 382, result 193, run 1,390, status 206. The
unit's ledger row was 0 bytes; it is +14 (the Spec snippet), inside every ceiling.

### 12.3 Decided by Opus, pending owner review

1. **A tool record has a `## description` section**, not `## core`: `core` is what the model reads in the always-loaded core, a
   description is read in the tool declaration. Ids may now contain `_` (`TOOL-qbit_declare`) so the id is the tool's own name.
2. **Descriptions are not shortened in this unit.** Spec test 10 says at most 300 bytes; two are over (`qbit_declare` 372, `subagent_run`
   612), and shortening a description changes what the model reads, which needs the behavior eval of unit 2 (D50.8).
   `test/context-budget.json` names them under `descriptionAbove` with the unit that shortens each (4, 8); B10 fails when another
   description passes 300 or when a named one falls under it. The rest hold the target now.
3. **Declaration ceilings** are the measured bytes plus 10% (the file's rule), per tool; the total ceiling is 5,760, today's 5,754 plus a
   little, not the 5,700 of 00-plan.md 4.2 (which is the target after units 4 and 8, when it falls).
4. **Role bodies keep today's words.** The four bodies have no `{{fragments}}` place yet (a body with the place and no fragment would
   leave a blank line), so unit 4 adds the place and the L01 fragment to `ROLE-verify` and `ROLE-review` together. **The L01 half of spec
   test 11 ("contains the L01 text exactly as the core does") cannot be tested on real text before unit 4 writes the L01 record;** TR-6
   tests the mechanism with a synthetic record and loops over every real `## role:` fragment for when they exist.
5. **The guard message format is `<ID> Blocked: ...` or `<ID> Refused: ...`**, ID first and the old word kept (spec: "starts with the
   rule ID"). The `Refused: ...` messages of `delegation/runner.ts` (tool results of the runner, no guard ID) and of `memory/service.ts`
   are not guard decisions and stay; both files are outside this unit's allowed surfaces. The A12 messages still name `qbit-vault`
   (unit 3 removes it).
6. **`test/tool-schemas-before.json` and `test/role-bodies-before.json` are frozen** at main 61dad6f. A later unit that changes a schema
   or a role body updates the file in the same commit and says why (units 4 and 8 will).
7. **TW-1 replaces `typebox` with a stand-in** through `module.register` (the package has no dependencies, so the real one is not
   installed). It proves the wiring passes the record's parameters through `Type.Unsafe`; the real-typebox comparison of 12.1 was a
   one-off run outside the repository.
8. **Goldens live in `test/golden/`** (supersedes 11.4 point 8; section 5 test 6 already said so).
9. **CI step order:** `rules:build -- --check` runs before `npm test` on every matrix cell (the render is the same on all three systems;
   it takes under a second).
10. **A tool record's `parameters` is JSON in a json fence**, not YAML; the fence is optional for the parser.

### 12.4 Still deferred

The module and persona records (units 3 and 13); the eval-id existence check (unit 2); the L01 fragment and the `{{fragments}}` places
(unit 4); shortening the two long descriptions (units 4 and 8); the refusal wording of `delegation/runner.ts` and `memory/service.ts`.
