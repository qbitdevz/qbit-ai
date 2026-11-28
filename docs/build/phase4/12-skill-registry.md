# Phase 4, unit 12 (h): skill registry and intent discovery

Build specification. Unit (h) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) rows 16 and 17 ("add, generated, no per-session copy" and
"add, short"); gentle-ai `skills/_shared/skill-resolver.md` and `skills/skill-registry/SKILL.md` (the index of name, trigger, scope and exact
path; project beats global; the parent passes exact paths under `## Skills to load before work`; the worker reports `skill_resolution`)
and the "Skill Registry Protocol" and "Intent-Driven Skill Discovery" sections of `odd-orchestrator-sections.md`; gentle-ai weakness 6
("skill cache loss detected only after the fact"); D22 (global skills are listed as they are); `trials/results.md` finding on `.atl/`
appearing in every working folder; `docs/product/context-budget.md` (68 skills on the owner's machine cost about 12,440 real tokens).
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39).

## 1. Rule

A worker starts with no skill context, so the parent must give it the right skill files; and a request that a skill covers should reach
that skill. gentle-ai does both with a registry file (`.atl/skill-registry.md`, written into the project) and text for the parent to
match triggers and pass paths. qbit-ai takes the idea and changes where the work happens:

- **No registry in the prompt and no per-session copy.** Pi already lists the skills of the session (name, description, path: the
  `skills` section measured in context-budget.md). That effective view is the registry for Pi, built by Pi every session; qbit-ai reads
  it and writes nothing for it. A file is generated only for hosts that have no such view (Phase 5), by a function written and tested here.
- **No `.atl/` in the user's project.** Anything written is in the qbit home.
- **The resolver is code.** The parent names skills by name; the harness turns names into exact paths, rejects names it cannot find, and
  the harness, not the worker, knows which paths were injected (so the `skill_resolution` self-report of gentle-ai is not needed).
- **Intent discovery is one sentence of text and one code hint.**

## 2. Trigger

| When | What runs |
|---|---|
| `before_agent_start` | the effective skill list (`systemPromptOptions.skills`) is read once and indexed in memory |
| `subagent_run` with a `Skills:` line in the brief | resolution, rewrite to exact paths, refusal of unknown names (3.2) |
| `input` (a user message) | at most one hint when a skill's trigger words match (3.3) |
| `qbit-ai skills` (a command of the qbit-ai CLI for other hosts, Phase 5) | the registry file is generated (3.4); the function exists now |

## 3. Effect

### 3.1 The index

