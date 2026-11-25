# reference-v5

Objective: bring the reference documentation up to the version 5 releases of gentle-ai and
gentle-shell, with the emphasis on what is needed to assemble an ecosystem: harness, rules,
skills, hooks, and whether the methodologies work together without contradiction.
Research and documentation only: no design, no code.
Branch: none (folder is not a git repository). Exemption (Working Agreement rule 2): internal
technical work, no client requirement applies. Test runner: none (passive documentation;
structural readback and parent spot check against source).

## Specs

- S1 "necesito entender bien las bases, mas que nada sobre el harness, las reglas, skills, hooks y todo lo necesario para montar el ecosistema"
- S2 "las metodologias para asegurarnos que todas esten en armonias y funcionando en conjunto sin ruidos"
- S3 "Analiza los 3 repos actualizados (engram, gentle-ai y gentle-shell) para entender bien como funciona y lo que podemos sacar de aqui"
- S4 "hoy esta en la version 5 ya"

Assumptions (not requested by the user, recorded as assumptions):

- A1 The result is written to `docs/reference/`, as in the earlier research. The 4.x documents
  are kept unchanged under `docs/reference/v4/`.
- A2 Documents are in English, the existing convention of this folder.
- A3 Engram is still 3.7.2 (latest tag, same as studied before), so `engram.md` is re-checked
  against the tag and amended only where it is wrong or thin on the points in S1.

## Sources

Shallow clones at release tags, in the session scratch directory
`C:/Users/QuBit/AppData/Local/Temp/gpVrRN0e/qbitref.kEJSUQ`:

| Directory | Repository | Tag |
|---|---|---|
| `gentle-ai/` | Gentleman-Programming/gentle-ai | v5.0.0 |
| `gentle-shell/` | Gentleman-Programming/gentle-shell | v5.0.0 |
| `engram/` | Gentleman-Programming/engram | v3.7.2 |
| `gentle-ai-4.6.0/` | Gentleman-Programming/gentle-ai | v4.6.0 (for comparison) |
| `gentle-shell-4.9.0/` | Gentleman-Programming/gentle-shell | v4.9.0 (for comparison) |

Rules for every document: cite `repo/path:line` for each claim; separate verified from inferred;
estimate tokens as bytes divided by four and say so; include no credentials or private data; do
not reuse the reserved names for anything proposed. Each rewritten document opens with a
"Changes since the 4.x document" section and keeps the section structure of its 4.x version where
the subject still exists.

## Tasks

- T1 S1,S3,S4 delegated — gentle-ai 5.0.0 reference → docs/reference/gentle-ai.md — done (417 lines; no commit: not a git repository)
- T2 S1,S3,S4 delegated — gentle-shell / gentle-pi 5.0.0 reference → docs/reference/gentle-shell.md — done (487 lines; no commit)
- T3 S2,S4 delegated — methodologies as shipped in version 5 (ODD, RDD, test-first, verification), every rule located once, contradictions re-counted → docs/reference/methodologies.md — done (852 lines; no commit)
- T4 S1,S3 delegated — Engram 3.7.2 re-check, plus how Pi integrates it (gentle-engram) → docs/reference/engram.md — done (487 lines; no commit)
- T5 S1,S2,S3 inline — parent spot check of key claims; write docs/reference/assembly.md (the parts needed to assemble an ecosystem and what to take from each source); update docs/README.md — done (assembly.md 231 lines; README sections 1, 5 and 8; no commit)

Route evidence: T1–T4 are four independent units with disjoint edit surfaces (one file each),
each needing several minutes of source reading; launched together in one turn (Writer rule).

## Log

- L1 (2026-11-24) User: "necesito entender bien las bases, mas que nada sobre el harness, las reglas, skills, hooks y todo lo necesario para montar el ecosistema. las metodologias para asegurarnos que todas esten en armonias y funcionando en conjunto sin ruidos. Analiza los 3 repos actualizados (engram, gentle-ai y gentle-shell) para entender bien como funciona y lo que podemos sacar de aqui. hoy esta en la version 5 ya"
- L2 Local evidence on 2026-11-24: gentle-ai 5.0.0, engram 3.7.2, Pi 1.6.0, gentle-shell 5.0.0-1.6.0 installed. Latest tags: gentle-ai v5.0.0, gentle-shell v5.0.0, engram v3.7.2.
- L3 The 4.x documents were copied to `docs/reference/v4/` before any rewrite.
- L4 T1–T4 written by four parallel writers, one file each. Covered as reported by the writers:
  T1 S1,S3,S4; T2 S1,S3,S4; T3 S2,S4; T4 S1,S3. Contradictions: 36 in 4.x, 1 resolved, 7 changed,
  28 unchanged, 10 new; 46 tracked, 45 open.
- L5 Parent spot check of 13 claims against the clones: 12 confirmed, 1 differed in definition
  (embedded assets: 128 files counts all non-test files; 108 are Markdown). `gentle-ai.md` line 40
  corrected by the parent to state both. One citation is off by a few lines
  (`model-fallback-notice.ts:24-26`, text is at line 32). Results in docs/README.md section 5.
- L6 The T4 task text placed the Pi memory package in the gentle-shell repository; it is in the
  Engram repository (`plugin/pi`, 0.8.0). The writer corrected this in the document.
- L7 Not done: no session of Pi, gentle-shell or gentle-ai started; no test suite or review run;
  `sync` not run. Structural readback only; passive documentation. Risk: none.
- L8 Scratch clones left in place in the session temp directory for follow-up questions. The T3
  writer also left scratch copies in the same temp directory.
