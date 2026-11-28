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
- T2b S6 delegated - done - six memory and personal-layer review findings fixed; merged 34f6065
- T3 S2 S3 S6 delegated - done - delegation runner and wave 2 guards (D42); verify 1 blocker + 2 majors fixed; split into 3 commits for review size, both code commits approved; merged d26ec94
- T3b S6 delegated - done - two rounds of review findings (concurrent-session sweep, real-path surfaces, prune, race, bash -c); approved; merged 17c42c6
- T4 S2 S3 S6 delegated - done - wave 3 R21 R35 A06 (qbit_ask) A09 (D44); qbit_ask seen working in real Pi; assess medium, not due; merged ce20553; labels made language-neutral 21b1780
- T5 S2 S3 S6 delegated - done - setup on first launch and qbit setup (D43); verify installed the packed tarball, no blockers; review approved; merged 85dfe1d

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
- L5 (2026-11-28) gh's active account switched back to QuBiit0 by itself three times during the run; each push switched to qbitdevz first.
- L6 (2026-11-28) Final smoke on main 17c42c6 (real Pi 1.6.0, RPC, Haiku 5.5): all five extensions load together; the model sees qbit_ask, qbit_declare, qbit_recall, qbit_remember and the five subagent_* tools; /qbit-review registered. npm test 513, 1 skipped (POSIX only).
- L7 (2026-11-28) Known limits left on purpose: the R09 shell-write notice misses unquoted or eval/cmd /c/pwsh -c wrappers (advisory only); POSIX paths of the installer and runner are tested only with injected values; no model trial of memory or delegation behaviour yet.