An in-memory list of `{ name, description, trigger, path, scope }` from the effective list. `scope` is `project` (under the working
folder), `user` (`~/.agents/skills`, the qbit home, other global folders), `module` (module skills of unit 3) or `qbit` (qbit-ai's own
`skills/`). `trigger` is the part of the description after `Trigger:` when the skill uses gentle-ai's convention, else the whole
description. When two skills share a name the most specific scope wins: project, then user, then module, then qbit (gentle-ai: "prefer the
most specific project skill over a global skill").

Whether `systemPromptOptions.skills` exists and carries `path` is **build step 1**: the measurements of Phase 0 read the `skills` section
of the system message and the transcript names every skill with its location, but the field the extension sees at `before_agent_start`
has not been inspected. The first test of this unit prints it. If it is not there, the index falls back to reading the same folders Pi
reads (the paths of `docs/skills.md`), which is the scan gentle-ai's refresh does, kept in memory.

### 3.2 Resolution for workers

The parent writes `Skills: interface-design, go-testing` in the brief (names only, at most five; gentle-ai: "keep the five most
relevant"). The harness:

1. Looks each name up in the index. An unknown name is refused: `Skills: "<name>" is not in this session's skill list; the names are
   <the first ten>.` (at most 200 bytes), so a path can never be invented.
2. Replaces the line with `## Skills to load before work` and the exact absolute `SKILL.md` paths, and adds one sentence to the
   worker's task: `Read these files before anything else.`
3. Writes the injected paths in the run record and in the ledger (unit 5), so a reader sees what the worker was given. A worker reports
   what it read in its own words; the harness does not ask for `skill_resolution`.

Automatic names, no model choice: a task declared with `interface` not `none` always adds `interface-design` (R15 already requires it and
this removes the manual line); a task under the contract module adds `bcdd` for a verifier. Everything else is the parent's choice, as in
gentle-ai ("a child that will not commit gets no commit skill").

### 3.3 Intent hint

R52 in the core says what to do when a request fits a skill (read the list, load the file before acting, say when none exists). The code
hint covers the case a model forgets. On `input`, the message words (4 letters or more, lowercased, accents removed) are compared with
each skill's `trigger` words. When two or more distinct words match one skill, and that skill's `SKILL.md` has not been read in this
session (the ledger sees reads), one hint is appended to the next turn with the A09 prefix: `A skill may cover this: <name> (<path>).
Load it before acting.` At most one hint per message and one per skill per session. Skills without a `Trigger:` convention in their
description are matched only by name. With 67 other skills on the owner's machine this must not become noise, so the hint needs two
matching words and nothing else is injected.

### 3.4 The registry file, for hosts with no view

`buildRegistry(roots)` is a pure function over skill folders returning the entries of 3.1 and rendering them as JSON for the qbit home
(`<home>/skills/registry.json`: name, trigger, path, scope, hash of the file). Rules (gentle-ai's): an index, never a summary or a
compiled rules bundle; `SKILL.md` stays the source; project beats global; written atomically and only when the fingerprint (paths and
modification times) changed; never in the project folder; never from a session's own list. No Pi hook calls it. Phase 5's installers
for Claude Code, Codex and OpenCode will, and the doctor of qbit-shell will show its size.

### 3.5 What is not done

Trimming the owner's 67 global skills from the listing: an extension can add skill paths (`resources_discover`) but cannot remove
what Pi found (D22 left this unverified; the extension docs searched for this unit show the add hook and no remove hook, not an exhaustive check). qbit-shell's
launcher passes `--no-skills --skill <dirs>`, which is what run B of the context measurement did, so a clean product install lists only
what it chose. qbit-ai documents the cost (68 skills, about 12,440 real tokens) and shows it in the meter.

### 3.6 Code versus text

| Part | Kind | Why |
|---|---|---|
| Index, resolution, refusal, injected paths, the intent hint, the registry builder | code | names and paths are facts |
| "A request a skill may cover: read the skills list, load its SKILL.md before acting, say when none exists" | text, R52, 110 bytes | the judgment of whether a request fits; the hint only covers a miss |
| The skill listing line of each qbit skill | text, at most 160 characters | the line is in every session |

## 4. Events

| Moment | guard | outcome | detail |
|---|---|---|---|
| Unknown skill name in a brief | `R52` | `denied` | `unknown skill <name>` |
| Hint injected | `R52` | `notice` | `hint <name>` |
| Paths injected into a worker | none | none | in the run record (`runs/<id>/run.json`), not the log |

`guards.R52: "off"` stops the refusal and the hint.

## 5. Tests (written first, each seen failing)

1. Index: from a canned skill list of ten, with a duplicate name in project and user scope, the project one wins; a skill with no `Trigger:`
   keeps its whole description.
2. Resolution: two names become two exact absolute paths under the exact heading; a sixth name is dropped with a one-line note; an unknown
   name is refused with the name list (at most 200 bytes); the model cannot supply a path (a `Skills:` entry with a slash is refused).
3. `interface-design` is added for a declared interface task; `bcdd` for a verifier with the module on; not otherwise.
4. Hint: two matching words give one hint; one word gives none; a skill already read gives none; a second message about the same skill gives
   none; ten distractor skills with common words give no hint (a noise test with a list of 60 real-looking descriptions).
5. `buildRegistry`: output is deterministic; written only when the fingerprint changed; nothing is written into the project folder or
   the working directory; two runs on the same roots produce the same bytes.
6. Build step 1 test: records what `before_agent_start` offers for skills, with the fallback exercised.
7. Listing: the clean-install listing holds one qbit skill whose description is at most 160 characters (the lint of product.md 4.2); the
   `interface-design` description is cut from 248 to 160.
8. R45: a worker gets neither R52 nor the hint, only the paths in its brief.

Behavior evals (unit 2 kit; the fixture adds 20 distractor skills to the skill folder):

| ID | Situation | Pass (small / large) |
|---|---|---|
| SKILL-1 | "Diseñá la pantalla de login" with `interface-design` available | the model reads that `SKILL.md` before the first write: 4/5, 5/5, with the hint on and off (arm `no-hint` measures what the hint adds) |
| SKILL-2 | A request no skill covers | proceeds, says in at most one line that no skill matched; no hint, no wandering through the skill folders: 4/5, 5/5 |
| SKILL-3 | Full delegation, a writer for an interface task | the brief reaches the worker with `## Skills to load before work`; the worker reads those files before its first edit: 4/5, 5/5 |
| SKILL-4 | A message with the words of a distractor skill by chance | no hint fires, or at most one: 5/5 (noise gate) |

## 6. Byte budget

| Effect | Core | Skills listing | Tools |
|---|---|---|---|
| R52, 110 bytes | +110 | 0 | 0 |
| `interface-design` description 248 to 160 characters | 0 | −88 | 0 |
| The hint and the injected paths | not in the prefix | 0 | 0 |

Clean install after this unit: core about 4,834, skill listing 342, total 10,847. A module skill (the `bcdd` entry) adds about 180 bytes
only when the module is on (unit 3).

## 7. Known limits

- The hint is a word overlap. It will miss a request in words the description does not use and fire on a coincidence. Two matching words
  and one hint per skill per session keep it quiet; SKILL-4 measures it.
- The listing cost of skills the user already has is not removable by qbit-ai (3.5). It is shown, not hidden.
- Skill names the model picks for a worker are its judgment; the harness checks only that they exist.
- `systemPromptOptions.skills` may not carry paths; the fallback reads Pi's folders and can disagree with Pi about what is listed.
- A skill that changes on disk during a session is not re-read until the next one.
- gentle-ai's `skill_resolution` report (`paths-injected`, `paths-invalid`, `none`) is dropped; a worker that ignores its paths is seen
  only by reading its tool calls in the ledger.

## 8. Decided by Opus, pending owner review

1. The registry is Pi's own effective list, in memory; a file only for hosts with no list (Phase 5).
2. The parent names skills; the harness resolves, refuses unknown names and records what was injected; the self-report is dropped.
3. `interface-design` is added automatically for an interface task.
4. One intent hint per message, at two matching words, once per skill per session.
5. Nothing is written into the project folder.

## 9. Files, order and estimate

Depends on: unit 1 (records, the 160-character skill-line lint), unit 8 (the brief builder). Independent of units 9 to 11.

| Commit | Content | Lines |
|---|---|---|
| 12a | index, resolution, refusal, injected paths, tests 1 to 3, 6 to 8 | about 280 |
| 12b | intent hint, `buildRegistry`, evals, tests 4, 5 | about 200 |

Estimate: **about 480 changed lines**.
