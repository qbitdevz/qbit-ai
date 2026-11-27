# The interface design step: detail of D26

Written on 2026-11-26. Status: **proposed by the assistant**, except where a line says
"decided", which points to an owner decision in [decisions.md](decisions.md). The owner decided
four of its points the same day (D27) and approved sections 2, 4.1, 5 and 8, including the skill
draft, on 2026-11-27 (D31). It details D26
so that revision 4 of [rules-design.md](rules-design.md) can absorb it and a build specification
can be written from it (D18). Nothing here is built or tested.

## 1. The problem and the bet

The owner's complaint: the applications come out generic, with the same components, old
libraries and no new elements. No trial has measured this (section 9).

The bet of D26: the cause is that the agent starts every screen with nothing that belongs to the
project, so it falls back on its defaults. Better advice in a skill does not remove that. A
file that states the project's own choices, which the agent must read and the harness requires,
does. The skill exists to produce that file well and to follow it afterwards.

Three things follow, and the rest of this document details them:

| Piece | What it is | Layer (D8) |
|---|---|---|
| `design/system.md` | The design system of one project: its choices, as text | Lives in each project |
| `interface-design` | The skill: how to write the system, how to prototype, how to check | Portable |
| The interface guard | Blocks interface code while the system file does not exist | Enforcement, Pi only |

## 2. When the step applies

**An interface task** is one that changes what a person sees or operates in a graphical
interface: markup, styles, components, layout, motion, or the text placed in them.

Not interface tasks: command-line output, an API, logic behind a screen that does not change, a
wording fix inside an existing element, tests, documentation.

The declaration before the first write (D20) gains one field, so the owner sees the
classification before any code exists:

```
Interface: none | existing screen | new screen
```

- **Existing screen**: the task changes a screen that is already there.
- **New screen**: the task adds a view a person reaches as its own place (a page, a route, a
  dialog flow with several steps, a dashboard) that does not exist yet. A new section inside an
  existing page is "existing screen".

The model chooses the value; the harness shows it and does not judge it, as in D20.

## 3. The step, case by case

It sits in stage 2 (Task), after the task file exists and before stage 3 (Test).

| Situation | What happens before any interface code |
|---|---|
| `Interface: none` | Nothing. The step does not exist for this task |
| No `design/system.md` in the project | The system is written first (section 4). It is a task of its own and needs the owner's choice |
| Existing screen, system present | Read the system. No prototype. Build against it |
| New screen, system present | Read the system. Write directions (section 6). The owner picks one. Build that one |

After building, in every interface task: the self-check of section 7.

A new screen adds behavior a person can see, so it is already Tracked under `rules-design.md`
section 3; the step adds no level of its own. Writing the system is Tracked: it spans an owner
decision and several files.

## 4. Writing the design system

It is written once per project and changed only by an owner decision, recorded in its last
section. Two starting points:

**The project already has an interface.** Read, without editing: the CSS variables, the Tailwind
theme, the component folders, the fonts declared, and the interface libraries with their
installed versions. Write `design/system.md` with what was found and name the source path of
each entry. Then tell the owner, in a few lines, what is generic or outdated in it, and ask
whether to keep it as found or to redesign it. Invented values are never presented as the
project's.

**The project has no interface yet.**

1. **Brief.** Name the subject, the audience and the primary job of the product. Take them from
   the contract and the repository; ask one question only if the subject itself is missing.
2. **Plan, on paper.** Three system directions, each as: 4 to 6 named colors, the typefaces and
   their roles, a layout idea in one sentence with a small ASCII sketch, the component library,
   and the one thing that makes it this product's.
3. **Review against the defaults.** Compare each direction with the list in section 8. A
   direction that would fit any product of the same kind is revised, and the change is stated.
4. **Libraries, checked live.** For each direction, the libraries it needs. Every name and
   version is checked against a live source (the package registry or the official documentation)
   at that moment, never taken from memory. A library with no release in the last twelve months
   is flagged. Decided (D26).
5. **Show.** One HTML file per direction: the system applied to one real screen of this product,
   with its real content, plus a strip showing colors, type scale and core components. Rules of
   section 6 apply.
6. **The owner picks**, or mixes, or asks for another. Then `design/system.md` is written from
   the chosen direction.

### 4.1 What `design/system.md` contains

Fixed sections in this order, tables where values are listed, about 150 lines at most. The fixed
form is what lets a later program read it (section 10).

````markdown
# Design system: <project>

Subject: <what the product is>
Audience: <who uses it>
Primary job: <the one thing a screen must let them do>
Approved by the owner on <date>. Direction chosen: design/system/<NN-name>.html

## Principles
<3 to 5 lines: what makes this product's interface its own; where the boldness is spent>

## Color
| Token | Value | Use |
|---|---|---|
| `--surface` | `#......` | Page background |

## Type
| Role | Family | Weight | Size / line height |
|---|---|---|---|
| Display | <typeface> | 700 | 48 / 52 |

