# wave1-build

Objective: build wave 1 of D19 from docs/build/wave1/ (pieces 0 to 5), porting gentle-shell's
tested code where it exists (D36).
Branch: feat/core-package. Exempt: internal technical - the owner's own product (Working Agreement
rule 2). Test runner: `npm test` (node --test).

## Specs

- S1 Each piece is built as its document in docs/build/wave1/ states; that document is the
  specification and is read whole before work.
- S2 Tests first: the document's test list is written and seen failing before the code.
- S3 Credential and shell guards port gentle-pi 5.0.0 code and tests with the MIT notice (D36).
- S4 Only documented Pi APIs; qbit-ai does not need gentle-pi installed (D3, D4, D36).
- S5 `npm test` passes after each piece except the two failures listed in L2 until T0 fixes them.

## Tasks

- T0 S5 inline — done — rules/task.md synced; A10 language sentence restored in the design core (5,965 bytes); npm test 67/67
- T1 S1-S5 delegated — done — piece 0 foundation: 14 tests, npm test 81/81; choices: GuardNotice result kind, F0 switchable in home file, runner exempts A14/A04 for children
- T2 S1-S5 delegated — done — piece 3 credential guard, ported from gentle-pi 5.0.0 (45 tests; source tests ported, inverted or dropped as listed in a12.ts)
- T3 S1-S5 delegated — done — piece 4 interface guard (9 tests); both wired in registry.ts by the parent; npm test 136/136
- T4 S1-S5 delegated — built — piece 1 declaration guard and A03 (14 tests; 137/137 without the r44 files); task.md status words and design block updated (D35); qbit_declare registration not yet run in real Pi; Haiku 5.5 trial pending
- T5 S1-S5 delegated — done — piece 2 shell guard ported from gentle-pi 5.0.0 (95 tests); R44-hard always on, wired by the parent; first-command state not persisted across resume (known gap)
- T6 S1-S5 delegated — done — piece 5 contract guard (11 tests); parent added notice outcome "error" for an unreadable contract (RED seen, then GREEN) and wired A04 last; npm test 256/256. Index-contract detection by frontmatter key is the worker's guess, to confirm

## Log

- L1 (2026-11-27) The owner said "si" to starting construction after build step 1, then asked
  verbatim: "que tal esta esto con respecto a gentle-ai y gentle-shell? necesito que nos
  apalanquemos y aprovechemos todo su madurez para tratar de sacar un ecosistema mejorado", and
  chose "Portar su código, prompt propio (recomendado)" (D36).
- L2 rules/core.md synced with revision 4 (commit 007227e). Two probe tests fail: rules/task.md
  lacks the revision 4 task format; the sentence "The names of the blocks are written in the
  language I write in." (a trial fix, commit 404c0a6) was dropped from the design core in 6790bd8.
- L3 (2026-11-27) Real Pi smoke run (Haiku 5.5, print mode, bridge): the model called qbit_declare before its first write, the write succeeded, `cat .env` was denied by A12 with the qbit-vault text; events declared and denied written to ~/.qbit-ai/agent/events/2026-11.jsonl.
- L4 (2026-11-27) Haiku 5.5 trial task d, 2 runs (trials/results.md runs 27-28): declared before writing 2/2; asked 0/2; both built on a stated assumption. Owner decision needed on whether a declaration with assumptions waits for the user.
- L5 (2026-11-27) The owner chose "Sí, confirmar si hay suposiciones (recomendado)" (D37). Built inline test-first: tests 15-19 added, RED 3 failing, GREEN; npm test 261/261. Tool description tells the model a stated assumption is confirmed by the user.
- L6 (2026-11-27) Haiku 5.5 task d with D37 (runs 29-30): asked 2/2, wrote 0/2; both declared their assumption and were stopped by blocked-no-ui. Interactive confirm and d+ not tested.
- L7 (2026-11-27) Independent code review (gentle-ai-verify): S1 S3 S4 S5 pass, S2 unverified; 0 blockers; 3 majors fixed by a worker test-first (A12 words split on = : @; R44 glued -c/-e SQL; Data change first ask marked only on a confirmed yes and persisted via appendEntry) plus chmod 0777/a+rwx hard denies; specs 02 and 03 updated; npm test 293/293. Minors left as known limits (nice/busybox wrappers, rm -rf /./, globs like .e*, shell writes to settings).
- L8 (2026-11-27) Index-contract detection replaced the worker guess with the bcdd skill format (module table, no section 4), test-first (RED 1, GREEN), npm test 294/294. frontend-design licence read: Apache-2.0 (D31 updated).
- L9 (2026-11-27) Interactive run by the owner (trials/results.md run 31): the agent asked first, wrote nothing, never declared; the D37 dialog was not exercised.
- L10 (2026-11-27) d+ by the owner: declared with assumed "nothing" (no D37 dialog), two own choices recorded under Assumptions; CLI output declared as existing screen. Recorded in trials/results.md run 31.
