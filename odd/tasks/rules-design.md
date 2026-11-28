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
- S8 (2026-11-26, D28) "la idea es armar las reglas mas optimas y eficiente para el desarrollo, buenas practicas, seguridad, etc. y tambien poder usar mis reglas siempre que no se contradigan" and "se supone que la regla del nucleo es optima y es mejor asi que debe avisarme y yo hacer caso y acostumbrarme a trabajar de esta manera"
- S9 (2026-11-26, D24) "deberia ser automatico, el agente debe saber cuando guardar y cuando leer" and "tampoco quiero que meta ruido"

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

### Revision 4 (T5): what changes, decided by the parent as design proposals unless a D# is named

Binding decisions now run D1 to D28 (read D19 to D28 in full in `docs/design/decisions.md`) plus
`docs/design/design-step.md` (its section 11 lists what the rules design takes). Revision 4 edits
revision 3 in place; it is not a rewrite. Sections, numbering, tags and tone stay. Every choice
below that names no D# is tagged `proposed` in the document.

1. **Header and section 1.** "Revision 4" with one line per decision applied; built on D1-D28;
   the Decided paragraph gains D19-D28; D6's precedence and D15's first point are replaced by D28.
2. **D28, everywhere the personal layer wins** (sections 1, 6 Personal, 7 A13, 9 row h, 10, 11.1
   item 11, 12). A personal rule that contradicts a qbit-ai rule does not apply; the qbit-ai rule
   applies and the user is told which P# was set aside and which rule it met; no setting lifts a
   text rule. `guards.<ID>` settings for code guards stay (D15). `protect.R01` and `protect.R42`
   are removed as a consequence, marked proposed and listed under "For the owner" in section 13,
   because D15's third point named them. A personal rule against a host built-in instruction
   still wins (proposed, D28 does not cover it). Detection (proposed): when the personal file is
   imported (D23) or its hash changed since the last session, one harness notice asks the agent
   to compare it with the core once and list contradictions to the user; during a task A13 says
   to follow the qbit-ai rule and say so. The person reads one line, `Set aside: P<n> (meets
   <ID>)`, at most once per session per rule. Promotion of a lesson to the personal file (section
   10) stays, subject to D28.
3. **D20, the declaration (new rule A14, code, wave 1).** Tool `qbit_declare` (`to build`) with
   fields: understood, assumed (or nothing), level, rules at stake, interface (none, existing
   screen, new screen), task file (required when the level is not Routine). A `tool_call` guard
   refuses the first `write` or `edit` after each user message until a declaration exists; the
   harness shows it. Shown shape: one line `Understood: ... Assumed: ...` plus `Interface: ...`
   when not none; at Tracked and Sensitive a second line, the start line, which the harness now
   renders (`Level <v> | RN <ids or none> | <reason>`), so the agent no longer prints it. The
   harness does not judge the text. It does refuse three mechanical cases: rules at stake with
   level Routine (D16); interface "new screen" with level Routine; level Tracked or Sensitive
   and the named task file missing when a write outside `odd/` is tried (this is the task-file
   guard of D19 wave 1). Limits to state plainly: the model still chooses the level; writes by
   `bash` are unseen; a declaration per user message may be too frequent (new open point, with
   the Haiku 5.5 trial of task d that D20 requires).
4. **D26, D27, design-step.md (new rule A15, code guard in wave 1, text in the on-demand skill
   `interface-design`).** Stage 2 gains the conditional step; stage 5 the self-check; the task
   file header gains `Interface:`; A05 gains one row (task touches the interface: design system
   first, directions for a new screen; skill `interface-design`). Do not copy design-step.md;
   point to it.
5. **D19, waves.** A wave column or table for the code rules: wave 1 A03, A04, R44, A12, the
   R13 task-file guard, A14, A15; wave 2 R08, R09, R12, R15, R45, A08 and the memory hooks of
   A07 (proposed); wave 3 R21, R35, A06, A09; A11 already met by the probe.
