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
- S8 The assistant: "Armar los casos lo puedo hacer yo; correrlos gasta cuota de tu suscripción, así que el cuándo lo decidís vos." The owner: "ok". The eight tasks are those of `docs/design/rules-design-checks.md` section 2 (a to h); the measures are those of `docs/design/proposal-rules-and-harness.md` section 9.2.

Assumptions (not requested by the user):

- A1 This unit contains no tool-call guard, no subagent runner and no contract reader. They are
  later units. The core text may name tools that do not exist yet; the package says so in its
  README.
- A2 The core text is taken from `docs/design/rules-design.md` section 7 (revision 3) without
  rewording. The design's byte budget of 6,000 for the core becomes a test.
- A3 The eight trial tasks of S1 are a later task (T3): they need a real session, a signed-in
  provider and the owner present.

## Tasks

- T1 S2,S3,S4,S6 delegated — rule files, the Pi package manifest, the extension that injects the core and one mode paragraph, tests — done, commit 3365941
- T2 S5,S7 delegated — launcher for qbit-ai's own Pi home, README with how to try it — done, commit 3365941
- T3 S1,S8 delegated — the trial kit: a sample project, the eight task prompts with what to observe, a setup script and a script that measures a session file — done, commit recorded in L13
- T4 S1 — run the trials in real sessions, against bare Pi and the current setup — partly done: tasks a, c, d on qbit-ai and on the current home, 14 runs in `trials/results.md`; bare Pi and tasks b, e, f, g, h not run
- T5 S1,S3 delegated — fix what the first trials showed: report block names in the owner's language, the unclear contract wording in A01, a short status paragraph for pieces not built yet, the launcher warning, and a reading measure in characters — done, commit recorded in L18 (the A01 contract wording was left as is: it names the contract's front-matter marker)
- T6 S1 — repeat tasks a, c, d on both arms with a small model — done for qbit-ai on Haiku 5.5 (runs 15 to 26 in `trials/results.md`); the current arm ran on Fable 5.2 because its profile overrides the model

## Log

