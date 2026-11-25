# rules-design

Objective: design, on paper and complete, the rules and methodologies of qbit-ai as one system,
and check the design before anything is built. Documents only: no code.
Branch: none (folder is not a git repository). Exemption (Working Agreement rule 2): internal
technical work on the owner's own product, no client requirement applies. Test runner: none
(design documents; structural readback and the paper checks of T3).

## Specs

- S1 "necesito diseñarlo de entrada completo para saber si realmente va a funcionar bien"
- S2 "ODD, RDD, TDD, BCDD y todas las demas entran entonces?" — answered yes by the assistant and accepted: "esta perfecto. continuemos"
- S3 "lo que no se necesita y se repite quitarlo, lo que falta agregarlo, lo que esta optimizarlo y mejorarlo"
- S4 "que el agente sepa en todo momento que hacer, como hacerlo y cuando hacerlo. que herramientas mas optimas tiene que usar para cada situacion. ir aprendiendo en base a los errores y decisiones tomadas. poder sugerir o preguntar cuando algo sea ambiguo, se contradiga o no este del todo claro"
- S5 "no debe perder la simpleza, piensa que hoy una persona tiene muchas cosas que revisar y somos el cuello de botella mas grande (ESTO ES SUPER IMPORTANTE)"
- S6 "quiero optimizar y mejorar las reglas pero tampoco sacar cosas que son importantes en el harness"
- S7 "que la burocracia valga o se la use donde se necesite"

Decisions that bind this design: `docs/design/decisions.md` D1 to D16. In particular D5 and D6
(two layers of rules, personal layer wins, small core always loaded), D8 (three layers: portable
rules, enforcement in Pi, memory apart), D9 (both modes, organic and full delegation, in the
first version), D10 (one independent reviewer for sensitive work, no transaction lifecycle),
D11 (complete design first; every methodology in the first stage in a light form).

The assistant's proposal, not decided, to be used as the working hypothesis:
`docs/design/proposal-rules-and-harness.md` (one risk level with three values; each rule once
with a kind: code, core text, on-demand text; fixed output shapes and an attention budget; a
situation-action-tool table; a learning loop).

Evidence: `docs/reference/methodologies.md` (section 10.1 is the inventory of the 50 existing
rules R01 to R50; sections 10.2 to 10.5 are the contradictions, double claims and gaps; section 11
is the essential versus accidental assessment), `docs/reference/claude-bridge.md` section 9 (the
host agent's own prompt, item by item), `docs/reference/assembly.md`,
`docs/reference/gentle-shell.md`, `docs/reference/codex.md`, `docs/reference/opencode.md`.

## Tasks

- T1 S3,S6,S7 delegated — classify the 50 existing rules → docs/design/rules-classification.md — done (143 lines; approved by the owner, D12; no commit: not a git repository)
- T2 S1,S2,S4,S5 — the complete design of all methodologies as one system → docs/design/rules-design.md — written (445 lines), revision pending after T3 (no commit: not a git repository)
- T3 S1,S5 — paper checks of T2: task walk-through, contradiction check, reading count → docs/design/rules-design-checks.md — done (231 lines; no commit)
- T4 S1,S5 — revise the design against the T3 findings, then re-check the changed parts → docs/design/rules-design.md (revision 3, 567 lines), docs/design/rules-design-checks.md (section 8) — done; revision 3 was not re-checked by an independent reader (no commit: not a git repository)

## Log

- L1 (2026-11-25) User: "en la primera etapa ya incluimos todas las metodolgias? necesito diseñarlo de entrada completo para saber si realmente va a funcionar bien"
- L2 (2026-11-25) User: "ODD, RDD, TDD, BCDD y todas las demas entran entonces?" then "esta perfecto. continuemos"
- L3 (2026-11-25) The owner answered three questions: packaging "Tres capas"; working mode "Organic y full delegation"; review "Revisor liviano". Recorded as D8, D9, D10. The assistant had recommended organic only; the owner chose both modes.
- L4 T1 written by one writer. The parent read the whole document. The owner approved it as the base for the design and answered seven questions (D12); test-first moved from on-demand to core at the owner's choice.
- L5 T2 written by one writer: 445 lines; core draft measured at 4,075 bytes (gentle-pi core: 9,159). The parent read the core draft (section 7).
- L6 T3 written by a second, independent writer. Walk-through of 8 tasks, 80 steps: organic 51 OK, 18 GAP, 11 OVERLAP; full delegation 46 OK, 22 GAP, 12 OVERLAP. Core draft: 26 pairs (5 conflicts, 11 tensions, 10 duplicates). D9 violated (in full delegation the main agent cannot create the task file, log or contract). Two findings block construction; 17 findings in total. The design does not yet hold on paper.
- L7 Parent finding, added to T4: the opening line of the core draft ("If a built-in instruction differs, this is my explicit request") claims to override the host prompt in general; the agreed approach is rules that fit inside the host prompt, not a blanket override.
- L8 (2026-11-25) The owner decided D13 (a business rule at stake triggers a verdict per rule, not a code review) and authorized read-only access to the BCDD skill at D:/Proyectos/Propios/BCDD and C:/Users/QuBit/.agents/skills/bcdd.
- L9 T4 revision 2 written by a third writer: 560 lines, core draft 5,033 bytes. BCDD read; three changes the skill would need are listed in the design, none made.
- L10 T4 re-check by a fourth, independent writer (checks section 8). Walk-through: organic 63 OK, 11 GAP, 6 OVERLAP (was 51/18/11); full delegation 63/12/5 (was 46/22/12). Core pairs: 0 conflicts, 18 tensions, 5 duplicates (was 5/11/10). Findings: 7 resolved, 10 partly, 1 open. Both blockers gone. Six steps got worse in revision 2. D6 is narrowed by the design without the owner's approval. The design still does not fully hold; what remains is owner decisions and tests that need a real session.
- L11 (2026-11-25) The owner answered four questions, recorded as D14 (three BCDD skill changes approved for later), D15 (personal rules win over text, not over protections; R01 and R42 protected) and D16 (work touching a business rule is at least Tracked).
- L12 T4 revision 3 written by a fifth writer: 567 lines; core draft 5,814 bytes by the writer's measurement, re-measured by the parent (see L13). It applies D14 to D16, the eight corrections of checks 8.7 item 5, and the steps listed in checks 8.2. Not done: no independent re-check of revision 3; the remaining tensions with the host prompt need a real session.
- L13 One confirmation left for the owner: the `[superseded by S<n>]` marker for a spec changed by the client (D12 answer 4 fixes only the order).
- L14 (2026-11-25) The owner asked to note UX/UI design guidance for later; recorded in docs/design/pending.md as P1. Not part of this feature.
