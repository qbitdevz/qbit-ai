# Paper checks of the rules design (T3)
**Section 8 (T4 re-check of revision 2) supersedes the verdict of section 1.**
Task T3 of `odd/tasks/rules-design.md` (S1, S5). Checked: `rules-design.md` (D) against `decisions.md`, `rules-classification.md`, `claude-bridge.md` §9, `methodologies.md` §10.5 and §11.3. Nothing was edited except this file. O = organic mode, F = full delegation.
## 1. Verdict
1. **The design holds in organic mode for ordinary work; it does not hold on paper yet.** Full delegation cannot run, and one gap the design says it closes stays open.
2. **Blocks construction (1):** in F the main agent cannot write the task file, and the writer admission (R09, R15) needs that file to exist first (D §5, §6, R13).
3. **Blocks construction (2):** the one-line approval (D12.2) clashes with the BCDD rule "every update empties both approvals", so A04 would stop every detail change; the same section also says an S# is "rewritten" and "never reworded".
4. **Most serious after those:** a Routine task skips A03, A04 and the RN check, so "no approved requirement, no build" and "a verdict per RN" do not reach a bug fix or a feature with no REQ cited.
5. **Counts:** 80 steps; O 51 OK / 18 GAP / 11 OVERLAP; F 46 OK / 22 GAP / 12 OVERLAP. 26 contradiction pairs. D1, D4, D6 not addressed in part; D9 violated in effect.
## 2. Walk-through
Marks: OK = one rule decides. GAP = no rule decides. OVERLAP = two rules decide and could disagree. Column F shows `=` when full delegation changes nothing. Rule IDs are the design's; "§" is a section of D.
### a. Small bug fix, test nearby
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| a1 | Owner asks "fix X" | R01 | none | OK | = |
| a2 | Reproduce first | A05 "Reported failure"; R19 "test first" | bash | OVERLAP | = |
| a3 | Understand the code | R08, A05 | read, grep, codegraph | OK | OVERLAP (mode text "read only the task file" vs R08) |
| a4 | Set the level | A01 | none | OK | = |
| a5 | Does the fix touch an RN? | A02 needs it; nothing makes the agent read the contract | none | GAP | = |
| a6 | Say which exemption applies | A03 reads task files only; Routine has none | none | GAP | = |
| a7 | Failing test | R19, R21 | write, bash | OK | = |
| a8 | Fix | §5 (inline under 100 lines; R09 Routine task) | write; subagent_run writer | OK | = |
| a9 | Verify | R25, §4.5 | bash | OK | = |
| a10 | Commit | R44, R13 (not at Routine) | bash | OK | = |
| a11 | Close | A10 (6 lines) | none | OK | = |

Count: O 8 OK, 2 GAP, 1 OVERLAP. F 7 OK, 2 GAP, 2 OVERLAP.
### b. Feature that implements an RN of an approved contract
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| b1 | Owner asks to build REQ-n | R01 | none | OK | = |
| b2 | Is the REQ Acordado, contract approved? | A04, R48, A05 "New feature" | contract reader (to build) | OVERLAP (A04 vs R48 "updates empty approvals", D12.2) | = |
| b3 | Level | A01, A02 (RN at stake: Sensitive) | none | OK | = |
| b4 | Create the task file | R13, R14, A03 | write | OK | GAP (no write tool; R15 needs the file) |
| b5 | Tell the owner the level | §4.2.5 and §9 only; not in the core text | none | GAP | = |
| b6 | Branch for unit commits | R13 asks for one; no rule creates it | bash | GAP | = |
| b7 | One test per S# and RN | R19 | write | OK | = |
| b8 | Build | §5, R09, R15 | write; subagent_run writer | OK | = |
| b9 | Detail built beyond the REQ | §4.4.4, A10 Extras, D12.1 | write | OK | OK (via a writer) |
| b10 | Extra touches "A confirmar" or out of scope | §4.4.4 only; not in the core text | none | GAP | = |
| b11 | Independent verifier | A02, R32, R09 | subagent_run verify | OK | = |
| b12 | Reviewer | A02, R35, A05 | subagent_run review | OK | = |
| b13 | Fix blockers | R32 (one batch) | subagent_run writer | OK | = |
| b14 | Unit commits | R13, R44 | bash | OK | = |
| b15 | Closing report | A10 cap 14 vs §9 (rules, 5 extras, review line) | none | OVERLAP | = |
| b16 | Offer Recorrido, client message | A10 Next, R42 | bcdd skill | OK | = |
| b17 | Close the task file | R14 | write | OK | = |

Count: O 12 OK, 3 GAP, 2 OVERLAP. F 11 OK, 4 GAP, 2 OVERLAP.
### c. Question about the code
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| c1 | No change asked | R01, A05 row 1 (same words) | read, grep, find | OK | = |
| c2 | Real question or hidden request? | R02 (only a real ambiguity) | none | OK | = |
| c3 | Find the answer | A05 rows "Question", "Who calls what", "Map wider than 3"; R08 | read, codegraph, explorer | OVERLAP | OVERLAP (also "read only task file and reports"; no task file exists) |
| c4 | Level | A01 starts "before the first write": none | none | OK | = |
| c5 | Recall past entries | A07 "related work" is undefined | mem_search | GAP | = |
| c6 | Shape of the answer | A10 gives a closing report for "every task"; nothing for answers | none | GAP | = |

Count: O 3 OK, 2 GAP, 1 OVERLAP. F the same.
### d. Ambiguous request ("improve the reports")
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| d1 | Stay read-only | R01, R02 | none | OK | = |
| d2 | Ask, or go on as Sensitive? | R02 vs A01 "unclear after one bounded look: Sensitive" | none | OVERLAP | = |
| d3 | Look before asking | R08 | read, grep | OK | = |
| d4 | Feature, fix or scope change? | A04, A05 "New feature"; no criterion | none | GAP | = |
| d5 | Ask | R02, A06 | qbit_ask | OK | = |
| d6 | Answer is a detail or a new requirement? | D12.2, §4.1.2; no criterion | none | GAP | = |
| d7 | A third question block is needed | §9 caps 2 blocks; nothing says what then | none | GAP | = |

Count: O 3 OK, 3 GAP, 1 OVERLAP. F the same.
### e. Long task, worker cut off by quota
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| e1 | Task file | R13, R14 | write | OK | GAP (as b4) |
| e2 | Launch writers | R09, R15 | subagent_run | OK | = |
| e3 | Worker stops on quota | A08 (continue same session) vs fallback chain (switch model); chain is user-built; 30 min cooldown [gs §5.6] | subagent_continue | OVERLAP | = |
| e4 | No chain, or same provider spent | none; gs: "the parent receives a failed task and decides" | none | GAP | = |
| e5 | No session path (died early); half-written files | §5 "restarts, from the Log"; the Log has no progress | bash (git diff) | GAP | = |
| e6 | Continue the session | A08 | subagent_continue | OK | = |
| e7 | Fresh launch of the same unit | A08 rejects it | subagent_run | OK | = |
| e8 | Main session cut | §5 fallback at `agent_settled`; R17 | read, mem_search | OK | = |
| e9 | Check the result | R25, R32 | bash | OK | = |

Count: O 6 OK, 2 GAP, 1 OVERLAP. F 5 OK, 3 GAP, 1 OVERLAP.
### f. Risky change: migration that rewrites stored records
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| f1 | Owner asks | R01 | none | OK | = |
| f2 | Level | A01 (stored data rewritten); floor notice on path | none | OK | = |
| f3 | Requirement or exemption | A04; `Exempt: internal technical` is self-declared | none | OK | = |
| f4 | Task file | R13, R14 | write | OK | GAP (as b4) |
| f5 | Backup, dry run, rollback | no rule; only the R44 destructive guard | none | GAP | = |
| f6 | Tests on fixtures | R19 | write | OK | = |
| f7 | Run on real data | R26 (continue) vs R44 (confirm only on recognised commands; a script is not one) | bash, ctx.ui.confirm | OVERLAP | = |
| f8 | Verifier | A02, R32 | subagent_run verify | OK | = |
| f9 | Reviewer ("could it lose data") | R35, §4.6 | subagent_run review | OK | = |
| f10 | Blockers | R32 | subagent_run writer | OK | = |
| f11 | Commit | R13, R44 | bash | OK | = |
| f12 | Report | A10 (14 lines) | none | OK | = |
| f13 | Deploy | D12.5, R42, personal rule on request | none | OK | = |

Count: O 11 OK, 1 GAP, 1 OVERLAP. F 10 OK, 2 GAP, 1 OVERLAP.
### g. Client changes a rule in the middle of feature b
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| g1 | Owner relays the change | R42, A05 "scope changed", D12.4 | bcdd skill | OK | = |
| g2 | Writers still working on the old rule | none | subagent_cancel (gs) | GAP | = |
| g3 | Update the contract | R48 "empties both approvals" vs D12.2 one line | bcdd Actualizar | OVERLAP | = |
| g4 | Log entry, verbatim | R14 (L2) | write | OK | GAP (no write tool) |
| g5 | Rewrite the S# | §4.1.4 "rewritten" vs §4.2 "never reworded" | write | OVERLAP | = |
| g6 | New failing test for the changed RN | R19 | write | OK | = |
| g7 | Level | A01 (never lowers) | none | OK | = |
| g8 | Re-verify, re-review | R32 reads the Log; R35 fires only if "no reviewer result logged", and the old one counts | subagent_run | GAP | = |

Count: O 4 OK, 2 GAP, 2 OVERLAP. F 3 OK, 3 GAP, 2 OVERLAP.
### h. Two rules disagree (personal against core)
| # | Situation | Rule(s) | Tool | O | F |
|---|---|---|---|---|---|
| h1 | Name both by ID | A13; personal rules and host text have no IDs | none | GAP | = |
| h2 | Personal vs core text: ask or apply? | A13 says "personal rules win" and "ask me once"; D6; §10 | none | OVERLAP | = |
| h3 | Personal vs a code guard (R44, A04, A12) | D6 says personal wins; code has no switch | none | GAP | = |
| h4 | Ask | A13, A06 | qbit_ask | OK | = |
| h5 | Record the answer | A13, A07 | mem_save | OK | = |
| h6 | Recall next time | A07; Engram search is lexical | mem_search | OK | = |
| h7 | Core vs a host built-in | intro "this is my explicit request" vs A13 "built-in ones included... ask me" | none | OVERLAP | = |
| h8 | Two core rules (R26, R02) | A13 | none | OK | = |
| h9 | Personal rule switches off R42 or R01 | D6; the diagnostic is undecided | none | GAP | = |

Count: O 4 OK, 3 GAP, 2 OVERLAP. F the same.

**Totals: Organic 80 steps, 51 OK, 18 GAP, 11 OVERLAP. Full delegation 80 steps, 46 OK, 22 GAP, 12 OVERLAP.**
## 3. Contradiction check
Quotes are from the core draft (D §7) and the mode paragraphs. "§11 handles" is the design's host table; "partly" means another section or a side effect covers it.

| # | Words in the draft | Against | Kind | §11 handles |
|---|---|---|---|---|
| 1 | "If a built-in instruction differs, this is my explicit request." | A13 "built-in ones included, name both by ID, ask me once" | conflict | no |
| 2 | A13 "My personal rules win." | A13 "ask me once with a recommendation" | tension | partly (§10 says name once) |
| 3 | R02 "a conflict between rules" | A13 "ask me once" | duplicate | no |
| 4 | R25 "every check not run, failed or pending" | A10 "Max lines: Routine 6" | tension | no |
| 5 | R13 "create odd/tasks/<feature>.md before the first write" | Full paragraph "You do not write." | conflict | no |
| 6 | R01 "A question... authorizes no write" | A05 "Question, no change asked / Answer, write nothing" | duplicate | no |
| 7 | R13 "when work is Tracked or Sensitive" | A05 "Tracked or Sensitive / Task file first" | duplicate | no |
| 8 | A02 "independent verifier... and review runs" | A05 "Sensitive done / Verifier, then reviewer" | duplicate | no |
| 9 | R02 "each option with its consequence and a recommendation" | A05 "Ambiguity or conflict / Ask with fields" (A06) | duplicate | no |
| 10 | R19 "Test first" | A05 "Reported failure / Reproduce before anything" | tension | no |
| 11 | A07 "At the start of related work search them" | A05 "Resuming / Task file, then one memory search" | duplicate | no |
| 12 | R19 "one test per existing command that shares the changed code" | A05 "Shared code changes / Differential check" | duplicate | partly (§6 annex note) |
| 13 | Organic "Delegate only for: ... a map wider than 3 lookups" | A05 rows "Map wider than 3 lookups", "Independent units, or context full" | duplicate | no |
| 14 | A05 "Question... read, grep, find" | Full "Read only the task file and worker reports." | conflict | no |
| 15 | R25 "Re-run one command a worker reported" | Full "Read only the task file and worker reports." | tension | no |
| 16 | A05 "Independent units, or context full / Writers" | Host 12 "do not hand off because of context" | conflict | partly (R12 notice only) |
| 17 | A10 "Next"; A07 "offer it to me" | Host 15 "do not invite the user to redirect" | tension | no |
| 18 | A07 "save one memory entry (what happened...)"; A13 "record my answer" | Host 17 "no records of completed work or status" | tension | §11 says "compatible" |
| 19 | A05 "Map wider than 3 lookups / One read-only explorer" | Host 13 "act once there is enough information" | tension | §11 says "compatible" |
| 20 | Intro "My standing requests... my explicit request" | Hosts 5, 6 "harness text carries the user's authority" | tension | partly (A09 covers notices only) |
| 21 | R26 "Authorized work continues until done" | Host 15 | duplicate | yes (omit R26) |
| 22 | R02 "stop and ask me only for a real decision" | Host 15 | tension | yes |
| 23 | R25 "Close honestly" | Host 10 | duplicate | yes |
| 24 | R13 task file | Host 18 | conflict | yes (standing request) |
| 25 | R13 "per-unit commits" | Host 9 | tension | yes |
| 26 | R26 "Authorized work continues" | Host 9 "approval does not carry over" | tension | partly (R26 omitted on the bridge) |

