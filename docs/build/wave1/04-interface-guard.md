# Wave 1, piece 4: the interface guard (A15)

Build specification. Built on [00-foundation.md](00-foundation.md). Sources:
`design-step.md` section 5; A15 in `rules-design.md` section 9; D26, D27, D31 in
[decisions.md](../../design/decisions.md).

Status: written 2026-11-27. Nothing here is built.

## 1. Rule

D26: the guard blocks. D31: "The interface guard triggers on the file extension, the list is a
project setting, paths under `design/` and tests are excluded, and it ignores the declaration."
D27: wave 1. It applies to workers too (A15 row).

## 2. Trigger

A `write` or `edit` whose path:
- ends in one of the extensions of `interface.extensions` (project settings, foundation section 3),
  default `.tsx .jsx .vue .svelte .astro .html .css .scss`; and
- is not under `<project root>/design/`; and
- is not a test file (definition proposed): a name containing `.test.` or `.spec.`, or a path segment `test`, `tests`,
  `__tests__`, `e2e`; and
- does not match a glob of `interface.exclude` (project settings), for files that carry an
  interface extension but are not interface, such as mail templates or generated reports.

## 3. Condition

`<project root>/design/system.md` does not exist, or exists and is empty (the empty case is
proposed: an empty file states nothing). The file is not parsed
beyond that: a file holding only the line `Design system: none. Decided by the owner on <date>.`
counts as present (D27). The check runs on every matching call; there is no cache, because the
file may be written during the session.

## 4. Effect

`{ block: true, reason }`, text:

`Blocked: <path> is interface code and this project has no design/system.md. Write the design
system first with the interface-design skill, or ask the user whether the project has none; if
so, they state it in design/system.md as "Design system: none. Decided by the owner on <date>."`

It does not read the declaration, so `Interface: none` does not get past it (design-step section 5).

## 5. Event (D32)

`guard: "A15"`, `outcome: "denied"`, `detail: "no design/system.md; <extension>"`.

## 6. Known limits (design-step section 5, accepted in D31)

- A file written through a shell command is not seen.
- It proves the file exists, not that the code follows it; that is the self-check of design-step
  section 7, which is text.
- "A new screen needs directions first" is not checked here; it rests on the declaration and the
  skill.
- A non-interface file with an interface extension is blocked until `interface.exclude` names it;
  the user adds that setting (foundation F0).
- The agent can write `design/system.md` itself, the "none" line included; that it follows the
  owner's decision rests on the skill and on the owner reading the declaration.

## 7. Tests (written first, each seen failing)

1. With no `design/system.md`, `write src/App.tsx` is denied with the exact text.
2. With the file present, the same call is allowed.
3. With the file holding only the "none" line, the call is allowed; with an empty file, denied.
4. `write design/home/01-a.html`, `edit src/App.test.tsx`, `write tests/x.css` are allowed.
5. `write src/server.ts` and `write README.md` are allowed (not interface extensions).
6. `interface.extensions: [".tsx"]` makes `write a.css` allowed; `interface.exclude:
   ["emails/**"]` makes `write emails/welcome.html` allowed.
7. A worker (`isChild` true) is denied the same way.
8. The event has guard `A15`, outcome `denied`.
9. `guards.A15: "off"` in the home file allows the call and writes no event.
