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
