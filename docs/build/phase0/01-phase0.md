# Phase 0a: measure and guard the foundation

Build specification. Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal technical work on the owner's own product,
exempt from the contract under Working Agreement rule 2). Sources: [product.md](../../product/product.md) sections 4, 7.1 and 9
(approved 2026-11-28), D45, D48 and D49 in [decisions.md](../../design/decisions.md), [methodologies.md](../../product/methodologies.md).
Open points are **D50**, decided by Opus, pending owner review. Measurements: [context-budget.md](../../product/context-budget.md).

Status: written and built 2026-11-28 on `feat/phase0`. Not committed and not tagged: the owner and the controller decide that.
Scope: the qbit-ai half of Phase 0 (0a). The launcher, setup and personal import move to qbit-shell in 0b and are not touched.

## 1. Rule

Phase 0a exits when (product.md section 9): CI is green on the three systems; the per-layer table from a real session is on disk;
ceilings are enforced by a failing test; the scripted-provider spike has a recorded result and a fallback; and a tag exists.
This piece delivers everything but the green CI run (it needs a push) and the tag (it needs the owner).

## 2. Effect

### 2.1 CI (`.github/workflows/ci.yml`)

| Item | Value |
|---|---|
| Command | `npm test` (no install step: the package has no dependencies) |
| Systems | `ubuntu-latest`, `macos-latest`, `windows-latest`, `fail-fast: false` |
| Node | 22, 24, 26 (D50.1): nine jobs |
| Triggers | push to `main`, every pull request (D50.2) |
| Token | `permissions: contents: read`, one top-level block, no job widens it; `persist-credentials: false` |
| Secrets | none; no `pull_request_target`, no `workflow_run` |
| Actions | `actions/checkout` v7.0.1 `3d3c42e5aac5ba805825da76410c181273ba90b1`; `actions/setup-node` v7.1.0 `949feb2413d6458794dcd2491c4babbbce0c15c1`; both full commit SHAs, the tag in a comment, both `node24` actions (read from their `action.yml` at that commit) |
| Cost bound | `timeout-minutes: 15` per job; concurrency group per ref with `cancel-in-progress: true` |

**Free tier, checked live on 2026-11-28** at
<https://docs.github.com/en/actions/reference/runners/github-hosted-runners> ("Standard GitHub-hosted runners for public
repositories"): "Use of the standard GitHub-hosted runners is free and unlimited on public repositories." The same page lists
`ubuntu-latest`, `windows-latest` and `macos-latest` (arm64, 3 CPU) as standard labels. The billing page
<https://docs.github.com/en/billing/concepts/product-billing/github-actions> says standard runners in public repositories do not
reduce the included compute and that larger runners are billed even in public repositories. So: the repository
`github.com/qbitdevz/qbit-ai` is public, only the three standard labels are used, no larger or self-hosted runner. **Condition:
if the repository goes private, the minutes are limited; re-check before the next run.** Headroom: unlimited while public. The suite runs in
about 5 seconds locally; the duration of a job on a runner is not measured yet (the timeout is 15 minutes).

Tests that could not run on another system were made portable (section 4), after running the whole suite under WSL Ubuntu with Node
22 and 24 and fixing what failed. macOS could not be run here (no Mac); the first CI run is its first test (section 5).

### 2.2 Context meter (`scripts/measure-context.mjs`)

`node scripts/measure-context.mjs <session.jsonl | rpc output> [--json]` reads a Pi session file or the JSON lines of
`pi --mode rpc` (`message_end` events). Both carry the first system message: prompt sections by name and tool declarations
(`toolsAdded`), plus the first user message and the usage of the first call. It replays system patches made before the first
assistant message and reports bytes and estimated tokens (bytes / 4, rounded up) for: Pi's own prompt, the qbit-ai core, the
mode paragraph, tool declarations split into qbit-ai's and Pi's and listed per tool, the skills listing (qbit-ai's skills against
the rest), context files, the first user message, any other section and a forced prompt. It prints the real first-call tokens and
the part the layers do not explain, and it never prints message content. Layers a transcript does not carry are reported as zero
with a note, never invented (`notes`). `node scripts/measure-context.mjs --static` measures the layers qbit-ai controls from
the files; the same functions feed the ceiling tests. The script is not shipped in the package (`package.json` is unchanged).

The real session and its table are in [context-budget.md](../../product/context-budget.md): `pi -e <worktree> --mode rpc` on
`claude-bridge/claude-haiku-5-5`, empty temporary git folder, `QBIT_HOME` temporary, `QBIT_MEMORY=off`,
`PI_CODING_AGENT_DIR` at the owner's qbit home for model access only, sessions to a temporary `--session-dir`; the credential file
was not read or copied.

### 2.3 Byte ceilings (`test/context-budget.json`, `test/context-budget.test.ts`)

