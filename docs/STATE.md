# State of qbit-ai and how to resume

Written on 2026-11-26 at the owner's request, to start the next session clean. Read this file
first; it points to everything else. Nothing here is a new decision.

## 1. Where things stand

The owner's position, in his words: "lo que yo necesito es que tengamos en claro todo antes de
construir". **Construction is paused.** What exists in code is a probe built to test the design in
a real session, not the first stage of the product.

| Area | State |
|---|---|
| Research | Done. `docs/reference/` (start with `assembly.md`) |
| Owner decisions | D1 to D30 in `docs/design/decisions.md` |
| Rules design | `docs/design/rules-design.md`, revision 4 (D19 to D30 applied; 36 rules; core 6,000 bytes filled, exactly at its budget). Checked on paper by an independent reader twice (`rules-design-checks.md`, sections 9 and 10): holds on paper with reservations, no blocker. The last small edits (detail test, recall selection, D30) were made after section 10 and not re-checked |
| Probe | Branch `feat/core-package`, 9 commits over `main` (844d193), not merged. A Pi package that injects the core (5,878 bytes), a launcher, a trial kit. 67 tests pass |
| Trials | 26 runs in `trials/results.md`, findings 1 to 19 |

## 2. What the trials showed

- Session start: about 19,800 tokens on qbit-ai against about 60,500 on the owner's current home,
  same model. The qbit-ai home has no other extension yet, so part of that gap will close.
- On an ambiguous request, the current setup wrote code without asking in 4 of 4 runs. qbit-ai on
  Fable 5.2 asked in 2 of 2.
- On Haiku 5.5 the core alone is not reliable: a fix on a business rule was raised to Tracked in
  0 of 2 runs, and the ambiguous request was asked about in 1 of 2.
- Two runs per case, one small fixture, no interface. Tasks b, e, f, g, h and bare Pi were not run.

## 3. What is not clear yet (to settle before building)

Design, not decided or not designed:

1. **UX/UI design in the flow.** Settled on 2026-11-26 (D26): a conditional step inside the Task
   stage, a design system per project plus HTML directions for new screens, no canvas, a skill of
   qbit-ai's own. Detail proposed in `docs/design/design-step.md` (system file, guard, skill draft,
   trial round); four of its points decided (D27), the rest not yet read by the owner. Not tested.
2. **Full delegation** (D9). Settled on 2026-11-26 (D21): default mode, model per role, worker
   limits, own runner. The limit numbers are estimates. Not tested at all.
3. **Memory** (D1). What is saved and when it is saved and read: settled on 2026-11-26 (D24),
   not tested. Storage is still as in D1. Background: a Go binary with one database file; what "better saving and retrieval" means
   is still undefined. The learning loop of the design depends on it.
4. **Installer and tools** (parts 2 and 8 of D2). Settled on 2026-11-26 (D25): setup on the
   launcher's first run, no bundled tools.
5. **Which rules become code, and in what order.** Settled on 2026-11-26: three waves (D19).
6. **The ambiguity rule.** Settled on 2026-11-26: a required declaration before the first write
   (D20). Not tested; the build specification must include a trial round on Haiku 5.5.
7. **Skills and hooks qbit-ai does not control.** Settled on 2026-11-26 (D22): global skills are
   left alone with an optional allow-list; the hooks are outside qbit-ai. Background: Pi lists about 70 skills from global folders in
   the qbit-ai home, and Claude Code user hooks appear to run in every bridge session (`.atl/`
   appeared in every trial copy). Neither is addressed by the design.
8. **The personal layer in practice.** Settled on 2026-11-26 (D23): imported once by the
   installer. Background: the qbit-ai home has no `AGENTS.md`; the owner's Working
   Agreement is not loaded there. How a user's existing rules get there is not designed.

Loose ends:

9. Done in revision 4 of the rules design. Was: the design names `systemPromptOptions.sections`; the probe uses `appendSystemPrompt`. `{P}` is
   assumed to be `<home>/AGENTS.md`. The design needs correcting.
10. D14: three changes to the BCDD skill are approved and not made.
11. The `qbit-vault` hooks in Claude Code match Claude Code tool names and probably do not cover Pi
    sessions. Not confirmed. This is about the owner's machine, not qbit-ai.
12. Done on 2026-11-26: revision 4 written, re-checked twice, D29 and D30 decided on the way. Was: `rules-design.md` (revision 3) does not yet contain the wave order of D19, the declaration
    guard of D20, the delegation choices of D21, or D22 to D28 and `design-step.md`. D28 reverses the precedence between layers that revision 3
    applies throughout (the qbit-ai rule now wins on a contradiction, with a notice). It needs a revision 4 before build specifications are written.
13. Whether to merge `feat/core-package` into `main`: the owner's decision.

## 4. Suggested order for the next session