Source of the fonts: <package or URL>, loaded <how>.

## Space, radius, shadow, motion
| Token | Value | Use |
|---|---|---|

## Components
Library: <name> <version>. Used: <list>. Not used: <list and why>.
<Rules: which component for which job; how hierarchy shows (radius, weight, density)>

## Libraries
| Library | Version | Checked on | Source |
|---|---|---|---|
| <name> | 1.2.3 | 2026-11-26 | <URL> |

## Platform features in use
<Modern HTML and CSS features this project relies on, each with its support status and date>

## Not in this project
<The defaults banned here, specific to this product: looks, patterns, components>

## Changes
- <date>: <what changed, by whose decision>
````

A project with no graphical interface does not need the file. A project whose owner decides to
have an interface without a design system states it in the file, which then holds one line:
`Design system: none. Decided by the owner on <date>.` The guard accepts it (section 5).
Decided (D27).

## 5. The interface guard

Decided (D26): it blocks. Proposed detail:

- **Trigger.** A `write` or `edit` tool call whose path has an interface extension: `.tsx`,
  `.jsx`, `.vue`, `.svelte`, `.astro`, `.html`, `.css`, `.scss`. The list is a setting of the
  project. Paths under `design/` and test files are excluded.
- **Condition.** `design/system.md` does not exist at the project root.
- **Effect.** The call is refused with one message: the file is missing, and the next action is
  to write the design system with the `interface-design` skill, or for the owner to state that
  the project has none.
- **It does not look at the declaration.** The file path decides, so a wrong `Interface: none`
  does not get past it.

Known limits, stated plainly:

- A file written through a shell command is not seen.
- The guard proves the file exists, not that the code follows it. Following it is the self-check
  of section 7, which is text.
- "A new screen needs directions first" cannot be decided by code. It rests on the declaration
  and the skill.
- A `.tsx` or `.html` file that is not interface (an email template, a generated report) is
  blocked too. The project setting narrows the list.

**Wave (D19).** Decided (D27): wave 1. It uses the same first-write hook as the task-file guard, and
that rule held in 0 of 2 runs on Haiku 5.5 as text alone. Cost: one more condition in a guard
that is built anyway.

## 6. Directions for a new screen

- **How many.** Decided (D27): two by default, three when the system itself is being chosen,
  another number when the owner asks. They differ in structure or strategy, not only in color. Each states the
  trade-off it makes.
- **Form.** `design/<slug>/NN-<name>.html`, one file per direction, opened directly in a
  browser. Styles and scripts inline. The only external resources allowed are the fonts and
  libraries named in `design/system.md`, at the versions written there. Decided (D27).
- **Content.** The real content of this product, at realistic volume. No filler text.
- **States.** A screen that loads, submits or depends on data shows at least its empty and its
  error state, through a small switcher inside the file.
- **Notes.** `design/<slug>/notes.md`: the brief in two lines, each direction with its
  trade-off, and the one chosen with the date. The task file's Log gets one line pointing to it.
- **Looked at before it is reported.** The agent opens each file with Playwright at 1440 and 390
  pixels wide, reads the screenshots against the system and fixes what they show. Without
  Playwright, the report says the check did not run. Decided (D26): no canvas.
- **Iteration.** The owner comments in the conversation. A comment on one direction edits that
  file only. "Try another" adds a file with the next number; nothing is overwritten.
- **Choice.** The owner picks. The build follows the chosen file; the others stay as
  alternatives. The prototypes are committed with the task.

## 7. The self-check after building

Text in the skill, run by the agent on every interface task, reported in the closing report's
"Not checked" block when a part could not run:

1. List the colors, font families and components the changed files use. Each must be in
   `design/system.md`. A value outside it is fixed, or raised to the owner as a proposed change
   to the system; it is never added silently.
2. Screenshots of the built screen at 1440 and 390 pixels wide, read against the chosen
   direction.
3. The floor: keyboard focus visible, contrast at WCAG AA, reduced motion respected, the empty
   and error states present, no user input lost on an error.

## 8. The skill `interface-design`

Portable layer, plain Markdown, target at most 6,000 bytes. Its own text: ideas are taken from
`gentle-design` (Apache-2.0) and `frontend-design` (licence terms not read), no passage is
copied.

| Taken from | What |
|---|---|
| `gentle-design` | Directions that differ in structure, each with a trade-off; one file per direction; edit only the targeted file; the system file with tokens in tables and source paths; the check of used values against the system |
| `frontend-design` | Ground the design in the subject; plan before code and review the plan against the generic defaults; spend boldness in one place; type carries the personality; words are design content |
| `ux-quality` | The states every data screen needs; feedback named like the action; never lose user work |
| egdev-design-system | The system as the project's own data, consulted before building; a check that the application follows it |

Left out on purpose: the canvas, its tools and its comment file; the JSON manifest; the handoff
tool; the system-fonts-only rule (the typeface is where much of the identity is, and the owner
opens the files in a browser).

