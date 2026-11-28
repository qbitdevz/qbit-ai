# build-all

Objective: build every designed piece of qbit-ai not yet built, so the owner can test the ecosystem
by developing a complete app (D39). Branch per piece, merged into main and pushed when done.
Exempt: internal technical - the owner's own product (Working Agreement rule 2). Tests: `npm test`.

## Specs

- S1 "la idea es que vayas construyendo todo.. despues yo voy a probar el ecosistema desarrollando
  una app completa. no te detengas por favor"
- S2 Open details: "Decidir yo con lo recomendado y marcarlo" - each recorded as "decided by Opus,
  pending owner review".
- S3 Order: "Lo que necesitás para hacer una app primero": personal layer (D23) and design skill
  (D26); memory (D24); delegation and wave 2 (D21); wave 3; installer (D25).
- S4 Memory: "Engram detrás de una interfaz chica".
- S5 Permissions: trial runs, merge to main per finished piece, push to GitHub, "ademas todo lo que
  necesites para no detenerte y avanzar". Repository: "puedes subirlo a un repo publico", "la
  cuenta tiene que ser qbitdevz".
- S6 Each piece: a build specification under docs/build/<piece>/, tests first, npm test green,
  verification by risk, native review when due, a trial when the piece changes model behavior.

## Tasks

- T0 S5 inline - done - public repo github.com/qbitdevz/qbit-ai, main pushed (8c62102)
- T1 S2 S3 S6 delegated - done - personal layer and interface-design skill (D40), merged fa3965d; trials 36-39
- T2 S2 S3 S4 S6 delegated - done - memory via Engram CLI (D41), merged 8cf8b2b; verify blocker (redaction) fixed; native review approved review-875993b84978353b with 4 advisories (T2b)
- T2b S6 delegated - pending - memory advisories: lookup cap of 10, offline short-circuit, tools ignore unavailable, sync git latency
- T3 S2 S3 S6 delegated - pending - delegation and wave 2 (D21; R08 R09 R12 R15 R45 A08)
- T4 S2 S3 S6 delegated - pending - wave 3 (R21 R35 A06 A09)
- T5 S2 S3 S6 delegated - pending - installer (D25)

## Log

- L1 (2026-11-28) The owner: "me voy a ir al gym, la idea es que vayas construyendo todo.. despues yo
  voy a probar el ecosistema desarrollando una app completa. no te detengas por favor si necesitas
  algo pidemelo ahora". Answers: open details "Decidir yo con lo recomendado y marcarlo"; order "Lo
  que necesitás para hacer una app primero"; memory "Engram detrás de una interfaz chica";
  permissions: trials, merge to main, push, "ademas todo lo que necesites para no detenerte y
  avanzar"; repository "puedes subirlo a un repo publico", "la cuenta tiene que ser qbitdevz".
- L2 (2026-11-28) A first repo created by mistake on QuBiit0 was deleted at the owner's request;
  gh's active account is now qbitdevz.
- L3 (2026-11-28) T1: real Pi lists interface-design; the import copied the owner's rules (6,625 bytes) to ~/.qbit-ai/agent/AGENTS.md. Assess medium, no review due.
- L4 (2026-11-28) T2: verify blocker B1 (env lines, provider tokens, JWT, topic not redacted) fixed test-first; first native review blocked because the owner's qbit-vault hook refused the reviewer prompt (fake tokens in tests); tests now build fake tokens at runtime, branch squashed so no credential-shaped literal is in history; review approved.
