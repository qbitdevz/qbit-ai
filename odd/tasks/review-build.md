# review-build

Objective: build the D32 review from docs/build/review/01-review.md (pieces R1 to R4) and run its
trial. Branch: feat/core-package. Exempt: internal technical - the owner's own product (Working
Agreement rule 2). Test runner: `npm test` (node --test).

## Specs

- S1 Each piece is built as docs/build/review/01-review.md states; that document is the
  specification and is read whole before work.
- S2 Tests first: the document's test list (section 8) is written and seen failing before the code.
- S3 Only documented Pi APIs (D4); build step 0 result is written at the top of the specification.
- S4 `npm test` passes after each piece.
- S5 The trial of section 8 runs after the build: Haiku 5.5 and Opus 5.5 (in place of Fable 5.2,
  L5), two runs each, recorded in trials/results.md.

## Tasks

- T0 S3 inline - done - step 0: Pi 1.6.0 has registerCommand and sendUserMessage; A14 fires on any path, A03 only under odd/tasks
- T1 S1 S2 S4 inline - done - R1 trial tag (3 tests, RED then GREEN)
- T2 S1 S2 S4 inline - done - R2 reader and patterns (9 tests, RED then GREEN)
- T3 S1 S2 S4 inline - done - R3 due notice (5 tests, RED then GREEN), wired with R4
- T4 S1 S2 S4 inline - done - R4 command, proposal file, A14 exemption, rules/review.md (9 tests, RED then GREEN); npm test 320/320
- T5 S5 inline - done - trial runs 32-35 (Haiku 5.5 2/2, Opus 5.5 2/2 pass), trials/results.md

## Log

- L1 (2026-11-27) The owner, asked whether the specification with its "(proposed)" points is
  approved, chose verbatim: "Aprobada, construí y corré la prueba".
- L2 (2026-11-27) Real Pi 1.6.0 check over RPC: `/qbit-review` handled by the extension, wrote
  a proposal file with "No proposals." and 11 legacy trial records skipped; the file was removed
  afterwards. In print mode the text goes to the model instead. Fable 5.2 quota exhausted until
  5:00; the trial isolates the review with QBIT_HOME on a temp folder while Pi keeps its own home
  (auth.json is never read or copied).
- L3 (2026-11-27) Risk: item 2 (A14 exemption). Independent verify: S3 S4 pass; S1 fail on one
  major (a subagent_run writer carrying a proposal `path` skipped A14), S2 partial (test 13 did not
  match the spec). Fixed test-first: exemption limited to write/edit, plain .md names only (NTFS
  stream minor), unreadable events folder prints nothing, no-pattern command sends nothing; RED seen,
  npm test 322/322.
- L4 (2026-11-27) Haiku 5.5 trial, 2 runs over RPC (isolated QBIT_HOME, 7 seeded events, 2
  patterns): 2/2 replaced every TO WRITE, 0 Status changed, no other file edited, repo unchanged;
  `.atl/` in the run folder comes from the Claude Code user hook (STATE item 7). Both wrote
  P1 "Change: none" with a reason and P2 a one-sentence rule change with a named trial.
- L5 (2026-11-28) Fable 5.2 runs stopped by its quota (resets 5:00), not counted. The owner said
  verbatim: "segui con opus nomas".
- L6 (2026-11-28) Native review closed approved (lineage review-f41df8ae08d3b804); its advisory R3-001
  (capped month before since reported again) fixed test-first in 9a11e12. Opus 5.5 runs 34-35 pass.