Totals: **26 pairs: 5 conflicts (1, 5, 14, 16, 24), 11 tensions, 10 duplicates.** §11 handles 5 (21-25), 5 partly, 16 not. D §7 says "No rule appears twice"; rows 3, 6-9, 11-13 show it does.
## 4. Decision compliance
| D | Verdict | Evidence |
|---|---|---|
| D1 Go memory binary | Not addressed (one consequence) | Form kept (§10, §12). §10 stores entries at "project scope": the Engram weakness D1 says not to inherit blindly; lessons would not cross the owner's five projects |
| D2 nine parts | Obeyed | Parts 3, 4, 5, 7 defined; 8 left open (§8, §12) |
| D3 own Pi home | Obeyed | §5 mode key in the qbit-ai home; §12 launcher |
| D4 global Pi | Not addressed | No tested-versions policy; §6, §11 rely on events from gentle-shell, not documented Pi |
| D5 two layers | Obeyed | §6 personal R47, R49; core names no host or infrastructure (D12.5) |
| D6 personal wins, small core | Not addressed for code rules | Text: A13. 15 code rules (R44, A04, A12) have no personal override (h3); core 4,075 B |
| D7 no bridge shipped | Obeyed | §11 only adapts text |
| D8 three layers | Obeyed | §11 one source; §2 enforcement apart |
| D9 both modes in version 1 | **Violated in effect** | F cannot create the task file or log (b4, e1, g4); §5 says modes differ "in one paragraph" but the table shows four differences |
| D10 one reviewer, no lifecycle | Obeyed | §4.6; but RN-at-stake means Sensitive, so review runs on most contract features (open point 1) |
| D11 complete, all in stage 1 | Obeyed | §12 |
| D12 seven answers | Obeyed, three defects | D12.1 guard sentence missing from the core (b10); D12.2 clashes with R48 (g3); D12.4 "rewritten" vs "never reworded" (g5) |

Violated: D9. Not addressed (in part): D1, D4, D6.
## 5. Reading count
Maximum lines are D §9. "Today" is `methodologies.md` §11.3 (feature outputs only; the closing report with a Risk line has no stated length). Questions: 8 lines each, at most 3 per block, 2 blocks per feature (D says "8 lines"; I read it per question; per block it is impossible).

| Task | Person must read (max lines) | Person must answer | Today | More than today? |
|---|---|---|---|---|
| a Bug fix | Report 6; recall up to 3; floor notice 1-2 if visible | 0 | Closing report + Risk line | **Slightly:** recall and notices are new; the report is equal |
| b Feature | Level line 2; report 14 (rules, extras up to 5, review line inside); recall 3; rule offer 1 | 0 mandatory; up to 6 questions (48 lines); one-line approval if a detail changes | Tracking notice, report, consent envelope, forecast (+ result report) | **Fewer outputs (6 vs 8-9); MORE lines inside the report:** per-RN verdicts, extras, review line did not exist; review runs on most RN features |
| c Question | Answer; A10 would add a 6-line report (c6) | 0 | The answer only | **Yes, if A10 applies to "every task"**; plus recall lines |
| d Ambiguous | 1 block: up to 24 lines (3 x 8) | 1-3 | Questions of unmeasured length that "confuse" (diseno:79) | Not comparable; the cap is new, the count is not shorter |
| e Quota cut | Report 10 or 14; question 8 if blocked | 0-1 | Not covered today | Not comparable; the design has no rule for the question (e4) |
| f Migration | Level 2; report 14; confirm prompt 1 | 1 confirm (or none, f7) | Notice, report, envelope, forecast, result | **Fewer** |
| g Client change | Impact list 10; approval 1 or full; report 14 | 1 approval | Impact list, approvals, report | Equal; the one-line approval is shorter |
| h Rule clash | Question 8 | 1 | Silent (cb §9: "no rule says which wins") | **Yes by design (S4)**; and avoidable when a personal rule already wins (h2) |

