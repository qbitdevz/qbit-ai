# Personal layer and design, piece 2: the skill `interface-design` (D26, D27, D31)

Build specification. Specs: S2 S3 S6 of `odd/tasks/build-all.md` (task T1). Sources: D22, D26,
D27, D31, D40 in [decisions.md](../../design/decisions.md); [design-step.md](../../design/design-step.md)
sections 4, 6, 7, 8; rule A15 and [04-interface-guard.md](../wave1/04-interface-guard.md).

Status: written 2026-11-28. Points marked **D40** are decided by Opus, pending owner review.

## 1. Rule

D26: a skill of qbit-ai's own, short, in the portable layer, in the flow of an interface task.
D31: the text of design-step.md section 8, as drafted; ideas from `gentle-design` and
`frontend-design`, no passage copied (both Apache-2.0, no notice owed). Prototypes load only the
real fonts and libraries named in `design/system.md`.

## 2. Trigger

Pi lists the skill's name and description in every session; the model reads the body when the
task fits: the declaration says `Interface: existing screen | new screen`, or the project has an
interface and no `design/system.md`, or the A15 guard refused a write and names the skill.

## 3. Effect

Shipped in the package:

```
skills/interface-design/SKILL.md          the skill, at most 6,000 bytes
skills/interface-design/design-system.md  the template of design/system.md (design-step 4.1)
package.json                              "pi": { "skills": ["./skills"] }
```

- Name `interface-design`, equal to its directory and to the name in the A15 refusal text and in
  the core's table row; description under 1,024 characters (Pi's rule, `skills.md`).
- Body: when it applies; rules; no system yet (project with an interface: read, write from what is
  found; project without: brief, three directions on paper, review against the defaults, live
  library check, one HTML file per direction in `design/system/`, the user picks, then write
  `design/system.md` from the template); new screen (two directions differing in structure, each
  with its trade-off, `design/<slug>/NN-<name>.html`, empty and error states, `notes.md`, the user
  picks, edits only the named file); "Design system: none" (D27: only the user states it, one
  line, then the guard passes); look before reporting (Playwright, 1440 and 390 px wide, or say
  it did not run); after building (the self-check: values used against the system, the floor);
  the defaults list; the report.
- `{R}/design-system.md` of the draft becomes a path relative to the skill, because a skill body
  gets no `{R}` substitution (D40.11).
- No guard code changes: A15's text already names `interface-design`.

## 4. Tests (written first, each seen failing)

`test/skill-interface-design.test.ts`:
1. `skills/interface-design/SKILL.md` exists; its frontmatter name equals its directory name and `interface-design`; the name follows Pi's rule (lowercase, digits, hyphens, at most 64).
2. The description is non-empty, at most 1,024 characters, and says when to use it.
3. `package.json` declares `pi.skills` containing `./skills`, and that path holds the skill.
4. The A15 refusal text (run through the guard) names the skill by exactly that name.
5. SKILL.md is at most 6,000 bytes.
6. It covers each required item: `design/system.md`; `design/<slug>/` with `NN-<name>.html`; two directions; three for the system; `Design system: none` and that only the user states it; empty and error states; 1440 and 390; live check of libraries; the self-check against the system; the defaults list; Playwright missing means say so.
7. The template file exists, has the fixed sections of design-step 4.1 in order, and the skill points to it by a relative path; no `{R}` or `{P}` is left in either file.
8. No copying: no run of 12 consecutive words of the skill appears in the installed `gentle-design` or `frontend-design` skill files, when those are found on the machine (skipped when absent).

## 5. Known limits

- Not trialled: the three arms of design-step section 9 (no skill, skill, skill and system) need
  model runs and the owner's side-by-side judgement; this build proves the shipped text and its
  wiring only. A trial is the next step before trusting the bet of D26.
- Whether `-e <package>` loads the manifest's skills was read in the Pi docs (packages.md: a manifest declares skills), but not
  observed in a running session; the owner confirms by seeing `interface-design` in the skills list.
- A project whose `design/system.md` is written by the agent itself, the "none" line included,
  relies on the skill's text and on the owner reading the declaration (A15 limit).
- `ux-quality` and `accessibility` are not required; the skill carries a floor of its own.
- The canvas, the JSON manifest and a checker of code against the system are postponed (design-step 10).
