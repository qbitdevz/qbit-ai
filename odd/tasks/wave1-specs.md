# wave1-specs

Objective: stand-alone build specifications for wave 1 of D19, so a builder (Opus or Sonnet) can
implement each guard from its document alone. Documents only: no code.
Branch: feat/core-package. Exemption (Working Agreement rule 2): internal technical work on the
owner's own product. Writer: Opus in this session, exception to D18 (D33).

## Specs

- S1 One stand-alone specification per wave 1 piece under `docs/build/wave1/`: the shared guard
  foundation, the declaration and task-file guard (A14, A03, A04), the shell confirmations (R44),
  the credential guard (A12), the interface guard (A15).
- S2 Each specification states trigger, condition, effect, exact message texts, settings,
  exemptions, known limits, the event it writes (D32), and the tests that prove it (RED cases),
  with the source decision or rule ID for every requirement.
- S3 Decisions applied: D15, D19, D20, D26, D27, D28, D30, D31, D32, D33, D34.
- S4 Every guard writes an event from the first version (D32: "Built from wave 1: every guard
  writes its event from the first version").
- S5 Points the design leaves open are named as open, never invented as decided.

## Tasks

- T1 S1-S5 inline — done — shared foundation: guard settings, event log, no-UI rule, tool-name matching,
  fail-closed → docs/build/wave1/00-foundation.md
- T2 S1-S5 inline — done — declaration and task-file guard → docs/build/wave1/01-declaration-guard.md
- T3 S1-S5 inline — done — shell confirmations and hard denies → docs/build/wave1/02-shell-guard.md
- T4 S1-S5 inline — done — credential guard → docs/build/wave1/03-credential-guard.md
- T5 S1-S5 inline — done — interface guard → docs/build/wave1/04-interface-guard.md
- T6 S1-S5 delegated — done — independent paper check: 2 blockers (A04 left out against D19; D20 Haiku trial missing), 7 majors, minors
- T7 S1-S5 inline — done — corrections: piece 05-contract-guard.md added; proposed and Open marked; never-lower; input event; trial step; tests added
- T8 S1-S5 delegated — done — re-check: all earlier blockers and majors fixed; two new majors (writerAgents named two ways; Spanish-only state words) and the minors fixed inline after it

## Log

- L1 (2026-11-27) The owner chose "Specs de la ola 1 (recomendado)" after D31, then "Las escribe
  Opus ahora" (D33), and settled four points (D34): declaration per message unless a task is
  open; gentle-shell destructive list copied; credential files blocked with a pointer to
  qbit-vault; no interface means block and log.
- L2 Map of wave 1 from the explorer (2026-11-27): no guard exists in code; the probe registers
  only `before_agent_start`; `rules/core.md` still carries revision 3 and `test/core.test.ts`
  compares it with the design byte for byte; STATE says 67 tests, a grep finds 54 top-level.
- L3 (2026-11-27) T1-T5 written inline by Opus (D33) under docs/build/wave1/ with a README; the Data change format taken from rules/task.md. Open points left named in each document.
- L4 (2026-11-27) T6 verdict: S1 partial, S2 partial, S3 partial, S4 met, S5 partial. T7 fixed all blockers and majors and the minors; D34 mention of RPC read as no-UI only when hasUI is false (RPC forwards dialogs).
- L5 (2026-11-27) T8 re-check done; its two new majors and the minors fixed inline (state words in both languages from bcdd lint.mjs; one writerAgents key; input event; notice channel; reopen via edit; exemption lines). Open points remain for the owner.
- L6 (2026-11-27) The owner answered "ok" to deciding the open points in batches; all 15 decided with the recommended option (D35); documents updated in place.
- L7 (2026-11-27) The owner said "si" to build step 1. Probe trials/probe/event-log.ts, one print-mode run on Haiku 5.5 through the bridge: tool_call sees plain names read and bash; input fires once per prompt (source interactive), sendUserMessage arrives as source extension, settle continuations skip input (docs). Recorded in 00-foundation section 5 and 01 section 5.