6. **D21, section 5.** Organic is the default, full delegation by a launcher option; a model per
   role, configurable (strong: main agent, verifier, and reviewer as proposed; medium: writer;
   small: explorer); caps per worker on turns and on silent minutes, at most 2 workers at once,
   numbers left as settings whose values are estimates; a worker at a cap stops and reports;
   nothing retries or continues automatically; the owner decides, then the same session is
   continued (A08). Consequence: the automatic fallback chain of revision 3 is removed for
   workers and, as proposed, for the main session; every cut-off is one question. Own runner with
   five operations; each worker a separate `pi` process.
7. **D24, memory (section 10, core A07, A10).** Three types only: preference, decision (with
   reason and document pointer), correction. At task close the harness requires a declaration
   (nothing, or at most two items with type) and saves without approval; the closing report
   names them in one line (`Memory 1`, only if any). Read by the harness, not the model:
   preferences at every session start as a capped list sent as a message, never in the prefix
   (A11); decisions searched across projects at the start of a Tracked or Sensitive task.
   One entry per topic. The repeat count and the promotion offer of revision 3 stay for
   corrections. Built over Engram (D11). State the known limit of D24.
8. **D22, D23, D25 (sections 11, 12).** Global skills listed as they are, optional allow-list
   (Pi filtering `unverified`, new open point); Claude Code hooks outside qbit-ai. `{P}` is
   `<qbit-ai home>/AGENTS.md`, imported once on the launcher's first run, which also creates the
   home and prints the Pi version line; no installer, no bundled tools.
9. **Loose end 9 of STATE.md.** The probe appends the core in `before_agent_start` through
   `event.systemPromptOptions.appendSystemPrompt` (`extensions/qbit-core-lib.ts:65-69`), not
   `systemPromptOptions.sections`. Correct sections 6, 11 and 11.3.
10. **Core text (section 7).** Rewrite only what the above changes: A01 (declare with
    `qbit_declare`), A07, A10 (start line rendered by the harness; `Memory 1` and `Set aside 1`
    blocks; totals recomputed), A13, the A05 row. Keep 13 core rules and the 6,000-byte budget;
    measure with the same `awk` and `wc -c` method and write the real number. If it does not
    fit, say so and say what was cut; never report an unmeasured size. Note that `rules/core.md`
    in the probe still carries revision 3's text and is not changed by this task.
11. **Section 9.** Recount every row. State plainly where the person now reads more than in
    revision 3 (the declaration line, the memory line, the set-aside line) and which decision
    asked for each.
12. **Rule count.** 36 rules: core 13, code 17 (A14, A15 added), on-demand 4, personal 2.
13. **Section 13.** New open points, each with its test: declaration frequency and the Haiku
    trial (D20); interface step trial (design-step.md section 9); memory caps (D24);
    contradiction detection (D28); skill allow-list (D22); worker cap numbers (D21). Point 8
    loses "and the chain". Point 17 is rewritten for D28.

## Tasks

- T1 S3,S6,S7 delegated — classify the 50 existing rules → docs/design/rules-classification.md — done (143 lines; approved by the owner, D12; no commit: not a git repository)
- T2 S1,S2,S4,S5 — the complete design of all methodologies as one system → docs/design/rules-design.md — written (445 lines), revision pending after T3 (no commit: not a git repository)
- T3 S1,S5 — paper checks of T2: task walk-through, contradiction check, reading count → docs/design/rules-design-checks.md — done (231 lines; no commit)
- T4 S1,S5 — revise the design against the T3 findings, then re-check the changed parts → docs/design/rules-design.md (revision 3, 567 lines), docs/design/rules-design-checks.md (section 8) — done; revision 3 was not re-checked by an independent reader (no commit: not a git repository)

