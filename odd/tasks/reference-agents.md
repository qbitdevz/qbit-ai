# reference-agents

Objective: document, as evidence for design, the built-in harness and rules of other coding
agents and of the DeepSeek models, so that qbit-ai's rules can be written without contradicting
them. Research and documentation only: no design, no code.
Branch: none (folder is not a git repository). Exemption (Working Agreement rule 2): internal
technical work, no client requirement applies. Test runner: none (passive documentation;
structural readback and parent spot check against source).

## Specs

- S1 "si quieres antes de arrancar analiza codex, opencode y deepseek asi ya tenemos evidencia documentada sobre los mismos"
- S2 (earlier in the session) "tambien entiendo que cada agente de codigo tiene su harness y reglas y esto podria ser contradictorio para lo que hoy construyamos"
- S3 (earlier in the session) "todo esto que estamos investigando ve guardandolo asi despues podemos utilizarlo como evidencia y para construir"

Assumptions (not requested by the user):

- A1 Codex and OpenCode are studied from their source at the latest release tag, because the
  built-in prompt is in the source. DeepSeek is a model provider, not a coding agent, so it is
  studied from its published API documentation.
- A2 Documents go to `docs/reference/`, in English, with the same rules as `reference-v5.md`:
  cite `repo/path:line` for each claim, separate verified from inferred, estimate tokens as bytes
  divided by four, no credentials or private data.

## Sources

Shallow clones in the session scratch directory
`C:/Users/QuBit/AppData/Local/Temp/gpVrRN0e/qbitref.kEJSUQ`:

| Directory | Repository | Tag |
|---|---|---|
| `codex/` | openai/codex | rust-v0.172.0 |
| `opencode/` | anomalyco/opencode | v2.4.1 |

Comparison baseline for both: `docs/reference/claude-bridge.md` section 9 (the Claude Code preset,
item by item) and `docs/reference/pi.md`.

Every document must contain, in this order:

1. Identity: version, license, how it is installed.
2. The built-in system prompt: where it is authored, which variants exist (per model, per mode),
   size in bytes, and a table of what it tells the model, item by item, summarized and not quoted
   at length.
3. Instruction channels available to a user or a third party, and for each one whether it enters
   the system prompt or arrives as a later message: instruction files (`AGENTS.md` and others,
   lookup order, size limits), skills, custom agents or modes, commands, configuration.
4. Enforcement channels: hooks, plugins, permission and sandbox settings; for each, whether it can
   block a tool call before it runs and whether it can inject text.
5. Subagents and delegation, if any.
6. Context handling: compaction, caching, limits.
7. Authentication: which sign-in methods exist and what the source or documentation says about
   using a subscription from another tool.
8. Where the built-in prompt would duplicate or contradict an appended rule set, using the
   categories of `claude-bridge.md` section 9 (conflict, tension, risk, duplicate, fixed,
   compatible).
9. Not verified.

## Tasks

- T1 S1,S2 delegated — Codex reference → docs/reference/codex.md — done (477 lines; no commit: not a git repository)
- T2 S1,S2 delegated — OpenCode reference → docs/reference/opencode.md — done (368 lines; no commit)
- T3 S1,S2 inline — DeepSeek reference from its API documentation → docs/reference/deepseek.md — done (127 lines; no commit)
- T4 S2,S3 inline — parent spot check; cross-agent comparison table in docs/reference/assembly.md; README index — done (assembly.md section 6; no commit)

Route evidence: T1 and T2 are two independent units with disjoint edit surfaces (one file each),
each needing several minutes of source reading; launched together in one turn (Writer rule).

## Log

- L1 (2026-11-25) User: "si quieres antes de arrancar analiza codex, opencode y deepseek asi ya tenemos evidencia documentada sobre los mismos"
- L2 Latest tags on 2026-11-25: openai/codex rust-v0.172.0; anomalyco/opencode v2.4.1.
- L3 Web search was rate-limited on its free tier during this task; official pages were fetched
  directly instead. No paid key was added.
- L4 T1 and T2 written by two parallel writers, one file each; both report S1 and S2 covered. T3 written by the parent from four DeepSeek documentation pages.
- L5 Parent spot check against the clones: confirmed the `# AGENTS.md instructions` marker (`codex-rs/core/src/context/user_instructions.rs:31`), the 32 KiB default (`codex-rs/config/src/config_toml.rs:76`), 14 model entries in `models-manager/models.json` (template sizes not re-measured), 7 occurrences of "frustrated" in that file, `PreToolUse` in `core/src/hook_runtime.rs`, OpenCode `system.txt` at 1,035 bytes, `tool.execute.before` in `packages/core/src/plugin/hooks.ts`, the `claude-agent-sdk` dependency, the open questions at `specs/v2/claude-agent-provider.md:186-187`, and the `CLAUDE.md` fallback in `config/plugin/instruction.ts:42`.
- L6 Not done: nothing was run on Codex or OpenCode; no request was captured; DeepSeek was not called. Structural readback only; passive documentation. Risk: none.
- L7 OpenCode v2.4.1 is a rewrite: the logic is under `packages/core/src`, not `packages/opencode/`.