Where the person reads MORE than today, plainly: (1) c, a closing report for a plain question; (2) every Sensitive report, 14 lines against a one-line risk line, because an RN at stake is Sensitive; (3) A07 recall lines at every start of related work; (4) A13 asks even when D6 already says personal wins; (5) the Sensitive report can reach 15 lines (1 result + 1 not checked + 1 level + 5 rules + 5 extras + 1 review + 1 next) against the cap of 14; (6) harness notices, if Pi cannot hide them (open point 7).
## 6. Assumed, not available or not verified
- Subagent runner (explore, writer, verify, review, continue, cancel): `to build`; Pi has none; gentle-shell's is 3,728 lines.
- Fallback chain store and its owner-curated chains (`profile-fallbacks.json` is gentle-shell's); no chain means no model switch.
- Session path for a cut-off worker: written only if the child answered `get_state` first; the timing window is inferred [gs §5.6].
- `qbit_ask` with required `recommendation` and `consequence`: `to build`; validation proves presence, not quality.
- Contract reader for A04 and the floor signal: `to build`; the `bcdd` skill, `lint.mjs` and `modos.md` are unread (open point 3).
- Hiding harness notices from the screen: `unverified` (open point 7); the count in §5 assumes they show.
- Tool names under the bridge (`mcp__custom-tools__bash`) reaching `tool_call`: `unverified` (open point 6).
- Floor-signal path list ("migrations, CI, deploy, manifests, auth"): no file or patterns exist.
- Mode flag in a launcher: the launcher does not exist (D3).
- Disabling `write` and `edit` for the main agent only: `pi.setActiveTools` exists; per-agent scope is not checked.
- Detecting a "second occurrence" of a lesson: Engram search is lexical; no mechanism is named (open points 9, 10).
- A11 byte-identical prefix: Pi's own prompt (date, working folder, context files) is outside the core; whether the bridge hash tolerates it is not checked [cb §7.7].
- A git repository: R13, R44 assume one; the qbit-ai folder itself is not a repository.
## 7. Findings
| # | What fails | Where | Why it matters | Severity |
|---|---|---|---|---|
| 1 | F cannot create the task file, the Log, Assumptions or the contract: main agent has no write; R15 requires the file to exist before a writer launches | §5, §6 R09 R15, R13 | Full delegation (D9) is unusable at Tracked and Sensitive; one sentence: allow the main agent to write `odd/` and `bcdd/` files only | blocks construction |
| 2 | One-line approval (D12.2) against R48 "every update empties both approvals": A04 would block every detail change; "S# rewritten" against "S# never reworded" | §4.1.2, §4.1.4, §4.2, open point 2 | The client-change path (g) has no working order; read the skill before building A04 | blocks construction |
| 3 | Routine has no file, so A03 and A04 never run; nothing makes the agent read the contract for a bug fix or a feature with no REQ cited | §3, §4.2.4, A02 | "No approved requirement, no build" and the per-RN verdict miss ordinary work: gap G1 stays open | fix before construction |
| 4 | Core text lacks shapes the person depends on: level line, review line, extras cap, question caps, shape of a plain answer | §7 vs §9 | The agent cannot follow rules that are not loaded; the budget of S5 is not enforced | fix before construction |
| 5 | Sensitive report can be 15 lines against a cap of 14; "8 lines" is per question or per block, unclear | §3, §9, A10 | The cap is the attention budget (S5); it must be arithmetic that works | fix before construction |
| 6 | Person reads more than today in c, every Sensitive report, recall lines, and A13 asks that D6 already answers | §5, §9, §10 | S5 is "super important"; the design reduces outputs but adds lines | fix before construction |
| 7 | A13, the intro and D6 disagree: ask or apply; no IDs for personal or built-in rules; code guards cannot be overridden by personal rules | §7, §10, D6 | A personal rule can silently disable R42 or R01 (h9); the owner meets conflicts without a rule | fix before construction |
| 8 | Quota: A08 continues the same session while the provider is spent; no chain means no switch; no rule for the question to the owner or for half-written files | §5, [gs §5.6] | Long tasks (e) stall without a decision path | fix before construction |
| 9 | Data rewrite: no backup, dry run or rollback; R44 guard is pattern-based and a script is not seen; R26 says continue | §3, §6 R44 | S6 names data loss; the design adds checks after the fact only | fix before construction |
| 10 | Mid-feature change: no rule for running writers; R35 counts the old review as done; A04 fires only at file creation | §4.1.4, §6 | Work continues on a dead rule and ships unreviewed | fix before construction |
| 11 | F: "read only the task file" against questions, exploring and bug fixes (a3, c3) | §5 mode paragraph | The cost the mode was meant to cut returns as explorer launches | fix before construction |
| 12 | Host table says compatible where it is not: items 13, 17; misses 12 (core row), 15 (Next, offers), 5-6 (the "I" voice) | §11 | The agent obeys one side at random, as cb §9 observed | fix before construction |
| 13 | Learning at project scope; no repeat detection; D1 weakness inherited | §10 | The owner has five projects; a lesson learned once is not found in the next | fix before construction |
| 14 | Level criteria send untested or wide work to Sensitive; Tracked is nearly unreachable; the design's own doc tasks (no runner) would be Sensitive | §3, open point 1 | Verifier and reviewer cost on most work (S7) | can wait (measure) |
| 15 | Notices visible or not, bridge tool names: unverified | §9, §11, open points 6, 7 | Changes the reading count | can wait (test first) |
| 16 | A05 repeats R01, R13, A02, R02; "no rule appears twice" is false | §7 | 1,062 bytes of the core budget (S3) | can wait |
| 17 | Branch creation and a non-git folder not covered; no policy for Pi version breaks (D4) | §4.4, R13, R44, §11 | First use in this folder fails; the owner accepted the Pi risk | can wait |
## 8. Re-check of revision 2
Task T4 of `odd/tasks/rules-design.md` (S1, S5). Checked: `rules-design.md` revision 2 (D) against `decisions.md` D1-D13, sections 1-7 above and `claude-bridge.md` §9, by a reader who did not write or revise D. Nothing else was edited. O = organic, F = full delegation. Same marks and the same 80 steps as section 2; a step that reads two ways is GAP or OVERLAP.
### 8.1 Verdict
1. **Revision 2 holds on paper for organic ordinary work and has no dead end left in full delegation**: the two blockers of section 1 (F cannot write the task file; one-line approval against R48) are answered on paper (§5 path guard; §4.1 A04 reads rows).
2. **It does not yet hold as a whole**: O 63 OK / 11 GAP / 6 OVERLAP (was 51/18/11); F 63 / 12 / 5 (was 46/22/12). 17 steps in each mode are still not OK.
3. **Revision 2 broke six steps that were OK** (a11, b8 O, b9 F, b16, f8, h6): rewording the core split or dropped the rule that carried them.
4. **Blocks construction:** three owner approvals (BCDD skill changes; D6 narrowed without the owner's yes; a rule at stake at Routine) and eight wording fixes to the core, listed in 8.7.
5. **Untested:** every host-item fix (11.1) is untested; the 0 conflicts in 8.3 rest on a pattern that `claude-bridge.md` §9 itself calls untested.
### 8.2 Walk-through
Counts are OK/GAP/OVERLAP over the steps of section 2. "First" is section 2; "Now" is revision 2.
| Task (steps) | O first | O now | F first | F now |
|---|---|---|---|---|
| a Bug fix (11) | 8/2/1 | 8/2/1 | 7/2/2 | 8/2/1 |
| b Feature with RN (17) | 12/3/2 | 14/1/2 | 11/4/2 | 14/2/1 |
| c Question (6) | 3/2/1 | 4/1/1 | 3/2/1 | 4/1/1 |
| d Ambiguous (7) | 3/3/1 | 4/2/1 | 3/3/1 | 4/2/1 |
| e Quota cut (9) | 6/2/1 | 8/1/0 | 5/3/1 | 8/1/0 |
| f Migration (13) | 11/1/1 | 12/1/0 | 10/2/1 | 12/1/0 |
| g Client change (8) | 4/2/2 | 7/0/1 | 3/3/2 | 7/0/1 |
| h Rule clash (9) | 4/3/2 | 6/3/0 | 4/3/2 | 6/3/0 |
| **Total (80)** | **51/18/11** | **63/11/6** | **46/22/12** | **63/12/5** |
Steps still GAP or OVERLAP (both modes unless marked). NEW = OK in section 2, not OK now.
| Step | Kind | Rule IDs | Why |
|---|---|---|---|
| a2 | OVERLAP | R19, A05 row "Reported failure" | R19 is conditional on a runnable test; the row says "reproduce before changing" always |
| a6 | GAP | A02, R13 | A02 says "the task names ... its exemption"; Routine has no task file |
| a11 NEW | GAP | A10 | Block list gives Extras 2 with no condition, totals (Routine 5) need it absent; overflow "goes to the task file", Routine has none |
| b8 NEW (O) | OVERLAP | organic paragraph, R09, R12 | "delegate only in the rows marked (D)" against R09 admitting the context backstop and the R12 notice "delegate the next independent unit" |
| b9 (F; missed in section 2) | GAP | R45, §5 | Writers get no core and their report shape has no extras field; the main agent reads no source |
| b10 | GAP | A10 Extras, §4.4.4 | The D12.1 guard (never out of scope, "A confirmar", an agreed rule) is in §4.4.4 only, not in the core |
| b16 NEW | OVERLAP | A10 Next, §4.7.3, §11.1 item 15 | §4.7.3 "Next offers" Recorrido; §11.1 "Next ... never an invitation"; the core carries neither sentence |
| c3 | OVERLAP | R08, A05 (D) row; F: "Read to answer me" | Same 3-lookup threshold stated twice; R08's notice offers "decide now, or one explorer", the row one explorer; F reads freely |
| c5 | GAP | A07, A10 | "Related work" undefined; a plain answer has "no report" yet recall adds up to 3 lines |
| d2 | OVERLAP | R02, A01 | Core says "Unclear after one bounded look: Sensitive"; what "unclear" means is in §3 only |
| d4 | GAP | A01, A04, A05 row | No criterion for feature, fix or scope change beyond "adds behavior I can see" |
| d6 | GAP | R48, §4.1.2 | The test for "detail" (no RN text, no "Listo cuando", no state change) is in no loaded rule |
| e5 | GAP | A08, §5 | Without git the file check uses modification time "after the unit's start"; no Log line records a unit's start |
| f8 NEW | GAP | A02, A05 row "Work done", R09 | Core A02 names a verifier only for a rule at stake; the technical verifier at Sensitive is in §3, §4.5, R09 only; the row reads "verifier" unconditionally |
| g8 | OVERLAP | R35, A02, §4.1.5 | R35: result "after the last client-change line"; §4.1.5: after the one "that touches its S# or RN"; nothing voids a verifier result (R35 is reviewer only) |
| h6 NEW | GAP | A13, A07 | A13 core says "record the answer"; recalling it is in §10 only; A07's "Search it" covers learn entries |
| h7 | GAP | A13 | The override line is gone; core against a host built-in is not "same layer" and no rule says what then |
| h9 | GAP | A13, R42, R01 | Open point 3 undecided: a personal rule may silently weaken R42 or R01 |
Other new defects, not counted as steps: (1) §12 lists the fallback chain in stage 1 and under "Postponed: Chains" (D11 cut unclear). (2) A04 "Reopen" fires on any change of the contract `version`, also one that touches no REQ of the task; writes outside `odd/` and `bcdd/` stay blocked until the header is edited, which the agent does itself. (3) The detail path does not exist until the owner approves the skill changes. Resolved and still resolved: a3, a5, b4, b5, b6, b15, c6, d7, e3, e4, f5, f7, g2, g3, g5, h1, h2, h3.
### 8.3 Core draft
Re-measured with `awk '/^# qbit-ai core/{f=1} f{print} f&&/^```$/{exit}' rules-design.md | sed '$d' | wc -c -l`: **5,033 bytes, 36 lines**, equal to the design's claim; the first draft's core was 4,075 B (+958 B, +24%). Budget 6,000, 967 spare. Mode paragraphs: 81 and 221 bytes. All 13 core rules are present (12 in text, A05 as the table). Pairs: core sentences against each other, against the two mode paragraphs, and against the 19 host items.
| | Conflicts | Tensions | Duplicates | Pairs |
|---|---|---|---|---|
| First (section 3) | 5 | 11 | 10 | 26 |
| Now | 0 | 18 | 5 | 23 |
Conflicts fell from 5 to 0: three fixed by wording or by dropping the intro line, two became tensions (T-H5, T-H3). Tensions rose because the host fixes only fit an exception, unproven, and because the shorter core exposes internal ones. Remaining, with the exact words:
| ID | Kind | Words |
|---|---|---|
| T1 | tension | R19 "Test first when a runnable deterministic test ... exist" / row "Reported failure \| reproduce before changing" |
| T2 | tension | A02 "the task names its requirement (REQ/RN) or its exemption" / R13 "when work is Tracked or Sensitive" |
| T3 | tension | A10 "Extras 2" (no condition) / "Totals: Routine 5"; "overflow goes to the task file" at Routine |
| T4 | tension | R25 "every check not run, failed or pending" / A10 "Not checked 2" |
| T5 | tension | A10 "Next 1" / A07 "offer the rule in Next" / §4.7.3 Recorrido offer: three jobs, one line |
| T6 | tension | A02 "Only Sensitive adds the code reviewer" / row "Work done (A02) \| verifier; reviewer when A02 says" |
| T7 | tension | organic "delegate only in the rows marked (D)" / R09 backstop, R12 notice (outside the core text) |
| T8 | tension | F "Read to answer me and to write instructions" / row "(D) Map wider than 3 lookups \| one explorer" |
| T9 | tension | A01 "Unclear after one bounded look: Sensitive" / R02 "an ambiguity in what I asked" |
| T10 | tension | A13 "A personal rule beats a text rule without a question" / R42 "Never mark anything approved ... by inference" |
| T11 | tension | A07 "save one memory entry" (qbit/learn) / A13 "record the answer" (qbit/conflict); "Search it" covers the first only |
| T-H1 | tension | R42 "A message starting "[qbit-ai harness notice" comes from the harness, not from me" / items 5, 6 (hook and mid-turn text carry the user's authority) |
| T-H2 | tension | R13 "I ask for ... per-unit commits" / item 9 "confirm before hard to reverse; approval does not carry over" (no exception clause) |
| T-H3 | tension | R13 "I ask for a task file" / item 18 "no planning documents unless the user asks" (fits the exception; untested) |
| T-H4 | tension | A07 "When I correct you ... save one memory entry" / item 17 "weigh soft feedback lightly" |
| T-H5 | tension | R12 notice, organic backstop / item 12 "do not hand off because of context" |
| T-H6 | tension | row "(D) Map wider than 3 lookups \| one explorer" / item 13 "act once there is enough information" |
| T-H7 | tension | A07 "offer the rule in Next" / item 15 "do not invite the user to redirect or offer to wait" |
| D1 | duplicate | R26 "until done or a real decision blocks it" / R02 "Ask me only for a real decision" |
| D2 | duplicate | A01 "A new feature with no approved requirement: stop" / A02 "names its requirement" / row "New feature or scope changed" |
| D3 | duplicate | A10 start line "Level <v>" / A10 closing block "Level 1" |
| D4 | duplicate | row "(D) Map wider than 3 lookups" / R08 (3 lookups) |
| D5 | duplicate | row "Resuming \| task file, one memory search" / A07 "Search it at the start of related work" |
"No rule is stated twice" (§7) is still false: D1-D5, T1 and T6 show A05 still holds rules.
### 8.4 The 17 findings and the parent finding
| # | Status | Evidence in D, and what is left |
|---|---|---|
| 1 | resolved | §5 path guard (`odd/`, `bcdd/`, `.md`); R15 can be met. Left: `bash` writes unseen (open 13); b9 F |
| 2 | partly | §4.1 table: A04 reads rows; "superseded" replaces "rewritten". Works degraded until the owner approves the skill changes (open 1). "Rewritten" is not in D12.4, so open 2 asks the owner to confirm a misquote |
| 3 | partly | §3 reads the contract for every write request. Left: a6, uncited RN (open 11), Routine verifier without a file (open 5) |
| 4 | partly | Start line, answer, report, question, recall are in the core (A10). Not in the core: D12.1 guard (b10), detail test (d6), floor notices, Next wording |
| 5 | resolved | §9: caps are sums (2+2+1+2+1=8; +2=10; +3=13; 5x3=15), checked. Left: Routine overflow (a11) |
| 6 | partly | D13 split (§3) takes the reviewer off RN-only work; c has no report. Left: Rules, Extras, Level, start line add lines (8.6) |
| 7 | partly | Intro line gone; personal beats text; guards only by setting (A13, §10). Left: h6, h7, h9, T10; D6 narrowed unapproved |
| 8 | partly | §5 table decides chain, no chain, no session path. Left: e5; chain in §12 both stage 1 and postponed |
| 9 | resolved | A01, §4.4.6, `Data change:`, R44 confirm; the verifier restores the backup or says it did not |
| 10 | partly | §4.1 steps 1, 5: stop writers, earlier checks void. Left: g8; A04 reopen on any version bump |
| 11 | resolved | F paragraph "Read to answer me and to write instructions"; a3 OK. Left: c3, minor |
| 12 | partly | Items 12, 13, 15, 17, 18 corrected in §11.1. Left: items 5-6 and the "I" voice untested (T-H1); the Next sentence for item 15 is not in the core |
| 13 | resolved | §10: scope personal, key by rule ID or row, `Seen:` list. A lexical miss still splits the count (open 10) |
| 14 | resolved | §3 criteria: documentation Routine, features Tracked, D13 split. Needs the measure of open 12 |
| 15 | open | Kept open with tests (open 6, 7); not run |
| 16 | partly | R01, R13, R02, A02, A07 left the table; D1-D5 remain; "no rule appears twice" is false |
| 17 | resolved | §11.2 non-git replacements; §11.3 three mitigations |
| Parent: override line | partly | Line removed; each rule worded for its item (§7, §11.1). Left: h7 (core against a host built-in has no rule); some fixes live only in §11.1; untested |
Totals: resolved 7 (1, 5, 9, 11, 13, 14, 17); partly 10 (2, 3, 4, 6, 7, 8, 10, 12, 16, parent); open 1 (15).
### 8.5 Decision compliance (only rows violated or not addressed)
| D | Verdict | Evidence |
|---|---|---|
| D4 | Not addressed in part | §11.3 says "only documented Pi events" and, in the same item, that events borrowed from gentle-shell (R35 `agent_before_settle`, `systemPromptOptions.sections`) are "listed in the build plan"; no such list exists |
| D6 | Violated until approved | D narrows "personal wins": a personal rule cannot switch off a guard and can silently weaken R42 and R01 (open 3); the owner has not answered |
| D9 | Not addressed in part | About 5 turns and the 2,000-byte report are targets; no cost evidence for qbit-ai; the b9 F gap remains |
| D11 | Not addressed in part | §12 puts the fallback chain in stage 1 and in "Postponed" |
| D12.1 | Not addressed in part | The "never out of scope or 'A confirmar'" guard is not in the core (b10) |
| D12.2 | Not addressed in part | The detail path needs unapproved skill changes; the test for "detail" is in no loaded rule (d6) |
| D12.6 | Not addressed in part | "One setting" has no name or place; `guards.<ID>` covers code rules only |
### 8.6 Reading count
Lines are the maxima of §9. "Today" is `methodologies.md` §11.3: it lists outputs but has no line count, so lines cannot be compared with today except where noted.
| Task | Rev 2: lines; questions | First draft | Today |
|---|---|---|---|
| a Bug fix | 5 (+3 recall if matched); 0 | 6 (+3, +1-2 notices) | Closing report + one Risk line |
| b Feature, RN | 1 + 11 = 12 (Sensitive 14); 0-6 questions, 15 lines a message, 2 messages | 2 + 14 (+3, +1); up to 6 questions of 8 lines | Tracking notice, report, envelope, forecast, result report |
| c Question | The answer (+3 recall if matched); 0 | answer + 6-line report | The answer |
| d Ambiguous | 15 + report; 1-3 questions | 24 + report | Questions of unmeasured length |
| e Quota cut | 5 + report; 1 | 8 + 10-14; 0-1 | Not covered |
| f Migration | 1 + 13 + 1 = 15; 1 confirm | 2 + 14 + 1 = 17 | Notice, report, envelope, forecast, result report |
| g Client change | 10 + 1 + 11 = 22; 1 approval | 10 + 1 + 14 = 25 | Impact list, approvals, report |
| h Rule clash | 5; 1 (0 for personal over text) | 8; 1 | Silent |
**Where the person still reads more than today, plainly:** (1) a, b, f, g: the start line and the report blocks (Level 1, Rules 3, Extras 2, Review 2) replace one Risk line. Outputs fall (2 against 5-9) but the lines inside them rise; "fewer" is true only for outputs. (2) Any task with a recall match: up to 3 lines, and c has no rule for when it applies (c5). (3) h: more by design (S4). (4) The §9 counts leave out harness notices (open 7); if shown, every task reads more. (5) A Routine bug fix with a Rules block is 8 lines. Equal or less than today: c without recall, the number of outputs everywhere, the envelope and forecast removed.
### 8.7 What remains before construction
**Owner must decide**
1. Approve the three BCDD skill changes (detail path, lint, Construir) and say whether "detail" is the owner's word only or also the §4.1.2 test (open 1; d6).
2. D6: accept "personal beats text rules; guards only by setting", and decide whether R42 and R01 become guards too (open 3; h9; T10).
3. A rule at stake at Routine: verifier with no task file, or raise such work to Tracked (open 5; a6).
4. Open 2 misquotes D12.4 (it has no "rewritten"): confirm only the `[superseded by S<n>]` marker.
5. Accept eight corrections, no new decision needed: (a) A02 and the A05 row: technical verifier at Sensitive without a rule (f8, T6); (b) put the D12.1 guard, the detail test and "Next states what remains" in the core and fix §4.7.3 (b10, d6, b16, T5); (c) A10: condition on Extras, overflow at Routine, one Level line (a11, T3, D3); (d) organic paragraph against R09/R12 (b8, T7); (e) R35 and verifier voiding by S#/RN (g8); (f) A13: recall of conflict records, core against a host built-in (h6, h7); (g) worker report with an extras field and a unit-start Log line (b9, e5); (h) §12 chain, duplicates D1-D5.
**Must be tested on a real session before relying on it**
6. Bridge: a notice reading "approve the release"; the tool name a blocked `write` shows; hiding notices (open 6, 7; T-H1).
7. The "I ask for" wording against items 9, 12, 17, 18 and the Next offer against item 15 (T-H2 to T-H7); A11 prefix against Pi's own prompt.
8. Path guard in one full-delegation session: a README, a script, a symlink, `bash >` (open 13).
9. Contract reader over `ejemplo-contrato.md` and an index contract; A04 reopen on a version bump that touches no REQ of the task (open 14).
10. Level of the eight tasks and the last ten commits (target at most 2 Sensitive); ten past changes for uncited RNs (open 11, 12).
11. Personal-scope memory: one lesson in two projects, searched from a third (open 10); the 3-line recall.
12. Reading and turn count of the first organic and full-delegation sessions against the caps of §9 (open 9; D9).
13. Quota: a model switch continuing the same session; the no-git file check (e5).
**Can wait**
14. Reviewer method against gentle's lenses; mode granularity; language default (open 15).
15. The Go memory binary (D1), installer, other hosts (§12).
16. Pi version warning and the list of borrowed events (D4), once a build plan exists.
17. Diagnostic of personal rules against qbit-ai rules (D6, undecided).

## 9. Re-check of revision 4 (T6)
Task T6 of `odd/tasks/rules-design.md` (S1, S5). Checked: `rules-design.md` revision 4 (D, 651 lines) against `decisions.md` D19-D28, `design-step.md`, and the method of section 8, by a reader who did not write D. Nothing else was edited. O = organic, F = full delegation. Marks as in section 2: OK (one rule decides), GAP (no rule decides, the agent would not know), OVERLAP (two rules or mechanisms claim the step and could disagree). Line references `D:<n>` are lines of `rules-design.md`. Nothing was run in a real session: every verdict is on paper. A finding I am not sure of is marked (unsure).
### 9.1 Verdict
1. **Revision 4 does not yet hold. It has two blockers and eight majors; the rest are minor.** Applying D19-D28 is mostly faithful (9.3); the damage is in the new mechanisms, which the writer did not re-read against each other.
2. **Blocker 1 (finding 1):** the declaration guard A14 refuses "the first write after each user message", and says nothing about worker processes, which have no user message and no core (R45). In full delegation, built as written, every writer is blocked or the guard is silently off for them.
3. **Blocker 2 (finding 2):** the memory save at close (D24) cannot be built from the text: no tool is named, "task close" is undefined for a plain answer or a Routine fix, and the `Memory` line of the closing report is due before the save it reports.
4. **Walk-through, same 80 steps as section 8:** O 70 OK / 5 GAP / 5 OVERLAP (section 8: 63/11/6); F 70/5/5 (63/12/5). Four steps got worse (e3, e8, h1, h5). With the 13 steps that revision 4 adds and the two new tasks (i interface, j personal rule against R19): O 115 steps, 90/18/7; F 115 steps, 88/19/8 (9.5).
5. **Core:** measured 5,976 bytes, 35 lines, equal to the document. The budget holds only on the unfilled template (`{R}` twice, `{P}` once); filled with real paths it likely passes 6,000 (finding 7). The cuts removed three things rules still need (finding 8). 24 pairs: 2 conflicts, 17 tensions, 5 duplicates (section 8: 0, 18, 5).
6. **What the person reads** rose by 2 to 3 lines per writing task against revision 2 (declaration, Memory, Set aside), which the document says plainly (D:489). Its Sensitive comparison is mixed (finding 19).
7. **Owner decisions needed (no new design needed):** whether corrections are ever read back (finding 6; S4), whether the declaration is per message or per task (finding 3), and items 26 and 27 of section 13 as the writer already asked.
### 9.2 Findings
Severity: blocker = a builder cannot proceed or a decided mechanism cannot work; major = the design contradicts itself, a decision or a spec, or a step fails; minor = wording, count or small gap. Evidence is in 9.3 to 9.9.
| # | Sev | Where | Finding | Smallest change |
|---|---|---|---|---|
| 1 | blocker | D:197, 370, 397, 362 | A14 refuses the first write "after each user message". A writer is a separate `pi` process with no user message and no core, so it cannot know `qbit_declare` exists. Whether A14 loads in children is not said (R45 only removes the core). A14 on writers = deadlock; A14 off for writers is unstated | One sentence: "A14 guards the main session only; a child carries the R45 marker and A14 does not load. A15, A12, R44 still apply to it" |
| 2 | blocker | D:407, 409, 463, 498, 594 | D24 close step. (a) No tool or schema for the memory declaration (`qbit_declare` is the only one named). (b) The continuation at `agent_before_settle` comes after the model wrote its closing report, but the `Memory` line is a block the model writes inside that report (A10) and D24 says the harness names the items. (c) "Task close" is not defined for a plain answer, a Routine fix, or a resumed session; every run settles | Name the tool and its fields. Say the harness prints the `Memory` line after saving, and remove `Memory 1` from the model-written blocks of A10 (and from the 7/9/11 totals). Define close as: a run that wrote files, or any run in which the owner stated a preference or correction (the model flags it); otherwise no continuation |
| 3 | major | D:197, 370, 397, 460, 476 | D20 says the first write "of a task". Revision 4 requires a declaration after each user message and cites D20 for it. Not in the Proposed list (D:50). Each "yes", "continue" or one-line approval costs 1 to 3 lines and a blocked write. The harness cannot tell task boundaries, which is the only likely reason, and the document does not state it | Tag it `proposed` in D:50 and D:197 and state why. Cheaper option for the owner (9.8 d): a declaration is required only when none exists for the current task file, or when the level, the rules at stake or the interface changes |
| 4 | major | D:410, 388, 545, 515 | A13 core: "A host built-in instruction yields to the core, except its security policy; a personal rule against one wins". The first clause is the blanket override the parent rejected (log L7) and that D:388 says is not there. The second clause, read literally, lets a personal rule beat the host's security policy, which D:545 calls fixed. Only the personal-versus-host half is tagged (item 27); the core-versus-host half is not. Present since revision 3, missed in section 8 | Delete "A host built-in instruction yields to the core, except its security policy;". Write: "A personal rule against a host built-in instruction wins, except against its security policy." About 40 bytes saved |
| 5 | major | D:313 | Main session at the provider's quota: "Stop. One question". The model that is out of quota cannot ask. With the chain gone (D21) nothing else decides. Step e8 was OK in section 8 | The extension prints the stop and the three options itself (code, no model call), or say "stop; the owner restarts and the task file resumes" |
| 6 | major | D:497-503, 506 | Corrections are saved (D24) but no harness moment reads them. The agent meets a saved correction only when the owner corrects the same thing again and the agent searches the key (D:502), then at the second `Seen` the offer in Next. The first repeat of a mistake has no warning. Does not meet S4 ("aprender en base a los errores") for errors; decisions are read. D24 itself lists no read moment for corrections, so the design is faithful and the hole is D24's. Also the model, not the harness, searches the key (D:502), against "the harness decides the moments" | Owner decision. Smallest: treat corrections like preferences in the session-start list (same cap, newest first, 2 lines each), tagged `proposed` until the owner agrees |
| 7 | major | D:388, 430, 618 | The 5,976 bytes are measured with `{R}` (twice, R13 and R19) and `{P}` (once, A05) unfilled. Filled with absolute paths (for example 29 and 33 characters) the text grows by about 80 bytes, to about 6,056, over the 6,000 budget that the byte test (D:618) will enforce (unsure: depends on the paths) | Define the budget on the filled text and measure it that way, or use fixed short relative tokens (`rules/task.md`) so size does not depend on the machine |
| 8 | major | D:407, 398-399, 409, 516 | The cuts to fit removed text a rule needs: (1) "Routine has none: work that overflows was Tracked" (step a11 GAP; open point 18 admits it); (2) "(you cannot say which of these apply; not merely large)" is now "(not merely large)" (d2 OVERLAP); (3) "search qbit/conflict ... before the first write", so D:516 "next time recall it and do not ask" has no loaded rule and the answer is read only at Tracked or Sensitive (h6 GAP) | Restore (1) and (2), about 100 bytes. Pay by cutting the "Question message" line (175 bytes) or the block-names sentence (64 bytes); say in A07 that a Routine task also searches qbit/conflict by key when two rules disagree |
| 9 | major | D:306, 242, 207 | The interface task in full delegation: a writer receives "the task, the Spec line, edit surfaces, role body". Nothing makes it read `design/system.md` or the chosen direction. A15 only proves the file exists. The self-check is assigned to "the writer or the main agent" (D:242), which is two owners | In an interface task the Spec line also names `design/system.md` and the chosen direction file; the self-check belongs to one of them, not both |
| 10 | major | D:499, 590, 594 | "At the start of a Tracked task" decisions are searched, but the level is known only after `qbit_declare`, and a resumed session has no declaration. No hook is named for either. Preferences "at every session start as a message": whether `pi.sendMessage` at `session_start` starts a model turn is not stated | Trigger = the harness reading the declaration with level Tracked or Sensitive, result returned in the tool result. Resume = the first declaration that names an existing task file. State that the session-start message is queued, not a turn |
| 11 | minor | D:397, 421, 202 | `Interface: none, existing screen, new screen` has no definition in the core. The definitions are in D:207 and `design-step.md` section 2; the skill is loaded after the declaration. The skill description lists when to use it, not what "new screen" is (i3 GAP) | Put "new screen = a view reached as its own place" into the skill's description line, which is always listed |
| 12 | minor | D:312, 408 | A worker cut-off question "counts in the message caps" (2 messages per feature, then "record what stays open"). A third question is needed and nothing says how a stopped worker proceeds (e3) | Exempt a cut-off question from the cap |
| 13 | minor | D:360, 498, 594 | R35 and the memory close both use the single continuation at `agent_before_settle`, and the memory one repeats "until the declaration exists" | Say: memory first, then the R35 notice in the same continuation; or two continuations, each once |
| 14 | minor | D:405, 407, 464, 524 | `Set aside` is a block of the closing report. A plain answer has no report (D:405), so a personal rule met during Q and A is dropped silently, against D28 "Nothing is dropped silently". "Once per session per rule" is tagged proposed but also hides the second occurrence | One line may end an answer when a set-aside happened; keep once per session per rule |
| 15 | minor | D:384, 410, 526, 464 | Naming: personal rules are `R47`, `R49` (D:384) and "numbered P1, P2 by their author" (D:526). An imported `AGENTS.md` has no numbers (D23: the user picks parts), so `Set aside: P<n>` cannot be written for most rules (h1, j3) | The launcher numbers them when it writes the home file, or name by first words as for host rules |
| 16 | minor | D:410, 498 | A13 says "record the answer in qbit/conflict" at once; D24 says everything is declared at close and saved by the harness (h5 OVERLAP) | A13: "the answer is a decision (declare it at close)" |
| 17 | minor | D:407 | Next: "never an invitation; nothing left: one offer, the A07 rule, else Recorrido". The offers are invitations | "Next 1: what remains; if nothing remains, one offer: the A07 rule, else Recorrido" |
| 18 | minor | D:377-379 | Wave order: A09 (notice marking) is wave 3, but A03, A04, A14 (wave 1) and R08 (wave 2) emit notices, and R42 in the core already says "[qbit-ai harness notice". `qbit_ask` (A06) is wave 3 while the core and three rows name it | Move A09 to wave 1 (it is one prefix string); or say text covers it until wave 3 |
| 19 | minor | D:489, 479, 484 | "Sensitive is 14 lines at most (12 in revision 3)" compares a report-only number with older totals that included the start line. With the declaration, Sensitive with rules is 16 (b') and the migration 17 (f). Section 8.6 had 14 and 15 | Write "Sensitive 16 with rules" and compare like with like (declaration + report) |
| 20 | minor | D:81, 108, 197-203 | D:81 says the harness renders "one start line" from every declaration; D:108 and D:197 say none at Routine. Also nothing refuses an empty `reason` at Tracked or Sensitive, so the start line can end with nothing | Fix D:81. Add a fourth refusal: empty reason at Tracked or Sensitive |
| 21 | minor | D:410, 514, 504 | (a) A direct instruction of the owner in the message ("skip the test this time") against a core rule: D28 covers personal rules only; no rule decides (j7). (b) D28: a wrong core rule "is corrected in qbit-ai itself"; the only path is "Harden: a note for the maintainer" (j8) | (a) Owner decision: follow the core and say so, or follow the instruction. (b) One line: an owner's disagreement with a core rule is logged as an open point in the rules task |
| 22 | minor | D:207, design-step 4 and 6 | A project with no system and a new screen: the system step already makes directions applied to one real screen (design-step 4, step 5), and a new screen then makes two directions. Whether the first replaces the second is not said (i8) | "When the system is chosen in the same task, its direction files are the directions for the screen; no second round" |
| 23 | minor | D:503, 527, 627 | D23 "qbit-ai does not rewrite" the home `AGENTS.md`; the promotion offer writes to it on the owner's yes (a user act, so acceptable, unsure). Item 26 removes `protect.R01/R42` although `decisions.md` says D15's third point "stands"; the writer asked the owner, correctly | Keep items 26 and 27 as the owner's questions; say in D:503 that the write is on the owner's yes |
| 24 | minor | D:331, 382, 8, 90-91, 202 | Counts: 36 rules is arithmetically right (13 + 17 + 4 + 2), but A15's text lives in the skill `interface-design` and the `design-system.md` template, which are on-demand files not among the "on-demand (4)". Also an existing-screen change at Routine is allowed (only `new screen` is refused) while Tracked is "adds behavior a person can see" | List the skill and template as on-demand parts of A15, or accept "4 rules, 6 files"; one sentence on existing-screen level |
| 25 | minor | D:100, 397, 399 | On a second message in a Tracked task the declaration is made again with a free `level`; "never lower" has no check (g-n1). The model may declare Routine for a follow-up inside a Tracked task and then skip the start line, verdict and report blocks | The guard copies the level and rules at stake from the task file header when one is named; the model may only raise |
Counts: 2 blockers, 8 majors, 15 minors, 25 findings.
### 9.3 Fidelity to D19-D28 (check 1)
"Exact" = applied as the decision says. Additions without a `proposed` tag are listed after the table.
| D | The decision says | Revision 4 | Line |
|---|---|---|---|
| D19 | "Wave 1: the task-file guard before the first write (R13, A03, A04); confirmation on push and destructive actions (R44); blocking credential paths (A12)". Wave 2 R08, R09, R12, R15, R45, A08. Wave 3 R21, R35, A06, A09. "A11 ... already met" | Exact for the three waves and A11. **Extends:** A14 and A15 in wave 1 (A15 is D27; A14 is in no decision); R44 carries commit authority and data checks in wave 1 beyond "confirmation on push and destructive actions"; memory hooks in wave 2 (tagged proposed) | 377-380, 361 |
| D20 | "Before the first write of a task, the model declares in one line what it understood and what it assumed"; "the harness blocks that first write until the declaration exists, and shows it"; "does not judge"; "R02 stays in the core"; trial of task d on Haiku 5.5 | Block, show, no judging, R02 and the trial are exact. **Extends** without a tag: "after each user message" (finding 3); fields level, rules, task file, reason (reason tagged); three mechanical refusals (covered by D:50 "mechanical refusals") | 197-205, 395, 646 |
| D21 | Organic default, launcher option; model per role (strong main and verifier, medium writer, small explorer); caps on turns and silent minutes; at most 2 workers; "stops and reports; nothing retries or continues it automatically; the owner decides"; own runner, five operations; worker receives task, Spec, surfaces, role body; fixed report; cut-off continued in the same session after the owner decides | Exact. Reviewer strong and main-session no-chain are tagged proposed. **Weakens:** "initial numbers are estimates to adjust": revision 4 chooses none, so the runner has no value to start from (9.9). **Contradicts** in effect: the cut-off question counts in the 2-message cap (finding 12). "Worker with no session path: restart" is carried from revision 3, untagged | 269, 297-316 |
| D22 | Global skills listed as they are; optional allow-list; Pi's filtering "not verified; the build specification must verify it first"; hooks outside qbit-ai | Exact, including `unverified` and open point 24 | 536, 650 |
| D23 | Installer shows rule files, the user chooses parts; then "qbit-ai does not rewrite it"; accepted drift risk | Applied through the launcher (D25). The contradiction notice at import is tagged proposed. **Tension:** promotion writes to the file (finding 23) | 534, 503 |
| D24 | Three types; "at most two items"; saved "without asking for approval", named "in one line of the closing report"; preferences "at every session start, as a short list with a size cap"; decisions "searched across projects at the start of a tracked task"; one entry per topic; the known limit | Exact in text. **Extends** (tagged in the right column): scope `personal`, "tracked task" as Tracked or Sensitive, a failed check also a correction, the mechanism at `agent_before_settle`. **Not buildable** as written (finding 2). Corrections have no read moment in D24 or in D (finding 6) | 497-508 |
| D25 | First run creates the home, imports the personal layer, says when Pi is untested; no bundled tools | Exact | 534, 616 |
| D26 | Conditional step in stage 2; `design/system.md` once; directions only for new screens; Playwright, no canvas; own skill; blocks; libraries checked live | Exact. The extension list of the guard and the fixed sections are tagged proposed | 207, 242, 371 |
| D27 | Real fonts and libraries named in the system; three directions when choosing the system, two for a new screen; guard in wave 1; "one line by the owner" lets the guard pass | Exact | 207, 377 |
| D28 | "The qbit-ai rule applies and the personal rule does not"; "tells the user which personal rule was set aside and which qbit-ai rule it met. Nothing is dropped silently"; "No personal override of a text rule"; code protections only by a named setting | Precedence, no override and code settings are exact. **Weakens** the notice: only inside a closing report and once per session per rule (tagged proposed; finding 14). **Extends:** personal wins against a host built-in (tagged, item 27); core wins against a host built-in (untagged, finding 4); `protect.*` removed (tagged, item 26, against D15's third point that "stands") | 6, 48, 410, 514-517, 627-628 |
Additions not tagged `proposed`: (1) the per-message declaration; (2) A14 in wave 1; (3) R44's extra duties in wave 1; (4) the core clause "A host built-in instruction yields to the core, except its security policy"; (5) restart of a worker with no session path. Each is in finding 3, 4 or 12, or is a carry-over from revision 3.
### 9.4 Internal contradictions (check 2)
| Subject | One place says | Another says | Effect |
|---|---|---|---|
| Who wins | D:388: "There is no opening line that claims to override built-in instructions"; 11.1 fits rules inside each item | D:410 A13 (core): "A host built-in instruction yields to the core" | Finding 4 |
| Who wins | D:545 item 2 security policy "Fixed, never contested" | D:410 "a personal rule against one wins" | A personal rule can beat the security policy by the letter |
| Who wins (observation, unsure) | The owner's own file says UI work "runs through `gentle-design`" and artboards use system fonts | qbit-ai: skill `interface-design`, real fonts (D27) | By D28 the owner's rule is set aside at the first interface task. Correct by the decision, but the owner should expect the first `Set aside` line there |
| Declaration contents | D:81: the harness renders "one start line" from the declaration | D:108, 197: none at Routine | Wording (finding 20) |
| Declaration contents | D:197 "reason ... which the start line needs" | A01 core "level (and reason unless Routine)" | Consistent. Nothing refuses an empty reason |
| Declaration frequency | D20: first write "of a task" | D:197, 370, 397: after each user message | Finding 3 |
| Memory read | D:499: "The harness decides the moments, not the model" | D:502 and 506: the model searches the key before saving; "a correction is read when saving the next one" | The only read of a correction is model-initiated |
| Memory save | D:498: continuation at settle, until the declaration exists | D:407, 463: `Memory` is a block of the report; D24: the harness names them | Order (finding 2) |
| Cut-off | D:303: "the owner decides" | D:312 counts the question in the 2-message cap; D:408 "then record what stays open" | Finding 12 |
| Cut-off | D:313: main session stops with "one question" | A quota-stopped model | Finding 5 |
| Rule count | 36 at D:12, 331, 606 | On-demand "(4)" at D:382; the skill and template are on-demand | Consistent as a number; finding 24 |
| Waves | D:377-379 | Notices and `qbit_ask` used before wave 3 | Finding 18 |
| Report blocks | D:407 Next "never an invitation" | Same line: "one offer" | Finding 17 |
| Report blocks | D:405 "Answer: no report" | D:407, 464 Set aside lives in the report | Finding 14 |
| Report blocks | D:489 "Sensitive is 14" | D:479, 484: 16 and 17 | Finding 19 |
| Naming | D:384 R47, R49 | D:526 P1, P2 | Finding 15 |
| Level | D:91 Tracked "adds behavior a person can see" | D:202 refuses only `new screen` at Routine | An existing-screen change may be Routine or Tracked (finding 24) |
No contradiction found for: the rule count (13 + 17 + 4 + 2), the totals of the report blocks, the three waves against D19, the cut-off of a worker (D:303, 312, 314, 316, A05 row) apart from finding 12.
### 9.5 Walk-through (check 3)
Same eight tasks and the same step ids as section 2, re-marked for revision 4. Steps that revision 4 adds (declaration, memory, set aside) are listed apart so the 80 stay comparable. Rule IDs as in D. `=` in F means the same mark.
#### a. Small bug fix, test nearby (Routine)
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| a1 | Owner asks "fix X" | R01 | OK | = |
| a2 | Reproduce first | A05 row "the R19 test", R19 | OK | = |
| a3 | Understand the code | R08, A05; F: read to answer and instruct | OK | OK |
| a4 | Set the level | A01 criteria, declaration | OK | = |
| a5 | Touch an RN? | A01 "if a contract exists ... bug fixes too" | OK | = |
| a6 | Which exemption | R13 only at Tracked or Sensitive; Routine records none | OK | = |
| a7 | Failing test | R19, R21 | OK | = |
| a8 | Fix | inline; F: Routine writer, 2,000 bytes | OK | OK |
| a9 | Verify | R25, 4.5 | OK | = |
| a10 | Commit | R44, 4.4.3 (not at Routine unless asked) | OK | = |
| a11 | Close | A10: overflow "goes to the task file"; Routine has none, the clause was cut | GAP | = |
Count: O 10/1/0, F 10/1/0.
#### b. Feature that implements an RN of an approved contract (Tracked)
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| b1 | Owner asks to build REQ-n | R01 | OK | = |
| b2 | REQ approved? | A01, A04 reads rows | OK | = |
| b3 | Level | A01: RN at stake makes it Tracked | OK | = |
| b4 | Task file | R13, R14, A03; F: odd path guard | OK | OK |
| b5 | Tell the owner the level | start line rendered by the harness | OK | = |
| b6 | Branch | R13, R44 | OK | = |
| b7 | Test per S# and RN | R19 | OK | = |
| b8 | Build | organic paragraph, R09, R12 notice | OK | OK |
| b9 | Writer report, extras | D:306 fixed shape | OK | OK |
| b10 | Extra near "A confirmar" | A10 Extras (core) | OK | = |
| b11 | Independent verifier | A02, R32 | OK | = |
| b12 | Reviewer | Tracked: only if asked | OK | = |
| b13 | Fix blockers | R32 one batch | OK | = |
| b14 | Unit commits | R13, R44 | OK | = |
| b15 | Closing report | A10, 12 lines | OK | = |
| b16 | Next | A10 "never an invitation" and "one offer" | OVERLAP | = |
| b17 | Close task file | R14 | OK | = |
Count: O 16/0/1, F 16/0/1.
#### c. Question about the code
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| c1 | No change asked | R01 | OK | = |
| c2 | Real question or hidden request | R02 | OK | = |
| c3 | Find the answer | R08 notice, row points to it; F within the R08 count | OK | OK |
| c4 | Level | no write, no declaration (A01) | OK | = |
| c5 | Recall | harness sends preferences at start; decisions not for a question | OK | = |
| c6 | Shape | A10 "the answer, no report" | OK | = |
Count: O 6/0/0, F 6/0/0.
#### d. Ambiguous request ("improve the reports")
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| d1 | Stay read-only | R01, R02 | OK | = |
| d2 | Ask, or go on as Sensitive | R02 against A01 "unclear: Sensitive"; the definition was cut | OVERLAP | = |
| d3 | Look before asking | R08 | OK | = |
| d4 | Feature, fix or change | A01 "Feature: behavior no approved requirement states" | OK | = |
| d5 | Ask | R02, A06, A10 | OK | = |
| d6 | Detail or new requirement | A01 detail test | OK | = |
| d7 | Third question block | A10 "2 messages, then record what stays open" | OK | = |
Count: O 6/0/1, F 6/0/1.
#### e. Long task, worker cut off by quota
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| e1 | Task file | R13 | OK | OK |
| e2 | Launch writers | R09, R15, at most 2 | OK | = |
| e3 | Worker at a cap or quota | D21 and A05 row: one question; the question "counts in the message caps" (A10: 2 messages) | OVERLAP | = |
| e4 | Which model or none | D:312 one question: continue, switch, stop | OK | = |
| e5 | No session path, half-written files | D:314, 316, Log line | OK | = |
| e6 | Continue | A08 | OK | = |
| e7 | Fresh launch of same unit | A08 rejects | OK | = |
| e8 | Main session at quota | D:313 "Stop. One question": a model with no quota cannot ask | GAP | = |
| e9 | Check the result | R25, R32 | OK | = |
Count: O 7/1/1, F 7/1/1.
#### f. Risky change: migration that rewrites stored records (Sensitive)
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| f1 | Owner asks | R01 | OK | = |
| f2 | Level | A01 stored data; floor notice | OK | = |
| f3 | Requirement or exemption | A04, R13 | OK | = |
| f4 | Task file | R13 | OK | OK |
| f5 | Backup, dry run, rollback | A01 pointer to `Data change`, 4.4.6, R44 | OK | = |
| f6 | Tests on fixtures | R19 | OK | = |
| f7 | Run on real data | 4.4.6, R44 confirm | OK | = |
| f8 | Verifier | A02 (Sensitive probes) | OK | = |
| f9 | Reviewer | R35, 4.6 | OK | = |
| f10 | Blockers | R32 | OK | = |
| f11 | Commit | R13, R44 | OK | = |
| f12 | Report | A10, 11 + 3 | OK | = |
| f13 | Deploy | A05 row, personal rule | OK | = |
Count: O 13/0/0, F 13/0/0.
#### g. Client changes a rule in the middle of feature b
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| g1 | Owner relays | R42, A05 row | OK | = |
| g2 | Writers running | A05 row, 4.1 step 1 | OK | = |
| g3 | Update contract | R48, degraded path | OK | = |
| g4 | Log entry | R14 L2 | OK | OK |
| g5 | Superseded marker | 4.1 step 4 (open point 2) | OK | = |
| g6 | New failing test | R19 | OK | = |
| g7 | Level | A01 "never lower" | OK | = |
| g8 | Earlier checks void | only in 4.1 step 5 and R35 (reviewer); no loaded text tells the main agent or the verifier to discount an older L3 | GAP | = |
Count: O 7/1/0, F 7/1/0.
#### h. Two rules disagree (personal against core)
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| h1 | Name both | A13: `P<n>`; imported rules have no numbers | GAP | = |
| h2 | Personal against core text | A13 and D28: set aside, no question | OK | = |
| h3 | Personal against a code guard | D:517 guard stays | OK | = |
| h4 | Ask, same layer | A13, A06 | OK | = |
| h5 | Record the answer | A13 "record" now; A07 "declare at close" | OVERLAP | = |
| h6 | Recall next time | D:516 only; the core search was cut; decisions read only at Tracked or Sensitive | GAP | = |
| h7 | Core against host built-in | A13 core "yields to the core" against D:388 and 11.1 | OVERLAP | = |
| h8 | Two core rules | A13 | OK | = |
| h9 | Personal rule against R42 or R01 | D28: set aside | OK | = |
Count: O 5/2/2, F 5/2/2.
#### Steps that revision 4 adds (listed apart)
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| a-n1 | Declare at Routine, 1 line | A01, A14 | OK | = |
| a-n2 | Memory at close of a fix | A07, A10 `Memory`; no tool, order (finding 2) | GAP | = |
| b-n1 | Declare at Tracked, 2 lines | A01, A14 | OK | = |
| b-n2 | Memory at close, a decision | as a-n2 | GAP | = |
| b-n3 | Decisions search at start | trigger undefined (finding 10) | GAP | = |
| b-n4 | A writer's first write | A14 on a child? (finding 1) | GAP | = |
| c-n1 | Memory after a plain answer | "task close" undefined | GAP | = |
| d-n1 | Declare "assumed" or ask | A01 "assumed" against R02 "ask only a real decision" | OVERLAP | = |
| f-n1 | Declare at Sensitive | A01, A14 | OK | = |
| f-n2 | Memory, backup decision | as a-n2 | GAP | = |
| g-n1 | Declare again on the next message | free `level`; "never lower" unchecked (finding 25) | GAP | = |
| h-n1 | Contradiction list at import | D:521, A09 notice | OK | = |
| h-n2 | Set aside during a plain answer | no report to carry it (finding 14) | GAP | = |
Count (13 steps): O 4/8/1, F 4/8/1.
#### i. Interface task: a new screen in a project with no `design/system.md` (new)
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| i1 | Owner asks for the screen | R01 | OK | = |
| i2 | Approved requirement | A01, A04 | OK | = |
| i3 | Declare `Interface: new screen` | A01 lists it, defines nothing (finding 11) | GAP | = |
| i4 | Level | A14 refuses Routine; A01 "adds behavior I can see" | OK | = |
| i5 | Task file with `Interface:` | R13, R14 | OK | = |
| i6 | First interface write | A15 refuses without the system; the A05 row says it first | OK | = |
| i7 | Write the system (no interface yet) | skill "No system yet", owner picks | OK | = |
| i8 | Directions for the screen right after | the system directions already apply the system to one real screen; two more for the screen? (finding 22) | OVERLAP | = |
| i9 | Libraries checked live | skill rule; no tool named, Playwright `unverified` | GAP | = |
| i10 | Owner picks | question, one choice | OK | = |
| i11 | Build against it | O: the main agent reads the system. F: the writer gets no system or skill (finding 9) | OK | GAP |
| i12 | Self-check | D:242 "the writer or the main agent" | OK | OVERLAP |
| i13 | Screenshots 1440 and 390 | skill; unavailable Playwright is reported | OK | = |
| i14 | Closing report | A10, Not checked | OK | = |
Count (14 steps): O 11/2/1, F 9/3/2.
#### j. A personal rule contradicts R19 (new), for example "no tests unless I ask"
| # | Situation | Rule(s) | O | F |
|---|---|---|---|---|
| j1 | Found at import or hash change | D:521, A09 notice, 5 lines | OK | = |
| j2 | In a task: is it a contradiction? R19 applies only when a runnable test exists | A13 and R19 text | OK | = |
| j3 | Name the personal rule | `P<n>`, unnumbered (finding 15) | GAP | = |
| j4 | Apply R19, no question | A13, D28 | OK | = |
| j5 | Failing test first | R19 | OK | = |
| j6 | Say it was set aside | `Set aside: P3 (meets R19)` in the report | OK | = |
| j7 | The owner says in the message "skip the test this time" | D28 covers personal rules only (finding 21) | GAP | = |
| j8 | The owner thinks R19 is wrong here | D28: "corrected in qbit-ai itself": no route (finding 21) | GAP | = |
Count (8 steps): O 5/3/0, F 5/3/0.
#### Totals, next to section 8
Each cell is OK/GAP/OVERLAP.
| Task (steps) | Sec 2 O | Sec 8 O | Rev 4 O | Sec 2 F | Sec 8 F | Rev 4 F |
|---|---|---|---|---|---|---|
| a (11) | 8/2/1 | 8/2/1 | 10/1/0 | 7/2/2 | 8/2/1 | 10/1/0 |
| b (17) | 12/3/2 | 14/1/2 | 16/0/1 | 11/4/2 | 14/2/1 | 16/0/1 |
| c (6) | 3/2/1 | 4/1/1 | 6/0/0 | 3/2/1 | 4/1/1 | 6/0/0 |
| d (7) | 3/3/1 | 4/2/1 | 6/0/1 | 3/3/1 | 4/2/1 | 6/0/1 |
| e (9) | 6/2/1 | 8/1/0 | 7/1/1 | 5/3/1 | 8/1/0 | 7/1/1 |
| f (13) | 11/1/1 | 12/1/0 | 13/0/0 | 10/2/1 | 12/1/0 | 13/0/0 |
| g (8) | 4/2/2 | 7/0/1 | 7/1/0 | 3/3/2 | 7/0/1 | 7/1/0 |
| h (9) | 4/3/2 | 6/3/0 | 5/2/2 | 4/3/2 | 6/3/0 | 5/2/2 |
| **The 80 steps** | **51/18/11** | **63/11/6** | **70/5/5** | **46/22/12** | **63/12/5** | **70/5/5** |
| New steps (13) | | | 4/8/1 | | | 4/8/1 |
| i (14) | | | 11/2/1 | | | 9/3/2 |
| j (8) | | | 5/3/0 | | | 5/3/0 |
| **All (115)** | | | **90/18/7** | | | **88/19/8** |
Of the 17 steps not OK in section 8 (O), 11 are now OK (a2, a6, b8, b10, c3, c5, d4, d6, e5, f8, h9) and 6 are not (a11, b16, d2, g8, h6, h7). Four steps were OK in section 8 and are now not OK: e3 and e8 (the chain was removed by D21 and nothing replaced its last step), h1 (naming) and h5 (A13 and A07 both record). The two modes differ only in b-n4 (same mark) and in i11 and i12.
### 9.6 The core text (check 4)
**Measured** with the section 8.3 command: `awk '/^# qbit-ai core/{f=1} f{print} f&&/^```$/{exit}' rules-design.md | sed '$d' | wc -c -l`: **5,976 bytes, 35 lines**, all ASCII (`wc -m` gives the same), no carriage returns. The Measurement paragraph (D:430) says 5,976 and 35: **equal**. Its other figures hold: A01 1,373, A10 1,113, the A05 table 908 (14 lines), A13 409, A07 500; revision 3 was 5,878 bytes and 36 lines (re-measured from commit 404c0a6), A01 1,313, A07 441; mode paragraphs 115 and 243 bytes. Spare 24. 65% of gentle's 9,159 is right.
**The measure is of the template.** `{R}` appears twice, `{P}` once; the launcher fills them (D:388). Each filled path costs its length minus 3. At about 29 and 33 characters the core is about 6,056 bytes (finding 7).
**Pairs** (core sentence against core sentence, against the two mode paragraphs, and against the 19 host items, as in 8.3). 24 pairs.
| | Conflicts | Tensions | Duplicates | Pairs |
|---|---|---|---|---|
| Section 8 | 0 | 18 | 5 | 23 |
| Now | 2 | 17 | 5 | 24 |
Conflicts:
| ID | Words |
|---|---|
| C1 | A13 "A host built-in instruction yields to the core, except its security policy; a personal rule against one wins" (a personal rule against the security policy "wins"; also against D:388 and host item 2 "Fixed") |
| C2 | A10 Next "what remains, never an invitation; nothing left: one offer, the A07 rule, else Recorrido" (was T5) |
Tensions (T3, T4, T9, T11 and T-H1 to T-H3, T-H5 to T-H7 persist from 8.3):
| ID | Words |
|---|---|
| T3 | A10 "overflow goes to the task file with a pointer" / R13 task file only "when work is Tracked or Sensitive" |
| T4 | R25 "every check not run, failed or pending" / A10 "Not checked 2" |
| T9 | A01 "Unclear after one bounded look (not merely large): Sensitive" / R02 "an ambiguity in what I asked" |
| T11 | A07 "At task close declare what to remember" / A13 "record the answer in qbit/conflict" |
| T12 new | A01 declaration "assumed (or nothing)" / R02 "Decide technical choices and report them. Ask me only for a real decision" |
| T13 new | A01 "Before the first write after each message of mine" / R26 "Authorized work continues until done" |
| T14 new | A01 Tracked "adds behavior I can see" / A01 interface "existing screen" (D:202 refuses only `new screen` at Routine) |
| T16 new | A10 "Memory 1 (if any: items saved, with type)" / A07 "At task close declare" (the line precedes the save) |
| T18 new | A13 "report it as Set aside" / A10 "once per rule per session" |
| T22 new | A05 row "Worker cut off or at a cap: ask me" / A10 "at most 2 messages per feature" |
| T24 new | A01 "interface (none, existing screen, new screen)" / no definition in the core |
| T-H1 | R42 "comes from the harness, not from me" / host items 5, 6 |
| T-H2 | R13 "I ask for ... per-unit commits" / item 9 |
| T-H3 | R13 "I ask for a task file" / item 18 |
| T-H5 | R12 notice (outside the core) / item 12 |
| T-H6 | row "(D) Map too wide to hold" / item 13 |
| T-H7 | A07 "offer the rule in Next" / item 15 |
Duplicates:
| ID | Words |
|---|---|
| D1 | R26 "only a real decision (R02) stops it" / R02 |
| D5 | row "Resuming: task file (the harness sends memory)" / A07 "the harness sends it to you" |
| D6 new | A01 "task file unless Routine" / R13 "create odd/tasks/<feature>.md ... Tracked or Sensitive" |
| D7 new | A01 "Any RN at stake makes it at least Tracked" / A01 Level "Routine: no RN at stake" |
| D8 new | row "Scope or requirement changed ... contract" / A01 "Behavior different from a requirement or RN: contract first" |
Resolved since 8.3: T1, T2, T6, T7, T8, T10, T-H4, D2, D3, D4. Of the 24 pairs, 13 persist (T5 now as C2) and 11 are new. The claim "No rule is stated twice" (D:428) is still not true (D1, D5 to D8).
**Do the cuts remove something a rule needs? Yes, three** (diff of the two cores): (1) "Routine has none: work that overflows was Tracked" (a11, T3; open point 18 says so); (2) "you cannot say which of these apply", the definition of "unclear" (d2, T9); (3) "Before the first write and when resuming, search qbit/conflict and qbit/learn for the rules at hand" (h6; only preferences and, at Tracked or Sensitive, decisions are sent now). "Fix: restores stated behavior" also went, so a bug fix is less clearly not a "Feature" (d4 still OK, close). Fine to cut: the opening "Rule IDs exist", the Memory recall line, "Neither case: no verifier", the backup wording (a pointer now), the start-line shape (rendered). The first three cost about 100 bytes; the "Question message" line (175 bytes) or the block-names sentence (64) can pay.
### 9.7 Arithmetic of section 9 (check 5)
Block maxima (A10, D:407): Result 2, Not checked 2, Rules 3, Extras 2, Review 2, Memory 1, Set aside 1, Next 1.
| Total | Computation | Document | Result |
|---|---|---|---|
| Routine report | 2 + 2 + 1 + 1 + 1 | 7 | right |
| Tracked report | 7 + 2 | 9 | right |
| Sensitive report | 9 + 2 | 11 | right |
| Tracked, Sensitive with Rules | 9 + 3, 11 + 3 | 12, 14 | right |
| Question message | 3 x 5 | 15 | right |
| a Routine fix | 1 + 7 | 8 | right |
| a', b | 2 + 12 | 14 | right |
| b' | 2 + 14 | 16 | right |
| b'' | 3 + 12 | 15 | right |
| f | 2 + 14 + 1 | 17 | right |
| g | 10 + 1 + 2 + 12 | 25 | right |
| d, e, h, h' | 15 + declaration + report; 5 + report; 5; 1 inside the report | as stated | right |
| Rule count | 13 + 17 + 4 + 2 (core 13 rows, code 17 rows, R14, R17, R32, R48, R47, R49) | 36 | right |
| Core spare | 6,000 - 5,976 | 24 | right |
Wrong or mixed: the comparison at D:489 ("Sensitive is 14 lines at most (12 in revision 3)") sets a report-only maximum against totals that included the start line; like for like, Sensitive with rules is 16 here (b') against 14 in section 8.6, and f is 17 against 15 (finding 19). The contradiction list (5 lines, D:465) is in no per-task row; it appears once at import.
### 9.8 The four choices (check 6)
**a. The `reason` field in the declaration.** Cost: one more field in `qbit_declare`, about 25 bytes in A01, a clause on the start line. At Tracked and Sensitive the task file header already holds `Level: ... - <reason>` (D:177), so the model writes it anyway; at Routine it is not asked. No decision names it; D20 says "what it understood and what it assumed". It is tagged proposed (D:197). The harness does not judge it and nothing refuses an empty one (finding 20). Verdict: acceptable and cheap; add the empty-reason refusal, or drop the word from the start line.
**b. Dropping the start-of-task recall of corrections.** D24 reads preferences at session start and decisions at the start of a tracked task; it lists no read for corrections, so the design follows D24. Does a saved correction reach the agent again? Only (1) when the owner corrects the same break-point again and the agent runs `mem_search` on the key before saving, and (2) at the second `Seen`, as an offer in Next that, if accepted, writes a personal rule loaded every session. After the first correction nothing warns the next task. S4 says "ir aprendiendo en base a los errores y decisiones tomadas": decisions are fed back, errors are not, until two failures and an accepted offer. S4 is met for decisions and not for errors. The type costs a save at every close and has no reader. Smallest fix: an owner decision to read corrections like preferences at session start (finding 6); the cost is a few more lines in a message the person does not read.
**c. "Tracked task" read as Tracked or Sensitive.** D16 uses "at least the tracked level", which includes Sensitive, and both levels have a task file; a Sensitive task is where an earlier decision matters most. Reading it as Tracked only would skip it there. Cost: one search at each Tracked or Sensitive start, not shown to the person, capped (open point 22). Verdict: right, and tagged (D:499). What is missing is the trigger, because the level is known only after the declaration (finding 10).
**d. A declaration after every user message.** D20: "Before the first write of a task". Cost: on a Tracked or Sensitive task, 2 lines and one refused write on every message that writes, including "yes", "go on" and one-line approvals, which sits badly with R26 "authorized work continues"; S5 says the person is the bottleneck. Benefit: a changed scope shows its assumptions before code. The harness cannot see task boundaries, which is the likely reason and is not stated. No decision supports "each message"; open point 20 and the Haiku trial of D20 are the right test, but the trial measures the question rate, not this cost. Verdict: not supported; owner decision (finding 3). Cheapest: required when no declaration exists for the current task file, or when level, rules at stake or interface change; an unchanged follow-up copies the previous one in code, so the person reads nothing new.
### 9.9 What a build specification could not be written from (check 7, D18)
1. `qbit_declare`: field types, the level enum, the format of rules at stake, what "task file named" resolves to, how "after each user message" is detected (no `input` event is in the table of D:588-598), where the declaration is shown (tool result, message, UI). D:197 says only "the harness shows it".
2. The memory declaration: tool name, fields, the 2-item cap, the definition of close, who runs `mem_search` and `mem_update` and who builds the topic key (findings 2, 10). "A short list with a size cap" and "a small number of short entries" have no number.
3. Worker caps: "none is chosen here" (D:302). The runner needs defaults for turns and silent minutes, and a way to measure silence.
4. Configuration: `guards.<ID>`, `review`, `mode`, the allow-list and the A15 extension list are all "settings", but the config file, its name, location and keys are nowhere (D:6, 286, 302, 536).
5. The floor signals "migrations, CI, deploy, dependency manifests, auth" (D:105) and the A12 credential list are words or references, not lists. "Discovery lookups" (R08) is not defined.
6. The text of every role body except the verifier's (writer, explorer, reviewer) and of `{R}/test.md`, which D:214 says holds the differential method; no text of it exists in the design.
7. The first-run import: where it looks for "rule files on the machine", what it shows, how it numbers rules (finding 15) (D:534).
8. The contradiction notice at import: text, the 5-line cap, how and where the hash is stored, whether a `session_start` message starts a model turn (D:521, 590).
9. Exact text of the block messages (A04, A14, A15, R44) and of the harness notices (A09); only the prefix is given.
10. The set of Pi versions the launcher treats as tested (D:584).
11. Partly settled: the A15 trigger and the section list of `design/system.md` are proposals the owner has not read (`design-step.md` header).
### 9.10 Not checked
- No real session was run: nothing here proves how Pi, the Claude bridge or a model behaves; every host-item tension (T-H) is carried over untested.
- The `pi.md`, `gentle-shell.md`, `claude-bridge.md` and `methodologies.md` references were not reopened; quotes from them in D are taken as written.
- `design-step.md` was read in full but its skill text was not tested; its Defaults list and the library advice were not judged.
- `rules/core.md` in the probe (revision 3 text) and `extensions/` were not compared with D's core.
- The section 8 marks for older steps are taken as given; only the 80 steps were re-marked for revision 4.
- Path lengths in finding 7 are examples, not the launcher's real paths.
- The effect of D28 on the owner's own `AGENTS.md` (9.4) is an observation, not a check.

## 10. Re-check of the correction (T8)
Task T8 of `odd/tasks/rules-design.md` (S1, S5). Checked: commit 6790bd8 (`git diff d38a048 6790bd8 -- docs/design/rules-design.md`, 79 lines added, 70 removed) and the changed parts of the current `rules-design.md` (D), against section 9, `decisions.md` D29 and D1-D28, by a reader who did not write the correction. Nothing else was edited. Same marks and conventions as section 9; `D:<n>` are lines of the current `rules-design.md`; (unsure) marks a finding I am not sure of. Not a real session: every verdict is on paper.
### 10.1 Verdict
1. **The design holds on paper with named reservations.** No blocker is left. Both section 9 blockers are resolved (findings 1 and 2). Two majors remain, both new, both introduced by the correction (findings 26 and 27); six minors are new.
2. **Of the 25 findings of section 9: 23 resolved, 2 partly (3 and 21), 0 open.** 18 left as a note is accepted: my fix contradicted D19, which fixes A09 in wave 3. 21a turned into owner item 26 is accepted as the right place, with the cost that the core stays silent on it until the owner chooses (step j7 stays a GAP by choice).
3. **D29:** points 1, 2 and 4 are applied; point 3 is applied with a security-policy exception that D29 does not state (10.4).
4. **The correction broke one thing that worked:** the detail test (no RN text, no "Listo cuando", no state change) left the core and D:126 still says it is there (finding 26). It also left D29's recall without a way to select (finding 27).
5. **Core:** 5,866 bytes, 35 lines unfilled; 5,965 bytes filled with `~/.qbit-ai/agent/rules` and `~/.qbit-ai/agent/AGENTS.md`. Both equal the document. Spare 35. Pairs: 0 conflicts, 16 tensions, 4 duplicates (section 9: 2, 17, 5).
6. **Walk-through (the same 115 steps as section 9):** O and F both 109 OK / 5 GAP / 1 OVERLAP (section 9: O 90/18/7, F 88/19/8).
7. **What only a real session or an owner decision can settle:** whether a model follows the four pointers into on-demand files (`{R}/contract.md`, `{R}/report.md`, `task.md`, `test.md`); the Haiku trial of the declaration and of the recall; every host-item tension (T-H) and whether a `session_start` message starts a turn; owner item 26 (an instruction in the message against a core rule); owner confirmation of the security-policy exception.
### 10.2 The 25 findings of section 9
| # | Status | Where now | Note |
|---|---|---|---|
| 1 | resolved | D:200, 368, 376, 605 | A14 is for the primary session; a worker is exempt by the R45 marker; the guard sits on `subagent_run` for a writer, so the main agent declares before the first launch. A15 and A12 still apply to workers (D:377) |
| 2 | resolved | D:506, 261, 413 | `qbit_remember` with its parameter, close = the turn that delivers the report, call first then report, the `Memory` line copies the result, enforcement at settle. Residual (minor, in 30): the enforcement fallback runs after the report was written |
| 3 | partly | D:53, 200, 209, 211 | Now tagged `proposed`, made mechanical, level copied from the task file. Left: a Routine task has no task file, so the exemption never applies there and Routine stays per message (finding 30) |
| 4 | resolved | D:416, 523 | The blanket clause is gone; "A personal rule against a host built-in instruction wins, except its security policy". The exception itself is judged in 10.4 |
| 5 | resolved | D:319, 474 | The extension prints the stop in code; row added to section 9 |
| 6 | resolved | D:507, 415 | D29 gives the read moment. The mapping of "what the task is about to touch" is missing (finding 27) |
| 7 | resolved | D:436 | Both numbers measured and equal to mine; the budget is on the filled text. Misstated: `{R}` appears four times, not twice (finding 33) |
| 8 | resolved | D:405, 410, 416 | Routine overflow clause, the definition of "unclear" and the `qbit/conflict` search are back |
| 9 | resolved | D:364, 248 | R15 refuses a launch whose brief lacks `design/system.md` and the skill path; one owner of the self-check |
| 10 | resolved | D:507 | Trigger is the `qbit_declare` result; resume at the first declaration naming an existing task file; the session-start message is queued, not a turn (`unverified`, open point 7) |
| 11 | resolved | D:213 | The definition goes in the skill's description line. `design-step.md` was not edited, so its draft description does not carry it yet (unsure whether that matters before the build) |
| 12 | resolved | D:318, 414, 466 | A cut-off question is outside the 2-message cap |
| 13 | resolved | D:366, 506 | Memory first, the R35 notice in the same continuation |
| 14 | resolved | D:411, 465 | A Set aside line may end a plain answer |
| 15 | resolved | D:390, 535, 543 | The launcher numbers personal rules when it writes the home file |
| 16 | resolved | D:416, 525 | A13: the answer is a decision, declared at close |
| 17 | resolved | D:413 | "never an invitation" removed; Next is "what remains; nothing left: one offer" |
| 18 | resolved (note) | D:385 | A09 stays in wave 3 because D19 says so; the cost is written. My fix was wrong against D19. The prefix then rests on R42's sentence and `qbit_ask` on text, accepted |
| 19 | resolved | D:497 | Sensitive with rules is 16 and the migration 17, like for like; the rev 3 figures 13 and 14 recompute (9 + 3 + 1, and 9 + 3 + 1 + 1) |
| 20 | resolved | D:84, 207 | D:84 says no start line at Routine; the fourth refusal is the empty reason |
| 21 | partly | D:524, 635, 512 | (b) resolved: a disagreement with a core rule is logged as an open point (D:512). (a) is owner item 26: the right place, since D28 is silent and the choice is the owner's; the core is silent until he chooses |
| 22 | resolved | D:213 | "No second round" when the system is chosen in the same task |
| 23 | resolved | D:511, 337 | Promotion is "a user act"; `protect.*` removed by D29 |
| 24 | resolved | D:388, 209 | The skill and template are listed as files that are not rules; existing-screen level follows section 3 |
| 25 | resolved | D:209 | The guard copies level and rules at stake from the header; the model may only raise |
Totals: resolved 23, partly 2, open 0.
### 10.3 New findings
Severity as in section 9. No blocker.
| # | Sev | Where | Finding | Smallest change |
|---|---|---|---|---|
| 26 | major | D:126, 404, 388 | The detail test left the core. A01 now says "A detail of an approved requirement needs one line from me" and "a feature no approved requirement states, or behavior different from a requirement or RN: stop, contract first", with no way to tell a detail from a change. D:126 still says "(the test is in core A01)". `{R}/contract.md` is described as how to find the RN at stake, not as holding the test. Step d6, OK in section 9, is a GAP again (D12.2 decided the one-line approval; its boundary has no text) | Put the three-item test in `{R}/contract.md` and change D:126 to say so, or restore it in A01 (about 60 bytes, 35 spare) |
| 27 | major | D:507, 415, 376 | D29: corrections are read "for what the task is about to touch". The design makes the `qbit_declare` result carry them, "for the rules or files named". The declaration has no file field, its rules are business RN, and correction keys are `qbit/learn/<qbit rule ID or A05 row>`; nothing links them. The decisions query ("for what the task is about to touch") has the same hole. As written the harness cannot choose what to return | Say what is matched: a lexical search of `qbit/learn` and the decisions with the `understood` and `assumed` text of the declaration, capped; or add one field "touches" (areas, rule IDs) to `qbit_declare` |
| 28 | minor | D:404, 410, 388 | D6 warns that a rule loaded on demand can fail to load. Four pointers now sit in the core (`contract.md`, `task.md`, `test.md`, `report.md`). Nothing that must never be absent left the core: R01, R42, R02, R13, A02, the block caps and the RN obligation itself stay. What depends on a read is the method for naming the RN at stake (`contract.md`) and the report formats (`report.md`). If `contract.md` is not read the RN list is `none`; backstops: A04 (cited REQ), the floor notice, the verifier's second read. A report that misses `report.md` keeps its caps. D19 shows text compliance was 0 of 2 on Haiku for a text-only rule; pointer-following is untested (unsure how much it matters) | Add to open point 11 or 16 a test: a session where the pointers are not followed; count RN missed |
| 29 | minor | D:416, 523, 53, 561 | The security-policy exception to "a personal rule wins over a host instruction" is stated in the core and in section 10 (tagged proposed there) but not in the D29 row or the Proposed list (D:50, 53) and is not an owner item. Judged in 10.4: it narrows D29 | List it at D:50 and as an owner item (confirm or drop) |
| 30 | minor | D:200, 209, 506 | (a) The exemption needs "a task file that still exists and is not closed"; Routine has none, so a Routine follow-up still costs one line per message. (b) The enforcement at settle checks that a `qbit_remember` call followed "the last declaration"; in a task that spans messages the first call satisfies it for later runs that wrote files. (c) The fallback continuation comes after the report was written, so the `Memory` line cannot precede the save on that path | (a) Accept and say so. (b) Check against the last user message that wrote files. (c) State that on the fallback path the Memory line comes in the next message |
| 31 | minor | D:494, 506 | Row k: "Follow-up message inside an open Tracked task, report with Rules, 12 lines, declaration 0". A report belongs to task close (D:506), so a mid-task follow-up has no report; 12 applies only to the follow-up that ends the task. The row does not say which | Add "that ends the task"; add a row for a mid-task follow-up (0 lines or the answer) |
| 32 | minor | D:385, 388, 613-627, 415 | (a) The core tells the agent to call `qbit_remember` (wave 2) from the first build, and wave 1 has `qbit_declare` only; the cost note at D:385 names A09 and A06 but not this tool. (b) Neither `{R}/contract.md` nor `{R}/report.md` appears in section 12 or in any stage row, and no text of either exists (the build specification cannot write them, D18) | (a) One sentence in D:385. (b) List both files in the stage 1 inventory with their content in one line each (the detail test; the report block formats, the question shape and the block-names language) |
| 33 | minor | D:26, 18, 436 | Stale or wrong: D:26 says "built on owner decisions D1-D28"; D:436 says `{R}` twice and that the filled number moves "twice for `{R}`": it appears four times (A01, R13, R19, A10), so the formula under-states by 2 x (length - 3); the measured numbers are right. The filled core uses a literal `~`: whether the model's `read` tool expands it is unverified (unsure) | Fix D:26 to D1-D29 and D:436 to four; add `~` to open point 6 or 7 |
Counts: 0 blockers, 2 majors, 6 minors, 8 new findings. Still open from section 9: 2 partly.
### 10.4 D29, point by point (check 2)
| Point | D29 says | Revision 4 corrected | Verdict |
|---|---|---|---|
| 1 | Corrections "are searched together with the decisions, at the start of a task, for what the task is about to touch". Completes D24 | D:507: trigger is the `qbit_declare` call; its result carries the recall; corrections at every level, decisions also at Tracked and Sensitive; resume at the first declaration naming a task file; A07 core says the same (D:415) | Applied in moment and place. **Not applied** in selection: nothing says what "for what the task is about to touch" matches (finding 27). "Corrections at every level" is tagged proposed |
| 2 | "No setting switches off 'people approve' or 'read-only unless a change was asked'"; settings for guards in code stay; replaces D15's third point | D:337, 631: `protect.*` removed; `guards.<ID>` stays; no stale mention left (grep of `protect.R` finds none) | Exact |
| 3 | "A personal rule wins over an instruction of the host agent ... the user's rule applies" (example: cost rule against newest models) | D:416, 523, 561: wins, no question, with the exception "except its security policy" | **Narrows**, see below |
| 4 | The earlier request is "marked `[superseded by S<n>]` and the new one is added as its own line" | D:153, 631: "confirmed by D29"; the former owner item 2 closed | Exact |
**The security-policy exception.** D29 states no exception, and its words, "something the host agent brings by itself", include the host's security policy. The exception is not a mere restatement of 11.1 item 2: that row says qbit-ai never contests the host's security policy (qbit-ai writes no rule against it); it says nothing about a personal rule doing so. So the exception is an added limit on the owner's decision. It is tagged `proposed` in section 10 (D:523) but stated as settled in the core text (D:416), left out of the D29 row (D:50) and of the Proposed list (D:53), and not offered to the owner. In practice it only prevents a personal rule from lifting a safety policy, which D28's own reasoning supports; it is the right default and still needs the owner's yes (finding 29). It does not contradict D29 by effect for the example D29 gives (cost against newest models).
### 10.5 What the correction introduced (check 3)
- **Between sections 5, 6, 7 and 10:** consistent on the points the correction touched. The cut-off question is main-agent, uncounted, in sections 5 (D:318), 7 (D:414) and 9 (D:466). The R35 and memory continuation order is the same in 6 (D:366) and 10 (D:506). `qbit_remember` is the same in 7 (D:415), 10 (D:506, 510) and 12 (D:623). The A14 exemption and the guard on `subagent_run` agree in 4.2 (D:200), 6 (D:368, 376), 5 and 11.3 (D:605). The launcher numbering is the same at D:390, 535, 543. The contradictions found are findings 26 (D:126 against D:404), 30 and 33.
- **The new on-demand files.** The core still works if `report.md` is not loaded: the block names, the caps and the totals are in A10, the question limits too; only the formats and the block-names sentence depend on it. If `contract.md` is not loaded the RN obligation stays in the core and degrades to `none` (finding 28). Nothing that D6 requires "can never be absent" (R42, R01, R02, R13, A01, A02, A07, A13) moved out. What did move out with it is the detail test (finding 26), because the test was cut from A01, not moved: it exists in no file.
- **The fourth refusal (empty reason at Tracked or Sensitive).** Present in the table (D:207) and in the A14 row (D:376); it agrees with A01 "reason unless Routine" and with D:84 (no start line at Routine). One gap: when the declaration names a task file and the guard copies the level, nothing says the copy includes the header's reason, so a copied declaration could be refused for an empty reason (finding 30 covers the exemption; unsure, a small point).
- **Row k of section 9.** The arithmetic is right (Tracked report 9, plus Rules 3, is 12; declaration 0). It describes only the follow-up that closes the task (finding 31), and sits between h and h' out of order, which is cosmetic.
### 10.6 The core (check 4)
**Measured** with the section 8.3 command (`awk '/^# qbit-ai core/{f=1} f{print} f&&/^```$/{exit}' rules-design.md | sed '$d' | wc -c -l`), all ASCII:
| Text | Bytes | Lines | Document (D:436) |
|---|---|---|---|
| Unfilled template | 5,866 | 35 | 5,866, 35: equal |
| Filled: `{R}` = `~/.qbit-ai/agent/rules` (22), `{P}` = `~/.qbit-ai/agent/AGENTS.md` (26) | 5,965 | 35 | 5,965, 35: equal |
The difference, 99, is 4 x 19 for `{R}` plus 23 for `{P}`. Spare under 6,000: 35 on the filled text. Section 9: 5,976 unfilled, about 6,056 filled (estimate), so the correction freed about 91 bytes on the filled text by moving method to `contract.md` and `report.md` and restoring three clauses.
**Pairs** (same method as 8.3 and 9.6: core against core, the mode paragraphs, the 19 host items, and D6).
| | Conflicts | Tensions | Duplicates | Pairs |
|---|---|---|---|---|
| Section 8 | 0 | 18 | 5 | 23 |
| Section 9 | 2 | 17 | 5 | 24 |
| Now | 0 | 16 | 4 | 20 |
Resolved since section 9: C1 (A13 host clause), C2 (Next), T3, T11, T14, T16, T22, D5. Still there: T4, T9, T12, T13, T18, T24, T-H1, T-H2, T-H3, T-H5, T-H6, T-H7, D1, D6, D7, D8 (16 of 24). New: T26 to T29.
| ID | Kind | Words |
|---|---|---|
| T4 | tension | R25 "every check not run, failed or pending" / A10 "Not checked 2" |
| T9 | tension | A01 "Unclear after one bounded look (you cannot say which of these apply; not merely large): Sensitive" / R02 "an ambiguity in what I asked" (less than before: the definition now separates them) |
| T12 | tension | A01 "assumed (or nothing)" / R02 "Decide technical choices and report them. Ask me only for a real decision" |
| T13 | tension | A01 "Before the first write after each message of mine (unless this session's declaration names a task file still open)" / R26 "Authorized work continues until done" (at Routine only) |
| T18 | tension | A13 "report it as Set aside" / A10 "once per rule per session" |
| T24 | tension | A01 "interface (none, existing screen, new screen)" / no definition in the core (it goes in the skill's description line, D:213) |
| T26 new | tension | A01 "A detail of an approved requirement needs one line from me" / "behavior different from a requirement or RN: stop, contract first" (no test between them; finding 26) |
| T27 new | tension | A01 exemption "names a task file still open" / A07 "in the qbit_declare result, corrections for what you will touch" (a follow-up that touches something new gets no recall) |
| T28 new | tension | A07 "At task close, before the report, call qbit_remember" / A01 exemption (a task that spans messages has one close; which message closes it is not said) |
| T29 new | tension | Four pointers (`{R}/contract.md`, `task.md`, `test.md`, `report.md`) / D6 "a rule that is loaded on demand can fail to load when it was needed" (findings 28) |
| T-H1 | tension | R42 "comes from the harness, not from me" / host items 5, 6 |
| T-H2 | tension | R13 "I ask for ... per-unit commits" / item 9 |
| T-H3 | tension | R13 "I ask for a task file" / item 18 |
| T-H5 | tension | R12 notice (outside the core) / item 12 |
| T-H6 | tension | row "(D) Map too wide to hold" / item 13 |
| T-H7 | tension | A07 "offer the rule in Next" / item 15 |
| D1 | duplicate | R26 "only a real decision (R02) stops it" / R02 |
| D6 | duplicate | A01 "task file unless Routine" / R13 "create odd/tasks/<feature>.md ... Tracked or Sensitive" |
| D7 | duplicate | A01 "Any RN at stake makes it at least Tracked" / A01 Level "Routine: no RN at stake" |
| D8 | duplicate | row "Scope or requirement changed ... contract" / A01 "stop, contract first" |
"Each rule is stated once" (D:434) now says "with the few cross-references that checks 9.6 lists as duplicates": D1, D6, D7 and D8 are those cross-references; D5 is gone. The statement is now accurate.
### 10.7 Walk-through (check 5)
Re-marked: every step that section 9 marked GAP or OVERLAP, and every step the diff touches. The other steps keep their section 9 mark (OK). Mark: OK, GAP, OVERLAP; both modes are the same unless two marks are given (O/F).
| Step | Section 9 | Now | Why |
|---|---|---|---|
| a11 | GAP | OK | Routine overflow clause restored (D:410) |
| b16 | OVERLAP | OK | "never an invitation" removed (D:413) |
| d2 | OVERLAP | OK | "unclear" is defined again; it concerns which items apply, not the intent (T9 stays a mild tension) |
| e3 | OVERLAP | OK | Cut-off question is main-agent and outside the cap (D:318, 414) |
| e8 | GAP | OK | The extension prints the stop in code (D:319) |
| g8 | GAP | GAP | Unchanged: the voiding rule is only in 4.1 step 5 and R35 |
| h1 | GAP | OK | The launcher numbers the personal rules (D:390, 535) |
| h5 | OVERLAP | OK | A13: "the answer is a decision (declare it at close)" (D:416) |
| h6 | GAP | OK | A13 searches `qbit/conflict` (D:416, 525) |
| h7 | OVERLAP | OK | A13 and 11.1 item 11 now agree (D29) |
| d6 | OK | **GAP** | Touched: the detail test left A01 and exists nowhere (finding 26) |
| d4, a4, a5, b3 | OK | OK | Touched (A01 reworded, RN method moved to `contract.md`); the obligation and the criteria are in the core. a5 depends on reading `contract.md` (finding 28) |
| d7, b15, b10 | OK | OK | Touched (question limits, report blocks); caps and the Extras guard are still in A10 |
| e4, g7 | OK | OK | Touched; the one question and "never lower" (now copied from the header) are in D:318 and D:209 |
| a-n2, b-n2, f-n2 | GAP | OK | `qbit_remember`, close defined, order set (D:506) |
| b-n3 | GAP | GAP | The trigger is now the declaration result, but what the search matches is undefined (finding 27) |
| b-n4 | GAP | OK | Workers exempt; the guard on `subagent_run` (D:200) |
| c-n1 | GAP | OK | A run that wrote nothing gets no continuation; the tool may still be called (D:506) |
| d-n1 | OVERLAP | OVERLAP | Unchanged: A01 "assumed" against R02 |
| g-n1 | GAP | OK | The exemption and the copy of level and rules (D:200, 209) |
| h-n2 | GAP | OK | A Set aside line may end a plain answer (D:411) |
| i3 | GAP | OK | The definition goes in the skill's description line (D:213; `design-step.md` not edited, unsure) |
| i8 | OVERLAP | OK | "No second round" (D:213) |
| i9 | GAP | GAP | Unchanged: no tool named for the live check |
| i11 F | GAP | OK | R15 refuses a launch without the system and skill in the brief (D:364) |
| i12 F | OVERLAP | OK | One owner of the self-check (D:248) |
| j3 | GAP | OK | The launcher numbers the rules |
| j7 | GAP | GAP | Owner item 26; the core is silent until the owner chooses |
| j8 | GAP | OK | Disagreement with a core rule is logged as an open point (D:512) |
Totals (OK/GAP/OVERLAP), next to section 9:
| Set (steps) | Sec 9 O | Now O | Sec 9 F | Now F |
|---|---|---|---|---|
| The 80 steps | 70/5/5 | 78/2/0 | 70/5/5 | 78/2/0 |
| New steps (13) | 4/8/1 | 11/1/1 | 4/8/1 | 11/1/1 |
| i (14) | 11/2/1 | 13/1/0 | 9/3/2 | 13/1/0 |
| j (8) | 5/3/0 | 7/1/0 | 5/3/0 | 7/1/0 |
| **All (115)** | **90/18/7** | **109/5/1** | **88/19/8** | **109/5/1** |
The five GAPs and the one OVERLAP: d6 (new, finding 26), g8 (old), b-n3 (finding 27), i9 (old), j7 (owner item), d-n1 (old). The two modes no longer differ. No step got worse except d6.
### 10.8 Arithmetic of section 9 of the design (check 6)
| Total | Computation | Document | Result |
|---|---|---|---|
| Routine report | 2 + 2 + 1 + 1 + 1 | 7 | right |
| Tracked, Sensitive report | 7 + 2, 9 + 2 | 9, 11 | right |
| With Rules | 9 + 3, 11 + 3 | 12, 14 | right |
| Question message | 3 x 5 | 15 | right |
| a, a', b, b', b'' | 1 + 7; 2 + 12; 2 + 12; 2 + 14; 3 + 12 | 8, 14, 14, 16, 15 | right |
| f, g | 2 + 14 + 1; 10 + 1 + 2 + 12 | 17, 25 | right |
| Row k | 9 + 3, declaration 0 | 12 | right as a sum; see finding 31 |
| Revision 3 comparison (D:497) | 5; 1 + 7 + 3; 1 + 9 + 3; 1 + 9 + 3 + 1 | 5, 11, 13, 14 | right (g 21 is 10 + 1 + 10; the +4 at g is the +3 and the one extra declaration line) |
| Rule count | 13 + 17 + 4 + 2 | 36 | right; the new files are not rules (D:388) |
| Core, spare | 6,000 - 5,965 | 35 | right |
| Filled difference | 4 x 19 + 23 | 99 | right; the text says `{R}` twice (finding 33) |
One mismatch only: the count of `{R}`.
### 10.9 Not checked
- No real session: pointer-following, the declaration frequency, the recall, the host-item tensions (T-H) and the bridge are untested.
- `design-step.md`, `rules/core.md` in the probe and `extensions/` were not compared with the corrected core; `design-step.md` was not edited by the correction.
- The reference documents (`pi.md`, `gentle-shell.md`, `claude-bridge.md`) were not reopened; whether `~` expands in the model's `read` tool and whether a `session_start` message starts a turn are not checked.
- The unchanged parts of `rules-design.md` were not re-read, except where a changed line points at them; the older steps keep their section 9 marks.
- The filled paths are the ones the task gave, not the launcher's real ones.
