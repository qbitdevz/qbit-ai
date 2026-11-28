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

## Owner decisions on the open points (D35, 2026-11-27)

All 15 open points of the re-check were decided by the owner with the recommended option, except
point 6, where the recommendation changed to logging accepted declarations. The documents carry
the decisions where each point was.

Still open, and not the owner's to decide: whether `tool_call` sees the bridge tool names and
whether `input` fires once per user prompt (build step 1, 00 section 5); the D32 review itself
(its own design pass).
