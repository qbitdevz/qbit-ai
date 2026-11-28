# Methodologies: gentle-ai 5.1.0 against qbit-ai

Inventory made on 2026-11-28 for D49 point 4 ("incluir las metodologias que hoy tiene gentle-ai,
mejorarlas y optimizarlas"). Sources: gentle-ai v5.1.0 (`internal/assets/`, `docs/`, skills) and
gentle-shell v5.1.0 (`assets/orchestrator.md`), MIT. Legend: code = enforced by the harness; text =
prompt only.

| # | Practice | gentle-ai | qbit-ai today | Target in qbit-ai |
|---|---|---|---|---|
| 1 | Task size (small / large; resume test) | text | partial (levels Routine/Tracked/Sensitive) | one sizing rule, declared through `qbit_declare` (code) |
| 2 | High-risk list (6 items) | text | partial (Sensitive list) | one list, shared by sizing, verify and review |
| 3 | Risk line on every code change | text | missing | required in the close declaration (code) |
| 4 | ODD task document | text | code + text (A14, A03, A04) | keep; mandatory (D49) |
| 5 | Task document mirrored in memory, resume reconciliation | text | partial | add through the memory interface |
| 6 | Test-first (RED, GREEN, one test per rule, one per touched command) | text | text | mandatory (D49); RED evidence recorded in the task file and checked at close (code) |
| 7 | Independent verifier per spec item | text | missing as code | mandatory by risk (D49); a `verify` worker with its own model |
| 8 | Verification tiers and correction bounds | text | missing | one bounded correction round, then block |
| 9 | Native code review (four lenses, tiers, consent, one correction) | code (Go binary) | missing (`/qbit-review` reviews rules, not code) | own code review, mandatory (RDD, D49) |
| 10 | Delegation triggers (evidence budget, writer rule, context backstop) | text | partial (runner, R08 notice) | keep code; one text paragraph |
| 11 | Writer rule (parallel units of real size only) | text | partial (R09) | keep |
| 12 | Allowed edit surfaces | text + code | code (R09) | keep |
| 13 | Half-written file check after a cut-off | text | missing | add to the runner |
| 14 | Work-unit commits (~400 lines, tests with code) | text (skill) | partial | mandatory (D49); size notice already in R44 |
| 15 | Memory protocol (when to save and search, topic keys, upsert) | text | code (A07, interface) | keep; add topic upsert rules |
| 16 | Skill registry and resolver | text | missing | add, generated, no per-session copy |
| 17 | Intent-driven skill discovery | text | missing | add, short |
| 18 | Deterministic next step and closing report limits | text | text (A10) | keep |
| 19 | Lossless blocking questions | text | code (`qbit_ask`) | keep |
| 20 | Language boundary (artifacts English, chat in the user's language) | text | missing | add, one line |
| 21 | Persona | text | missing | optional persona, off by default |
| 22 | Remote operation authorization | text | partial (A12 paths only) | add destination/operation checks |
| 23 | Authorized work continuity | text | partial (R26) | keep, one paragraph |
| 24 | Safety: no commit unless asked, destructive git asks | text | code + text (R44, F0) | keep |
| 25 | Path boundary (project root, temp exemptions) | text | partial | keep |
| 26 | Compaction recovery | text | partial | task file + memory recall |
| 27 | Prompt byte budget | — | code (6,000-byte core) | per-layer budgets as tests (product.md section 4) |
| 28 | Unforgeable harness notice prefix | — | code (A09) | keep |
| 29 | Self-improvement review of guard events | — | code (`/qbit-review`) | keep |

## What gentle-ai itself shows as weak (a better version fixes these)

1. Prompt size: the gentle-shell orchestrator measured 22,210 to 24,503 bytes; Gentle AI caps itself
   at 54,000 bytes and splits sections to fit.
2. Duplication: its own audit (`docs/audits/2026-07-21-rdd-system-audit.md`) marks duplicated
   planners, validation and per-agent copies of the orchestrator.
3. Delegation cost: full delegation measured at 3.4 to 3.9 times bare-Pi wall time on one fixture.
4. Tests check prompt bytes, not model behavior (`docs/odd-preparation-continuity.md:24`).
5. Rule conflicts logged as friction (small work refusing a requested task list).
6. Skill cache loss detected only after the fact.

## How qbit-ai improves on them

- Each rule lives in one record; the always-loaded core, the skill texts and the tool descriptions
  are generated from it, so nothing is written twice (product.md 4.4).
- Rules that can be checked with data are code; text keeps only judgment (product.md 4.5).
- Behavior is measured with real-model evals before each release, not only byte counts (D49 point 9).
- One generated core per agent, from the same records, instead of hand-kept copies per agent.
