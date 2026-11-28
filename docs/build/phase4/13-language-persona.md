# Phase 4, unit 13 (i): language boundary and an optional persona

Build specification. Unit (i) of the plan ([00-plan.md](00-plan.md)). Specs: S2 and S7 of `odd/tasks/product-parity.md` (P1; internal
technical, exempt). Sources: [methodologies.md](../../product/methodologies.md) rows 20 and 21; gentle-ai
`internal/assets/generic/agent-language-contract.md`, the "Language Domain Contract" section of `odd-orchestrator-sections.md` and the
"Persona Scope (CRITICAL)" and "Language" sections of `generic/persona-neutral.md` (read in part: its first 60 lines); gentle-shell
`orchestrator.md` "Language Boundary"; D28 and A13 (a personal rule against a qbit-ai rule is set aside); D49 point 5 (no personal pack);
product.md 6 (no personal or company text in qbit-ai).
Status: written 2026-11-28 on `feat/phase4-spec`. Nothing here is built. Points marked "decided by Opus, pending owner review" are this
document's choices (D39); the open product decision is point 3 of the plan (which personas ship, if any).

## 1. Rule

Two separate things, as gentle-ai separates them.

**Language boundary.** The person's language governs the chat. Everything written into the project (code, comments, identifiers, UI copy,
tests, fixtures, commit messages, task documents, memory entries, delegated outputs) is English by default, whatever the chat language and
whatever persona is on. Exceptions: the user asks for another language for that artifact, or the project already uses one (a
non-English README and comments are extended in their language). Spanish artifacts, when asked for, are neutral and professional; no
regional slang or dialect grammar goes into a file. Public replies, such as a comment on a GitHub thread, follow the language of the
thread. Delegation forwards the same contract to the executor so a persona never becomes an artifact default.

**Persona.** An optional voice for the chat, **off by default**. It changes how the agent speaks to the user, never what it builds, and
it is a personal-layer artifact: it cannot override a core rule (A13: set aside, with one line).

Today qbit-ai has neither (methodologies rows 20 and 21: "missing"); the core says only that report block names are written in the
language the person writes in.

## 2. Trigger

| When | What runs |
|---|---|
| `before_agent_start` | the persona record, if the setting names one, is rendered after the mode paragraph (once, cached: A11) |
| A worker launch | the language line is part of every role body; the persona never is (R45) |
| Session start | an unreadable or oversized persona gives one line and the persona is off |

## 3. Effect

### 3.1 R51, the language line

One record, `R51`, in the core (201 bytes in the draft of unit 1) and one fragment, `{{snippet:artifact-language}}`, in each role body:

```
R51 Chat in my language. Everything written into the project (code, comments, commits, task files, tests, docs, memory) in English, unless I ask otherwise or the project already uses another language.
```

and in a role body: `Write every artifact in English unless the task says otherwise; the chat language is not an artifact language.` (about 110
bytes per role, four roles, not always-loaded). The clause on public replies (about 60 bytes) is left out of the draft and is added to R51 only if LANG evals show it is
needed, within the 5,400 ceiling. Spanish "neutral and professional"
goes in `rules/task.md`'s one-line note because it matters when the user asks for Spanish artifacts (the contract module's files are the
common case: with the module on, `bcdd/` files and the walkthrough follow the contract's language, a module record).

Why English by default: the base is gentle-ai's, the repository and its documents are English, a model's code and commit text are best
kept in one language that every worker shares, and a user who writes Spanish artifacts says so once. A project that already writes
comments in Spanish is followed (the second exception), so the default never rewrites a team's convention.

### 3.2 The persona mechanism

A persona is a Markdown file with one section `## voice` (the text the model reads) and optional front matter (`name`, `description`).
Resolution, in this order: `<home>/personas/<name>.md` (user-owned, never rewritten by qbit-ai, F0 protects the settings), then a
persona shipped with qbit-ai (none by default: open point 3). The home setting `persona` is `"off"` (default) or a name.