- T5 S1,S5,S8,S9 delegated — revision 4 of the design: D19 to D28 and design-step.md applied → docs/design/rules-design.md (revision 4, 651 lines; core 5,976 bytes, 35 lines, re-measured by the parent) — written; re-check pending (T6)
- T6 S1,S5 delegated — independent paper re-check of revision 4 → docs/design/rules-design-checks.md (new section 9) — done (343 lines; 2 blockers, 8 majors, 15 minors; commit d38a048)
- T7 S1,S5,S8,S9 delegated — correct revision 4 against the findings of checks section 9 and D29 → docs/design/rules-design.md — done (658 lines; commit 6790bd8)
- T8 S1,S5 delegated — re-check only the parts T7 changed → docs/design/rules-design-checks.md (new section 10) — done: holds on paper with named reservations, no blocker
- T9 S1,S8 inline — the two majors of section 10 and D30 → docs/design/rules-design.md — done; not re-checked by an independent reader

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
- L15 (2026-11-26) The owner settled D19 to D28 in one day (decisions.md). User, starting this unit: "continuamos desde aca". Revision 4 becomes T5; its independent re-check, T6. The folder is now a git repository (branch feat/core-package), so units are committed.
- L16 (2026-11-26) Parent design choices for T5 are listed above under "Revision 4 (T5)". Two of them touch owner decisions and need his confirmation: removing protect.R01 and protect.R42 (D15, third point) as a consequence of D28, and the superseded marker of L13.
- L17 T5 revision 4 written by one writer: 651 lines; core 5,976 bytes, 35 lines (budget 6,000), measured by the writer and again by the parent. 36 rules. The writer did not re-read its prose for contradictions between sections. Its own choices, to check in T6: a reason field in the declaration; the start-of-task recall of corrections of revision 3 dropped because D24 reads only preferences and decisions; "tracked task" in D24 read as Tracked or Sensitive; owner items 26 (protect.* removed) and 27 (personal rule against a host built-in still wins).
- L18 T6 re-check by a second, independent writer (checks section 9, 343 lines). Verdict: revision 4 does not hold yet. Same 80 steps: organic and full delegation both 70 OK, 5 GAP, 5 OVERLAP (section 8: 63/11/6 and 63/12/5); four steps got worse. Core pairs: 2 conflicts, 17 tensions, 5 duplicates (was 0/18/5). 25 findings: 2 blockers (the declaration guard says nothing about worker processes; the memory save at close cannot be built from the text), 8 majors, 15 minors. Core 5,976 bytes confirmed, but measured with {R} and {P} unfilled.
- L19 (2026-11-26) The owner answered four questions, recorded as D29: corrections are read at the start of a task with the decisions; the protect settings are removed; a personal rule wins over a host instruction; the superseded marker is confirmed (closes L13).
- L20 T7 correction by the T5 writer: 23 of 25 findings fixed, finding 18 answered with a note (D19 fixes A09 in wave 3), finding 21a raised to the owner. Core 5,866 bytes unfilled, 5,965 filled, re-measured by the parent.
- L21 T8 re-check by the T6 checker (checks section 10). Verdict: holds on paper with named reservations, no blocker. All 115 steps: organic and full delegation both 109 OK, 5 GAP, 1 OVERLAP (section 9: 90/18/7 and 88/19/8). Core pairs: 0 conflicts, 16 tensions, 4 duplicates. 8 new findings: 2 majors (the detail test was in no file; the recall had no way to select), 6 minors, not fixed.
- L22 (2026-11-26) The owner decided D30: a request in his own message against a rule gets a plain one-line warning and a confirmation ("avisa pero de manera practica y sencilla y pide confirmacion para hacerlo de todas maneras asumiendo riesgos"); the host's security policy stays fixed.
- L23 T9 by the parent, inline: detail test placed in {R}/contract.md, recall selection stated, D30 sentence added to A13 with R13, R42, A07 and A13 shortened to make room. Core now 5,901 bytes unfilled and 6,000 filled, 35 lines, measured: exactly at the budget, nothing spare. Not re-checked by an independent reader. Slice boundary: the branch holds about 3,900 changed lines over main in 23 commits, all documents after the probe; delivery shape to choose when publishing.
- L24 (2026-11-27) The owner read a plain summary of design-step.md sections 2, 4.1, 5 and 8 and approved all four with the recommended option; prototypes use real typefaces named in design/system.md (D31). frontend-design licence terms still unread.
- L25 (2026-11-27) The owner, verbatim: "algo que no se si te dije es que quiero que este ecosistema se vaya automejorando y corrigiendo. optimizando para que cada dia vaya funcionando mejor. tambien te pongo en contexto que estoy desarrollando 2 herramientas para que se integren a este ecosistema. qbit-vault (vault de secretos para agentes) y qbit-jay(memoria persistente compartida entre agentes)". Decided D32 (measure, propose, owner approves) and D33 (qbit-jay replaces Engram behind save/search; qbit-vault in the credential guard; Opus writes wave 1 specs, exception to D18).
