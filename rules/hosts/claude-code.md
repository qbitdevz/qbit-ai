---
target: ~/.claude/CLAUDE.md
marker: html-comment
limit: 6000
---
# Host: Claude Code

Shape for Phase 5; nothing writes it yet. The block sits between `<!-- qbit-ai:begin sha256=<hash> -->` and `<!-- qbit-ai:end -->`
inside the user's own file; the file is never replaced (D-B). No `qbit_*` tool: lines that need one fall back to their text.

Collisions with the host's own prompt (rules-design.md 11.1, product.md 3.2): R26 is omitted (host item 15); the first two sentences of R25
are omitted (item 10); R42 keeps the harness-prefix sentence (items 5 and 6).