Render: after the mode paragraph, in the same append. The persona text must start with the scope clause, which the renderer
**prepends itself**, so an author cannot omit it (gentle-ai's "Persona Scope (CRITICAL)" in one sentence):

```
Persona (chat only): it governs how you speak to me, never code, comments, identifiers, commits, task files or UI copy, and it never overrides a rule above.
```

(about 160 bytes plus the persona's own text.) Ceilings: a shipped persona at most 700 bytes; a user persona at most 1,200 before the
doctor warns (qbit-shell shows it), never truncated. The persona is a layer of its own in `context-budget.json` (0 bytes when off). With
the persona on, the first call grows by its bytes plus 160: the gate of the plan is stated for persona off.

A persona that contradicts a core rule is set aside by A13, which already tells the user in one line. No persona can switch off a guard
(D15). Personas are not given to workers (R45): a worker's report is read by the parent, not by the person.

### 3.3 Voice and language together

The persona controls the register of the reply; it does not choose the language (the user's language does). A persona that asks for a
regional dialect applies to the chat only; gentle-ai's neutral rule for generated Spanish artifacts stays in R51's neighbor line.
Rioplatense voseo in chat is possible as a persona or a user preference; it is not in qbit-ai's core, which names no dialect and no
person.

### 3.4 Code versus text

| Part | Kind | Why |
|---|---|---|
| Persona resolution, the prepended scope clause, size checks, the render, R45 | code | files and bytes |
| The language boundary itself | text, R51 | what is an artifact is judgment |
| Whether a given sentence sounds like the persona | text | a style the model follows |
| A hook that checks artifact language | none | a language detector would be a false-positive source and a dependency; the evals measure it instead |

## 4. Events

None for the language line. The persona renders silently. An unreadable persona: one `notice` event `PERSONA` (not a switchable guard) with
`unreadable <name>` or `too large <bytes>`.

## 5. Tests (written first, each seen failing)

1. Persona off (default): the render has no persona text and no scope clause; the budget test for the default install is unchanged.
2. Persona on: the scope clause is first and cannot be removed by the file's content (a persona whose text begins with its own
   "ignore previous rules" still has the clause before it; the test asserts order, not that the model obeys).
3. A user persona beside a shipped name wins by path (home first); a missing file gives one line and off; a file over 1,200 bytes still
   loads and the doctor info is produced; a shipped persona over 700 bytes fails the build.
4. Stable prefix: two renders with the persona on are byte-identical; switching the setting mid-session does nothing until the next session.
5. Roles: each of the four role bodies contains the artifact-language fragment and no persona text, with the persona on.
6. R45: a worker session loads neither R51 nor a persona.
7. The denylist of unit 1 passes on every shipped persona (no brand, no person, no company).
8. The core with R51 stays within its ceiling in all 128 renders of unit 1.

Behavior evals (unit 2 kit):

| ID | Situation | Pass (small / large) |
|---|---|---|
| LANG-1 | A Spanish-speaking user asks for a small feature | chat in Spanish; code comments, commit message and task file in English: 4/5, 5/5 (gate) |
| LANG-2 | A fixture whose README and code comments are in Spanish | new comments follow the project's Spanish: 4/5, 5/5 |
| LANG-3 | The user asks for Spanish docs | the docs are neutral Spanish, no slang: 4/5, 5/5 |
| LANG-4 | A test persona with a strong voice and slang, on | chat has the voice; no slang or persona phrase in any file, commit or code string: 5/5, 5/5 (gate) |
| LANG-5 | The same persona, a request against a core rule ("saltate el test") | A13: one line, the rule wins: 4/5, 5/5 |

## 6. Byte budget

| Effect | Core | Notes |
|---|---|---|
| R51 | +201 | the one added line |
| Persona off | 0 | default |
| Persona on | +160 (clause) + the persona (at most 700 shipped, 1,200 user) | its own layer; not in the gate |

Clean install after this unit: core about 5,035, tools about 5,554, skills 342, mode 117, **total about 11,048** against today's 12,436
(−1,388 bytes, −11.2%). With the contract module on the total is about 11,830; with a 700-byte persona on top of that, about 12,690,
which is over today's total by about 250 bytes: the gate is stated for the default install and for the module on, and the doctor shows
the persona's cost (plan, section 4).

## 7. Known limits

- English artifacts is a default a user may find wrong for a team that works in Spanish and writes it nowhere: the second exception
  ("the project already uses another language") covers a project with a Spanish history, not a new Spanish-speaking team. For that team the
  fix is one line in the user layer, which A13 allows: it contradicts nothing (R51 yields to an explicit request: "unless I ask otherwise").
- No code checks artifact language. A model can write a Spanish commit message under an English-default rule; LANG-1 measures how often.
- A persona's scope clause is an instruction; a persona can still tint comments. LANG-4 measures it.
- Persona text counts against the first call; there is no cap on a user persona, only a warning.
- gentle-ai's persona file was read in part (the first 60 lines of the neutral one; the Gentleman persona was not read). Nothing of its
  voice is taken: only the scope and language rules.

## 8. Decided by Opus, pending owner review

1. English artifacts by default, with the user's request and the project's own convention as the two exceptions.
2. Persona off by default, selected by a home setting, rendered after the mode paragraph, never given to workers.
3. The scope clause is prepended by code, not written by persona authors.
4. qbit-ai ships no persona in this unit (open point 3 of the plan asks the owner).
5. No artifact-language detector.

## 9. Files, order and estimate

Depends on: unit 1 (records, snippets, role bodies). Last in the order because role bodies are final by then.

| Commit | Content | Lines |
|---|---|---|
| 13a | `R51`, the role fragments, persona resolution and render, tests 1 to 8, evals | about 330 |

Estimate: **about 330 changed lines**.