One ceiling per layer qbit-ai controls: core, each mode paragraph, each qbit tool description (nine), each skill's frontmatter
description, each `rules/*.md` file loaded on demand, and the total qbit-ai always loads. Measured plus 10%, rounded up to 10; the
core keeps 6,000 (D50.4, D50.5). A tool, skill or rules file without a ceiling fails the test, so a new one cannot slip in.

### 2.4 Duplication lint (`test/duplication-lint.test.ts`, `test/duplication-allowlist.json`)

Sources: `rules/*.md` (core, modes, on-demand files), every `.md` under `skills/`, and the nine tool descriptions. Normalized text
(case, punctuation and markdown removed); units are lines, table cells and sentences. Finds (a) the same sentence of 6 words or more
twice, (b) near-identical units (word-set similarity 0.8 or more, 8 words or more), (c) a 12-word run shared by two sources. Every
finding must be on the allow-list with a reason and, if it is to be fixed, the phase (`"fix": "Phase 4"`); an entry that no longer
matches fails (stale).

**Duplicates found: 2, both fixed here, so the allow-list is empty.**

| Found | Between | Fix |
|---|---|---|
| "an ambiguity in what I asked, a conflict between rules, or a choice only I can make" (near-identical) | core R02 and the `qbit_ask` description | The description keeps "Ask the user one real decision (R02)" and its options and limits; the list and "Technical choices are yours" are gone. 414 to 270 bytes |
| "... its text starts with the rule ID or table row it concerns" (12-word run) | core A07 and the `qbit_remember` description | The description says "(A07)" and keeps the tool's own parameters and "Never secrets". 506 to 285 bytes |

A looser look (5-word sentences, 8-word runs, 0.7 similarity), not enforced: one phrase, "one test per existing command that
shares the changed code", in `core.md` R19 and `test.md`. Looser still (4 words, 6-word runs, 0.6) adds the interface values
("none, existing screen, new screen") in `core.md` and `task.md` and an example reference (`odd/tasks/<feature>.md, T2, S1`) in
`task.md` and the `subagent_run` description. Left for Phase 4's rule records. **What the lint cannot see:** the same meaning in different words (product.md
4.3); the parameter descriptions inside the schemas of `extensions/qbit-*.ts` (they need typebox); The lint finding few repeats is evidence about wording only, not about the core being free of duplicated ideas.

### 2.5 Spike: Pi against a scripted model

**Result: it works.** Pi 1.6.0, with qbit-ai loaded by `-e`, ran a full session against a local OpenAI-compatible endpoint declared in
`models.json`, with no network and no key (a dummy `apiKey`).

How it was run (a throwaway script; not committed, not a product): a Node `http` server on `127.0.0.1:0` answering
`POST /v1/chat/completions` with server-sent events in the OpenAI chunk shape (a `tool_calls` delta, then `finish_reason`
and `usage`, then `data: [DONE]`), one scripted step per request; a temporary agent folder whose `models.json` declares
`{ "providers": { "scripted": { "baseUrl": "http://127.0.0.1:<port>/v1", "api": "openai-completions", "apiKey": "<dummy>", "models": [ { "id": "scripted-1", ... } ] } } }`;
`PI_CODING_AGENT_DIR` at that folder, `PI_OFFLINE=1`, `PI_TELEMETRY=0`, `QBIT_HOME` and `QBIT_MEMORY=off`;
`pi -e <worktree> --mode rpc --model scripted/scripted-1 --no-skills` in an empty git folder, one `prompt` command.

Observed: two requests reached the server; the model saw all qbit-ai tools and the core in its system prompt; step 1 scripted a `write`
call; the declaration guard (A14) refused it with "Blocked: call qbit_declare before the first write of this task." and that exact text
came back to the server as the tool result in request 2; `x.txt` was not written; the session ended normally; no request left the machine.
So guards, declaration, memory (off here) and delegation can be tested end to end in CI without a model.

What is not proven: Linux and macOS (run on Windows 11 only); a tool call that passes the guard and runs; delegation with a worker
(the worker is a second Pi process and needs the same agent folder); Pi's behavior on the newest version (weekly check, later).
CI would need Pi installed on the runner (`npm install -g @earendil-works/pi-coding-agent@1.6.0`, free, pinned to the tested version).

**Fallback if it fails on a system** (in this order): (1) an in-process provider extension that registers a provider whose
`streamSimple` returns scripted events (`docs/custom-provider.md`), same Pi, no port, no HTTP shape to get wrong, more code to maintain;
(2) guard unit tests (the 545 here already drive `createGuards` and the extensions with fake `pi` objects) plus a no-model launch
(`qbit setup`, `pi --version`). Where the one copy lives: D50.9 (qbit-ai).

