# core-package

Objective: the smallest qbit-ai that can be tried in a real Pi session: a Pi package that injects
the always-loaded core designed in `docs/design/rules-design.md`, with the on-demand rule files it
points to, and a launcher that starts Pi in qbit-ai's own home.
Branch: `feat/core-package` (from `main` at 844d193). Requirement base (D17): the decisions cited
per spec. Test runner: `node --test` (Node 26 runs TypeScript directly; no dependency added).

## Specs

- S1 "vamos con lo siguiente" — the next step stated by the assistant and accepted: "construir lo mínimo para probarlo en una sesión real: la extensión de Pi que inyecta el núcleo, y correr las ocho tareas de prueba contra tu setup actual."
- S2 (D8) The portable layer is plain Markdown from one source; the enforcement layer is one Pi package.
- S3 (D6, D12 answer 7) A small core is always loaded and contains test-first; everything else loads on demand.
- S4 (D9) Both working modes exist: organic and full delegation.
- S5 (D3, D4) qbit-ai starts with its own launcher in its own Pi home, on the globally installed Pi.
- S6 (D5, D15) The personal layer is the user's own file and is never touched by an update; a protection is switched off only by an explicit named setting.
- S7 (D7) No Claude subscription bridge is shipped, installed or configured.

Assumptions (not requested by the user):

- A1 This unit contains no tool-call guard, no subagent runner and no contract reader. They are
  later units. The core text may name tools that do not exist yet; the package says so in its
  README.
- A2 The core text is taken from `docs/design/rules-design.md` section 7 (revision 3) without
  rewording. The design's byte budget of 6,000 for the core becomes a test.
- A3 The eight trial tasks of S1 are a later task (T3): they need a real session, a signed-in
  provider and the owner present.

## Tasks

- T1 S2,S3,S4,S6 delegated — rule files, the Pi package manifest, the extension that injects the core and one mode paragraph, tests — pending
- T2 S5,S7 delegated — launcher for qbit-ai's own Pi home, README with how to try it — pending
- T3 S1 — the eight trial tasks in a real session, against bare Pi and the current setup — pending (needs the owner)

## Log

- L1 (2026-11-25) User: "vamos con lo siguiente pero antes quiero aclarar sobre el tema del diseño ux/ui. [...]" The UX/UI part is recorded in docs/design/pending.md (P1) and is not part of this feature.
- L2 (2026-11-25) The owner decided D17: local git repository with the documentation as first commit (844d193) and construction on a branch; decisions D1 to D17 are the requirement base; a changed specification is superseded, not edited.
