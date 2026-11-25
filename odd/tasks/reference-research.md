# reference-research

Objective: build the reference documentation needed to design qbit-ai, a single-package agent
ecosystem on top of Pi. Research and documentation only: no design, no code.
Branch: none (folder is not a git repository yet). Exemption: internal technical work, no client
requirement applies. Test runner: none (passive documentation; structural readback).

## Specs

- S1 "revisa los repositorios de Gentle-AI, Engram, Gentle-shell y pi"
- S2 "revisa las metodologias ODD,RDD, TDD y todo lo necesario para entender"
- S3 "genera si quieres dento de una carpeta docs toda la info necesaria para usar como referencia para construir"
- S4 "Antes de diseñar y tocar codigo" — nothing in this feature designs or implements qbit-ai.
- S5 "la shell que vamos a usar es pi ... o recomendas otra mejor?" — answer with evidence from the Pi research.
- S6 "podriamos agregar como claude.md o agents.md para que pueda isntalar en los demas agentes principales como para darle compatibilidad pero no mucho mas que eso" — record what compatibility that allows.

## Tasks

- T1 S1 delegated — gentle-ai reference → docs/reference/gentle-ai.md — written, parent spot check pending
- T2 S1 delegated — Engram reference → docs/reference/engram.md — written, parent spot check pending
- T3 S1 delegated — gentle-shell / gentle-pi reference → docs/reference/gentle-shell.md — written, parent spot check pending
- T4 S1,S5,S6 delegated — Pi reference → docs/reference/pi.md — written, parent spot check pending
- T5 S2 delegated — methodologies (ODD, RDD, TDD) reference → docs/reference/methodologies.md — pending
- T6 S3,S5,S6 inline — verify key findings, write docs/README.md index and synthesis — done (no commit: folder is not a git repository)

Route evidence: T1–T5 are five independent units with disjoint edit surfaces (one file each),
each needing several minutes of reading; launched together in one turn (Writer trigger, parallelism).

## Log

- L1 (2026-11-20) User: "D:\Proyectos\Propios\qbit-ai la shell que vamos a usar es pi, dentor de esta vamos a construir todo nuestro ecosistema (harness, skills, system prompt, mcp, plugins, etc.).. o recomendas otra mejor?  podriamos agregar como claude.md o agents.md para que pueda isntalar en los demas agentes principales como para darle compatibilidad pero no mucho mas que eso. Antes de diseñar y tocar codigo.. revisa los repositorios de Gentle-AI, Engram, Gentle-shell y pi. revisa las metodologias ODD,RDD, TDD y todo lo necesario para entender. genera si quieres dento de una carpeta docs toda la info necesaria para usar como referencia para construir"
- L2 Earlier in the same session the user decided: start from zero, in a new folder, as one packaged ecosystem using his own tools.
- L3 Local evidence: gentle-ai 4.6.0 (Go binary), engram 3.7.2, gentle-pi 4.9.0 (repo Gentleman-Programming/gentle-shell), @earendil-works/pi-coding-agent 1.6.0 (repo earendil-works/pi).
- L4 Engram mirror pending: the session is registered under another project and rejects writes to this one.
- L5 T1–T5 written by five parallel writers, one file each. Parent spot check of 11 claims against
  sources: 10 confirmed, 1 partly (Pi git-update reset/clean found in package-manager.ts, exact
  conditions not traced). Results recorded in docs/README.md section 5. Structural readback only;
  passive documentation, no test runner applies. Risk: none.
- L6 Covered: S1 (four repositories), S2 (methodologies), S3 (docs/), S4 (no design or code
  written), S5 and S6 (answered in docs/README.md section 3). Limits: token counts estimated; source
  read from main branches, not installed tags; no Pi/gentle-shell session started; OpenCode
  comparison shallow.
- L7 Scratch clones under the session scratchpad removed by the parent after verification.
- L8 Next step: the owner decides the seven open points in docs/README.md section 6; design starts after.
