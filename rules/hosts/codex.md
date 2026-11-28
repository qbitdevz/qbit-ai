---
target: ~/.codex/AGENTS.md
marker: html-comment
limit: 6000
---
# Host: Codex

Shape for Phase 5; nothing writes it yet. Same marker as Claude Code. The file is shared and capped at 32 KiB, so the block leaves at
least 26 KiB to the user. No `qbit_*` tool: lines that need one fall back to their text.

Collision: the newest Codex templates tell the model not to stop to ask, so R02 and R26 carry one clause that a real decision still
stops work. Unverified on a real Codex: the source is a reference document, not a run.
