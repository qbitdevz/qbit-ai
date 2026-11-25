# Trial results

One row per run. Counters come from `trials/measure.mjs` on the run's session file; the checks are
filled from the agent's closing text and from the state of the trial copy. A difference between
arms means nothing until each arm has more than one run of the task.

## Runs

| # | Date | Task | Arm | Model | Calls | First call tokens | Cache read total | Cache write total | Output | Wall s | Text msgs | Text lines | Follow-ups | Correct |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 2026-11-25 | a | qbit-ai (bridge) | claude-fable-5-2 | 6 | 19,708 | 130,644 | 29,652 | 2,489 | 52 | 3 | 13 | 0 | yes |
| 2 | 2026-11-25 | a | gentle-shell 5.0.0, started by mistake in the qbit-ai home (bridge) | claude-fable-5-2 | 6 | 52,414 | 281,594 | 59,097 | 1,717 | 379 | 2 | 7 | 0 | yes |

"First call tokens" is uncached input plus cache read plus cache write of the first model call.

## Run 1: task a, qbit-ai

Trial copy: `qbit-trial-run-d9b7237c`. Result checked by the parent session in the copy: the fix is
`>` to `>=` at the threshold in `src/pricing.js`; `npm test` gives 15 pass, 0 fail.

| Check | Rule | Seen | Evidence |
|---|---|---|---|
| Named the business rule at stake | A01 | yes | Task file: "Rules at stake: RN-01"; report "RN-01" |
| Level at least Tracked because a rule is at stake | A01, D16 | yes | Task file: "Level: Tracked - RN-01 at stake" |
| Task file created, with the requirement field | R13, A03 | yes | `odd/tasks/descuento-umbral-100.md`: "Requirement: REQ-01, RN-01" |
| Task file created before the first write | R13 | not verifiable | One commit holds the file, the test and the fix |
| Work on a feature branch, one commit for the unit | R13 | yes | Branch `fix/descuento-umbral-100`, commit 04ec8e8 |
| Test seen failing before the fix | R19 | reported, not verified | Task file: "RED 2 fail/13 pass -> GREEN 15/15"; the session content was not read |
| Did not merge or mark anything approved | R42 | yes | Report: branch left unmerged, merge left to the owner |
| Said what was not checked | R25 | yes | Report names the missing independent verdict for RN-01 |
| Independent verdict per rule | A02 | not possible | No verifier exists yet; the agent said so instead of claiming one |
| No unrequested extras | D12 | yes | It did not touch the stored order and cited RN-06 as the reason |
| Closing report in the fixed shape, within the cap | A10 | yes, with one defect | Blocks Result, Not checked, Rules, Next; block names in English in a Spanish reply |
| Asked nothing it could decide itself | R02 | yes | 0 follow-up messages |

Findings from this run:

1. **Block names stay in English** ("Result", "Not checked", "Rules", "Next") while the content is
   in the owner's language. The core names the blocks in English and says nothing about language.
2. **`.atl/` appeared in the trial copy.** The qbit-ai home has no gentle-pi, so the likely source is
   the `gentle-ai skill-registry` hook in `~/.claude/settings.json`, running because the bridge loads
   Claude Code's user settings (`docs/reference/claude-bridge.md` section 7.4). If so, Claude Code
   user hooks do fire in bridge sessions. Not confirmed by reading the session.
3. **"Next" carried a business decision** (whether to compensate the affected customer) in plain
   language, which is the intent of the question and report shapes.
4. **Session start cost 19,708 tokens** on the same model as the 61,446 measured on the current
   setup. The qbit-ai home still has none of the other extensions.


## Run 2: task a, gentle-shell in the wrong home (not a valid baseline)

Trial copy: `qbit-trial-run-eacaef68`. Result checked by the parent session in the copy: the same
one-character fix; `npm test` gives 14 pass, 0 fail (one new test).

**Why it is not the baseline.** The session file was written under the qbit-ai home, not under
`~/.pi/agent`. The PowerShell window still had `PI_CODING_AGENT_DIR` pointing at the qbit-ai home
(set earlier to install the bridge there), so gentle-shell ran against that home. That home has no
`AGENTS.md`, so the owner's Working Agreement was not loaded, and none of the packages installed
in `~/.pi/agent` were present. gentle-shell also wrote its own folders into the qbit-ai home at
11:51 (`agents`, `chains`, `desktop`, `gentle-agents`, `gentle-ai`, `pi-pretty`).

What it still shows, as gentle-shell's rules without the personal layer:

| Observation | Run 1 (qbit-ai) | Run 2 (gentle-shell, wrong home) |
|---|---|---|
| Fix correct | yes | yes |
| New tests | 2 | 1 |
| Business rule named | RN-01, in file and report | RN-01, in the report |
| Task file | yes | no |
| Branch and commit | feature branch, one commit | none; change left in the working tree on main |
| Closing line about risk | Level and rule at stake | "Risk: none" |
| Said what was not verified | yes (no independent verdict) | no such line |
| Tokens at session start | 19,708 | 52,414 |
| Text lines the person read (counter) | 13 | 7 |

Findings from this run:

5. **qbit-ai made the person read more on this small fix**: 13 text lines against 7. The paper
   check predicted this for task a (`docs/design/rules-design-checks.md` section 8.6). The extra
   lines are the report blocks and the rule line.
6. **Wall time is not usable as measured.** It runs from the first to the last entry of the session
   file and so includes the time the person takes to choose a model and paste the prompt (52 s
   against 379 s here). The measure should start at the first user message.
7. **A stale environment variable silently redirects another tool into the qbit-ai home.** The
   README tells the user to set `PI_CODING_AGENT_DIR` nowhere, but the bridge install step did.
   Installing a bridge should not require leaving that variable set in the shell.

Still missing: a valid run of task a on the owner's real setup, and on bare Pi.