Working method (D18): Fable researches, designs, plans and documents; Opus and Sonnet build
later from the documents alone. So each topic below ends in a decision and, once the design is
closed, in a stand-alone build specification per piece.

One topic at a time, each closed with an entry in `decisions.md`, as agreed in its "Process"
section. Proposed order: 5 and 6 (done, D19 and D20), 2 (done, D21), 7 and 8 (done, D22 and D23), 3 (done, D24), 4 (done, D25), 1 (done, D26). Every open point of section 3 now has a decision.
Revision 4 of `rules-design.md` is written and re-checked (done, 2026-11-26).
New on 2026-11-27: D32 (self-improvement: guards log events, a review proposes, the owner approves; its own design pass is pending) and D33 (qbit-jay replaces Engram behind save/search; qbit-vault in the credential guard; Opus writes the wave 1 specifications).
**2026-11-27, end of session:** wave 1 is built (`extensions/qbit-guards.ts`, `extensions/guards/`, 294 tests passing), with the credential and shell guards ported from gentle-pi 5.0.0 (D36, MIT) and D37 (a declaration with assumptions waits for the user). An independent code review found 0 blockers; its 3 majors are fixed. Trials 27-31 in `trials/results.md`: on Haiku 5.5 with D37 the agent asked 2 of 2; in the owner's interactive run it asked first, then built when told to choose, with assumed "nothing" (D37's known limit). Next: design the D32 review in a clean session; the owner decides whether to merge `feat/core-package`. Tracking: `odd/tasks/wave1-build.md`.

**2026-11-27, later:** D38 decides the D32 review (owner-run `/qbit-review` with a due notice, proposals in `~/.qbit-ai/agent/proposals/`, trial events tagged and ignored, guard events only). Design in `docs/design/review-step.md`, approved by the owner with its retention section. Build specification written: `docs/build/review/01-review.md` (pieces R1-R4, build step 0 confirms the Pi command API; its "(proposed)" points are not yet read by the owner). **2026-11-28:** the review is built (`extensions/review/`, `rules/review.md`, 322 tests), verified independently, native review approved, trial runs 32-35 pass (Haiku 5.5 and Opus 5.5, 2 of 2 each). Tracking: `odd/tasks/review-build.md`. Next: use `/qbit-review` on real work once real events accumulate; the owner decides the merge of `feat/core-package`. `feat/core-package` stays unmerged by the owner's choice.

**2026-11-28, D39 run (the owner away):** everything designed is built and on main (pushed to github.com/qbitdevz/qbit-ai, public): personal layer and interface-design skill (D40), memory over Engram (D41), delegation runner and waves 2 and 3 with qbit_ask (D42, D44), setup on first launch and `qbit setup` (D43). 513 tests. Each piece had an independent verify when high risk and a native review when due; findings fixed. **Owner to review:** D40 to D44 are "decided by Opus, pending owner review". Install: clone and `npm link`, or `npm install -g github:qbitdevz/qbit-ai`, then `qbit setup`, then `qbit`. Tracking: `odd/tasks/build-all.md`. Next: the owner builds a complete app with qbit-ai and reports what fails.

Wave 1 build specifications written, paper-checked and re-checked on 2026-11-27 (D34; `docs/build/wave1/`, six pieces including A04); the owner decided its 15 open points the same day (D35). Next: build step 1 (bridge tool names, `input` event), then build in piece order; D32's review needs its own design pass.
Next (was): the build specifications (D18), one stand-alone document per piece, starting with wave 1
of D19 (the declaration and task-file guard, push and destructive confirmations, credential
paths, the interface guard). Before that, two things the re-check left: the owner reads
`design-step.md` (done: sections 2, 4.1, 5 and 8 approved, D31), and `rules-design-checks.md` section 10 lists what
only a real session can settle (whether a model follows the pointers to on-demand files, the
Haiku 5.5 trial of the declaration, the tensions with the host prompt). The probe's
`rules/core.md` still carries the core of revision 3. No code until the owner says the picture is
clear.

## 5. Practical notes

- Try the probe: `node bin/qbit.mjs` from any folder. Its home is `~/.qbit-ai/agent`; the owner
  installed a Claude bridge there himself (D7). Do not leave `PI_CODING_AGENT_DIR` set in a shell.
- Run a trial: `bash trials/run.sh <qbit|current> <task> "<prompt>"`. Every run spends quota.
  `QBIT_TRIAL_MODEL` selects the model; the current arm ignores it (its profile forces a model).
- Two folders written by gentle-shell remain in the qbit-ai home (`gentle-agents`, `pi-pretty`);
  they were in use and could not be removed.
- The source clones used for the research lived in a session temp directory and should be assumed
  gone. Tags are recorded in `odd/tasks/reference-v5.md` and `odd/tasks/reference-agents.md`.
- Task documents with the full log: `odd/tasks/`.
