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
6. The user picks. Write `design/system.md` from the template `design-system.md` in this skill's folder (keep its sections and order).

## Project without a design system
Only the user can decide that a project has none; never decide it yourself and never write the
line on your own. If they do, `design/system.md` holds one line:
`Design system: none. Decided by the owner on <date>.` Then build without a system, still with the
floor below, and say in the report that no system was available to check against.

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
