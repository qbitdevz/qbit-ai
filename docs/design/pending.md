# Topics noted for later

Things the owner raised that are not designed yet. Each entry is a note, not a decision and not a
plan. An entry leaves this file when it becomes a decision in [decisions.md](decisions.md) or is
dropped by the owner.

## P1. How qbit-ai guides UX and UI design

Noted on 2026-11-25. The owner's words: "de que manera va a guiar el diseño UX/UI esto es
importante tambien ya que hoy las apps que construyo son casi todas genericas y con los mismos
componentes. estuve viendo que hay varias skills o herramientas como
https://github.com/egdev6/egdev-design-system/ por ejemplo."

Clarified by the owner on 2026-11-25: "debe ser una skill o metodologia lo que tu consideres
necesario para incluir en el flujo a la hora de diseñar las apps ya que hoy no existe nada como
claude design que permita prototipar o diseñar de manera organica y natural y dinamica. todos
los diseños son iguales, aburridos y con componentes viejos sin utilizar elementos nuevos,
librerias modernas y actualizadas. aca despues vamos a detenernos bien como lo diseñamos. creo
que gentle-ai tiene gentle design tambien"

What the clarification fixes:

- It must be **part of the flow** when an application is designed, as a skill or a methodology;
  which of the two is left to the assistant to propose.
- The goal is to prototype and design in an organic, natural and dynamic way; the owner names
  Claude's design tool as the reference for that experience.
- The failure to cure: designs that all look alike, with old components, without new elements or
  modern, current libraries.
- The owner wants a dedicated session to design this. It is not to be designed in passing.
- To study then: `gentle-design`, which the owner believes gentle-ai has. It does exist in the
  gentle-pi package studied here (a design skill with HTML artboards under `design/<slug>/` and a
  canvas tool); it was not analysed in the reference documents.

- **The problem stated:** the applications built today come out generic, with the same components.
- **A reference the owner named:** `https://github.com/egdev6/egdev-design-system/`. Not read yet.
- **Where it stands in the current design:** not covered. `rules-design.md` designs the workflow,
  tests, verification, review, the business layer, delegation and learning. It has no stage or
  rule for visual or interaction design. The nine parts of D2 have no design part; design
  guidance would live in the skills of the portable layer (D8).
- **What exists on this machine today, outside qbit-ai:** the owner's personal instructions give
  a priority order of design skills (`gentle-design` first, then `frontend-design`, `ux-quality`,
  `accessibility`). Whether that set is the cause of the generic results has not been examined.
- **To look at when this is taken up:** the named repository and similar tools; why current
  output is generic (the skills, the lack of a per-project design system, or the model's
  defaults); whether a per-project design system file should be an artifact of the flow; where a
  design step would sit among the stages of `rules-design.md`.