- L1 (2026-11-25) User: "vamos con lo siguiente pero antes quiero aclarar sobre el tema del diseño ux/ui. [...]" The UX/UI part is recorded in docs/design/pending.md (P1) and is not part of this feature.
- L2 (2026-11-25) The owner decided D17: local git repository with the documentation as first commit (844d193) and construction on a branch; decisions D1 to D17 are the requirement base; a changed specification is superseded, not edited.
- L3 T1 and T2 built by one writer, test-first. RED observed per test file (module not found; 11 of 12 failing on a stub), then GREEN. Parent re-ran the suite: 20 tests, 20 pass, exit 0. Core 5,814 bytes; injected text 6,029 bytes in organic and 6,157 in full delegation (includes resolved paths).
- L4 Slice boundary: commit 3365941 holds T1 and T2, 545 authored lines in 17 files (past the 400-line guide; one unit of behaviour with its tests and README). Native assess over main..HEAD: tier medium, review not due.
- L5 Not verified, because no Pi session was started: that Pi loads the extension and its relative import, that the appended text reaches the model, that `pi -e <package directory>` follows the manifest (`pi --help` describes `-e` as an extension file), and that the launcher starts `pi.cmd` on Windows. These are the first checks of T3.
- L6 Difference to resolve in the design: `docs/design/rules-design.md` section 11 and rule A11 name `systemPromptOptions.sections`; the code appends to `appendSystemPrompt`, the mechanism the bridge is known to forward (`docs/reference/claude-bridge.md` section 1). `{P}` resolves to `<agent home>/AGENTS.md`, an assumption: the design says only "the personal file". `rules/test.md` has no step-by-step differential method because the design has none.
- L7 `.gitattributes` added by the parent so rule files keep LF line endings; the byte-for-byte test against the design would fail with CRLF.
- L8 (2026-11-25) First real session, run by the owner with `node bin/qbit.mjs` after installing a Claude bridge himself in the qbit-ai home (D7). He pasted the model's own account of its rules: it named R01, R02, R26, R42, A01, A02, R13, R19, R25, A10, A07, A13, the situation table and the organic mode, and listed `rules/task.md`, `rules/test.md` and the personal file as not yet read. This settles the four points of L5: the extension loads, the appended text reaches the model, `pi -e <package directory>` works, and the launcher starts Pi on Windows.
- L9 Measured from that session's file, with the owner's permission (counters only): provider claude-bridge, model claude-opus-5-5, one model call; first request 16,533 tokens written to cache, 1,757 read from cache, 2 uncached, about 18,300 in total. The same measure on the current setup was 61,446 (`docs/reference/claude-bridge.md` section 7.6). Not like for like: a different model (claude-fable-5-2 there), one call only, and the qbit-ai home has none of the other extensions and their tools.
- L10 Seen in that session and to follow up: (a) the model ranks the qbit-ai core above Pi's and Claude Code's own rules, which comes from the A13 clause on host built-ins; a stated ranking is not observed behaviour. (b) About 70 skills are still listed, so Pi reads skills from outside its home. (c) The qbit-ai home has no `AGENTS.md`, so the owner's Working Agreement is not loaded there. (d) The model wrote "contrato bcdd: 1", a sign that the wording of A01 about the contract is unclear.
- L11 (2026-11-25) User: "ok", accepting that the assistant builds the trial cases and that running them waits for the owner.
- L12 T3 built by one writer, test-first: RED was module-not-found for both scripts; GREEN after. Parent re-ran the suite: 56 tests, 56 pass, exit 0 (includes the fixture's own 13). Parent ran `trials/measure.mjs` on the real session file of L9 and got the same counters (16,533 cache write, 1,757 cache read, 1 call). Parent translated the task prompts to Spanish, the language the owner writes in.
- L13 Runnable today: tasks a, c, d fully; b, f, g, h partly; e only as a simulated interruption. The checklist marks each check yes, partly or no. Not verified: the sample contract was not passed through the BCDD linter; no trial has been run.
- L14 (2026-11-25) The owner ran task a twice by hand (once on qbit-ai, once by mistake with gentle-shell inside the qbit-ai home because `PI_CODING_AGENT_DIR` was still set). Then: "hace todo vos.. yo no quiero hacer nada". The parent removed four of the six folders gentle-shell had written into the qbit-ai home (`gentle-agents` and `pi-pretty` had files in use) and ran twelve headless runs sequentially with a scratch runner script. Results and findings 1 to 14 are in `trials/results.md`.
- L15 (2026-11-25) User: "ok para hacer las pruebas podemos usar algun modelo barato y chico". The twelve runs were already finishing on claude-fable-5-2; later rounds can use a small model through the same bridge.
- L16 (2026-11-25) User: "ok", accepting the stated next step: fix the four defects of `trials/results.md` and repeat the same tasks with Haiku 5.5.
- L17 (2026-11-25) The T5 writer was cut off by a provider quota limit after finishing item 1. On 2026-11-26 the owner said "continuamos"; the parent continued the same writer session instead of starting a new one, and it finished items 2 to 4.
- L18 T5 evidence: RED and GREEN reported per item; parent re-ran the suite: 67 tests, 67 pass. Core 5,878 bytes (was 5,814; budget 6,000). `rules/status.md` 265 bytes. Not verified without Pi: the real `pi.cmd` shim, the absence of the warning at start, and that the model follows the two new texts; the next trial round checks these.
- L19 (2026-11-26) Twelve headless runs with `trials/run.sh` (added to the kit; the first launch failed in one second on a path bug in the script and spent no quota). Fixes of 404c0a6 confirmed in real sessions. On Haiku 5.5 the core raised a business-rule fix to Tracked in 0 of 2 runs and asked on the ambiguous request in 1 of 2; on Fable 5.2 both held in every run. Findings 15 to 19 in `trials/results.md`.
- L20 (2026-11-26) User: "estas seguro que lo mejor ya seria empezar a construir? guarda el estado asi despues arrancamos en una sesion limpia porque veo que esta consumiendo muchos tokens. lo que yo necesito es que tengamos en claro todo antes de construir". Construction paused. State and open points written to docs/STATE.md. The guard proposed after the Haiku round was not built.
