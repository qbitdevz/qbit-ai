# Wave 1 build specifications

Wave 1 of D19: the guards built in code first. Each document is stand-alone for its builder.
Build in this order; every piece depends on piece 0.

| # | Piece | Rules | Document |
|---|---|---|---|
| 0 | Shared foundation: settings, event log, no-UI rule, tool names, failure | D15, D32, D34 | [00-foundation.md](00-foundation.md) |
| 1 | Declaration and task-file guard, A03 notice, Haiku 5.5 trial | A14, A03, D20, D34 | [01-declaration-guard.md](01-declaration-guard.md) |
| 2 | Shell guard: hard denies, confirmations, data rewrites, commits | R44, D34 | [02-shell-guard.md](02-shell-guard.md) |
| 3 | Credential guard | A12, D33, D34 | [03-credential-guard.md](03-credential-guard.md) |
| 4 | Interface guard | A15, D26, D27, D31 | [04-interface-guard.md](04-interface-guard.md) |
| 5 | Contract guard: cited REQ and RN, client changes | A04, D12.4, D19 | [05-contract-guard.md](05-contract-guard.md) |

Build step 1, before any guard: the session check of foundation section 5 (which tool name
`tool_call` receives through the Claude bridge).

Every point marked **Open** in these documents waits for the owner; a builder does not decide it.
Points marked **proposed** are the documents' own detail; a builder follows them unless the owner
changes them.

## Open points for the owner (after the re-check of 2026-11-27)

Checked in build step 1, no decision needed: whether `tool_call` sees the bridge tool names, and
whether `input` fires once per user prompt (00 section 5).

| # | Point | Proposed | Where |
|---|---|---|---|
| 1 | Event log format, place, 5 MB cap; retention and the D32 review | as written, until the D32 pass | 00 §4 |
| 2 | A gentle-pi worker (`GENTLE_PI_AGENTS_CHILD`) counts as a child | no, only `QBIT_AI_CHILD` | 00 §6 |
| 3 | A guard that fails: block the call, or switch the guard off | block (fail closed) | 00 §7 |
| 4 | F0: the agent cannot write the settings files | yes | 00 §3 |
| 5 | Closed task marker and a fixed status word list in `rules/task.md` | every T line `done` or `dropped` | 01 §5 |
| 6 | Log accepted declarations too | no | 01 §8 |
| 7 | Hard denies stay on with `guards.R44: off` | yes | 02 §1 |
| 8 | Line count notice after a commit, threshold 400 | yes | 02 §8 |
| 9 | Same shell guard on `bash_background` and `monitor` from other packages | yes | 02 §8 |
| 10 | Exempt `.env.example`, `.env.sample`, `.env.template` | yes | 03 §2 |
| 11 | Block a project-wide grep that would read `.env` files | no | 03 §3 |
| 12 | How qbit-vault is detected | `qbit-vault` on PATH or a setting | 03 §4 |
| 13 | A delivered (Entregado) requirement passes A04 | yes | 05 §3 |
| 14 | A04 follows an index contract into module files | not in wave 1 | 05 §2 |
| 15 | A04 checks the cited REQ's `Reglas` against `Rules at stake:` | no | 05 §4 |