## 3. Tests (written first where they apply)

| Test file | What it protects | RED seen |
|---|---|---|
| `test/ci-workflow.test.ts` (C1 to C9) | the workflow exists; three systems and `npm test`; Node versions against `engines`; actions pinned by SHA with a tag comment; read-only token; no secrets; cancel-in-progress; standard runners only and a timeout; this spec cites the free-tier page | 9 of 9 failed before `ci.yml` and this spec existed |
| `test/context-budget.test.ts` (B1 to B8) | each ceiling; every tool, skill and rules file has a ceiling; margin stays small | failed to load: no `context-budget.json`; then a mutation (350 B appended to `rules/task.md`) failed B5 "is 1934 bytes, over its ceiling of 1650", and was reverted |
| `test/duplication-lint.test.ts` (D1 to D6) | the detector (same sentence, near-identical, 12-word run, no false positive) and the repository against its allow-list | D5 failed with the two real repeats of 2.4 before the descriptions were shortened |
| `test/context-meter.test.ts` (M1 to M9) | session and RPC readers give the same numbers; patches; missing system message or usage; forced prompt; parsers; no content in the report; `--static` and the command line | **not seen failing**: the meter was written while discovering Pi's transcript shape, and its tests came after. They were written against the real session shape, but a green first run is weaker than a RED one |
| `test/guards-foundation.test.ts`, `test/review-r4.test.ts`, `test/installer.test.ts` | made portable (section 4) | each failed under WSL before the fix |

Totals: 545 tests (513 before plus 32 new).

## 4. Portability fixes (found by running the suite under WSL Ubuntu)

First run, Node 24 on Linux: 4 failures; each was a Windows assumption inside the test, not in the product.

| Test | Cause | Fix |
|---|---|---|
| `guards-foundation` "12 ~ expands to home..." | an injected project root `D:/some/top` is a relative path on POSIX | the injected root is `/some/top` unless the platform is `win32` |
| `review-r4` R4-20b | a path with backslashes is a separator only on Windows; on POSIX it is a file name | that one assertion runs only on `win32` |
| `installer` T14 (two tests) | the fake `pi` shell shim called `dirname`, which is not on the stripped `PATH` | the shim uses `${0%/*}` |

Windows-only and POSIX-only tests already skipped correctly (`m9` POSIX-only; `S5` Windows-only; the symlink test accepts junctions).
After the fixes the suite passes on Linux with Node 22 and 24 (section 6).

## 5. Known limits

- **macOS is untested.** The first CI run is its first test. Likely trouble spots: temporary folder paths (`/var` is a link to
  `/private/var`) in tests that compare paths. Do not call CI green from this spec.
- Node 26 on Linux and macOS was not run here either (Windows ran 26.13.1; Linux ran 22.23.5 and 24.22.3).
- The Linux runs were in WSL on a copy of the tree in `/tmp` (tmpfs), with an empty `HOME`; the copy has no `.git` of its own, so a test
  that needs the repository's history would not show. None failed for that reason.
- Token numbers are estimates (bytes / 4) and undercount qbit-ai's text by about 1.5 times on the one model and run measured. One
  session, one model, one machine.
- The measured table comes from the Claude bridge, whose own agent layer adds about 3,500 tokens that are not qbit-ai's and not in the
  transcript (obtained by difference with a bare-Pi run).
- Parameters (schemas) of the tools are measured but not under a ceiling, and descriptions inside schemas are not linted (typebox is
  not available to the tests; D50.7).
- The core as injected is 184 bytes over the file on the measured machine (D50.6). The core names `{R}/report.md` for the report formats and
  there is no `rules/report.md` (a dangling pointer, not changed here).
- `rules/status.md` has a ceiling of 0 bytes; its mechanism goes in Phase 4.
- The two shortened tool descriptions changed prompt text with no behavior eval (D50.8).
- No tag, no commit, no release workflow, no scripted-provider piece yet (D50.9, D50.10).
- Actions pinned by SHA do not update by themselves (D50.3).

## 6. Local results

Final runs of 2026-11-28, `npm test` on the same tree.

| System | Node | Result |
|---|---|---|
| Windows 11, `npm test` from Git Bash | 26.13.1 | 545 tests, 544 pass, 0 fail, 1 skipped (the POSIX-only `m9`) |
| Windows 11, `npm test` from `cmd.exe` | 26.13.1 | 545 tests, 544 pass, 0 fail, 1 skipped |
| WSL Ubuntu | 24.22.3 | 545 tests, 543 pass, 0 fail, 2 skipped (`m9`, POSIX-only, runs; skipped are the Windows-only `S5` and the interface-design test that needs the reference skills installed) |
| WSL Ubuntu | 22.23.5 | 545 tests, 543 pass, 0 fail, 2 skipped |