The owner's global skills stay as they are (D22). The skill carries the floor of section 7 so it
works without them, and says that `ux-quality` and `accessibility`, when installed, go deeper.

Draft of the text:

````markdown
---
name: interface-design
description: "Use when a task changes what a person sees or operates in a graphical interface, or when design/system.md has to be written. Writes the project's design system, prototypes new screens as HTML directions, and checks built screens against the system."
---

## When
The task's declaration says `Interface: existing screen` or `new screen`, or the project has an
interface and no `design/system.md`. Not for command-line output, APIs or tests.

## Rules
- `design/system.md` is read before any interface work. Only its colors, typefaces, components
  and libraries are used. A value outside it is fixed or raised to the user as a proposed change;
  it is never added silently.
- The system changes only by the user's decision, recorded in its "Changes" section.
- Library names and versions are checked against the package registry or the official
  documentation at the moment of choosing. Never from memory.
- Real content of this product, at realistic volume. No filler.
- One question at most, and only when the subject or the goal is missing.

## No system yet
Project with an interface: read its variables, theme, components, fonts and installed library
versions without editing them; write the system from what is found, with source paths; say what
is generic or outdated; ask whether to keep or redesign.

Project without one:
1. Name subject, audience, primary job.
2. Plan three directions on paper: 4 to 6 named colors, typefaces and roles, layout in one
   sentence with an ASCII sketch, component library, the one thing that makes it this product's.
3. Review each against "Defaults". Revise what would fit any product of the same kind; say what
   changed.
4. Check every library live.
5. One HTML file per direction in `design/system/`: one real screen plus a strip of colors, type
   scale and core components.
6. The user picks. Write `design/system.md` in the format of `{R}/design-system.md`.

## New screen
1. Two directions that differ in structure, each with its trade-off. Another number if asked.
2. `design/<slug>/NN-<name>.html`, inline styles and scripts; external resources only as named
   in the system.
3. A screen with data or actions includes its empty and error states behind a switcher.
4. `design/<slug>/notes.md`: brief, trade-offs, the one chosen. One Log line in the task file.
5. The user picks. Build that one. Comments edit only the file they name; "another" adds a file.

## Look before reporting
Open every prototype and every built screen with Playwright at 1440 and 390 pixels wide. Read
the screenshots against the system and the chosen direction. Fix what they show. If Playwright
is missing, say the check did not run.

## After building
List the colors, font families and components the changed files use and compare them with the
system. Floor: visible keyboard focus, WCAG AA contrast, reduced motion respected, empty and
error states present, no input lost on an error, every action answered with an outcome named
like the action.

## Defaults
These appear whatever the subject. Each is allowed only when the brief or the system asks for it.
- Cream background, serif display, terracotta accent. Near-black with one acid accent.
- Everything in identical rounded cards with the same soft shadow; gradients as decoration.
- A small all-caps label above every heading; numbered markers on content that is not a sequence.
- One word of a headline in another color or style.
- Fade-and-slide on every section; hover motion on every card.
- A hero made of a big number, a small label and a gradient.
- The component library's stock look, unthemed.

## Report
The system or the directions written, each with its trade-off; what the screenshots showed and
what was fixed; values raised as proposed changes; checks that did not run.

`ux-quality` and `accessibility`, when installed, go deeper on flows and on WCAG.
````

`{R}` is the folder of on-demand files of the portable layer, as in `rules-design.md`; the
template of section 4.1 lives there as `design-system.md`.

## 9. What must be tried before trusting this

Nothing measures the problem today. The build specification needs a round with one interface
brief on a fixture, on Fable 5.2 and on Haiku 5.5, two runs per arm:

| Arm | Setup | What it shows |
|---|---|---|
| A | No skill, no system | The baseline: what "generic" is today |
| B | The skill, no system | Whether guidance alone changes the result |
| C | The skill and an approved system | The bet of D26 |

Measured per run: how many items of the "Defaults" list appear; how many colors, families and
components fall outside the system (arm C); whether library versions match a live source; tokens
spent. The owner looks at the screenshots of the three arms side by side; that judgement is the
one that counts and cannot be automated.

Two more runs for the guard: an interface write without the system file is refused; a wrong
`Interface: none` does not get past it.

## 10. Postponed

- A canvas with comments on the prototypes (D26: not in the first version).
- A program that reads `design/system.md` and checks the code against it, as egdev's `doctor`
  does. The fixed format of section 4.1 keeps that door open.
- The system as a data file served to the agent through a tool.

## 11. What revision 4 of `rules-design.md` takes from here

- A rule with its own ID (A15 in revision 4; A14 is the declaration of D20) and its row in the rule set: text in the skill, guard
  in the enforcement layer.
- The `Interface:` field in the declaration of D20 and in the task file header.
- The step in the description of stage 2, and the self-check in stage 5 (Verification).
- One line in the core text at most: when a task touches the interface, load `interface-design`.
  The core must stay small (D5); its size is re-measured after the change.
- The guard in wave 1 (D27).
