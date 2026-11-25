# Engram — prior-art reference

Research date: 2026-11-20. Source read: `github.com/Gentleman-Programming/engram` at commit `72e8e18` (main, 2026-11-21 UTC), plus the installed CLI `engram 3.7.2` (`engram version`, `engram --help`). Paths below are relative to that repository unless marked otherwise.

## Summary

1. Engram is a single Go binary that gives coding agents persistent memory: SQLite + FTS5 storage, an MCP stdio server, a local HTTP API, a CLI and a TUI.
2. License is **MIT** (`LICENSE`, GitHub license key `mit`): it may be depended on, embedded, forked or reimplemented, subject to keeping the copyright notice. `TRADEMARKS.md` exists separately and was not analysed.
3. The data model is small at its core (sessions, observations, prompts, relations) and large at its edges (sync journals, tombstones, provenance, cloud upgrade state).
4. The agent decides what to save; there is no raw tool-call firehose. Saves are structured text (`What / Why / Where / Learned`) with a `type`, `scope` and optional `topic_key` for upserts.
5. The MCP surface is 27 tools: 9 "core" and 18 deferred; the `agent` profile exposes 23.
6. Project identity is resolved from the working directory (config file, then a per-clone Git binding, then child-repo scan, then directory basename), never from free text.
7. Sessions registered by the Claude Code and Pi adapters are `project_owned`: one session, one project. Writing to a second project from the same session is refused (`session_project_mismatch`). Pi works around this with satellite sessions; the Claude Code adapter does not.
8. Search is FTS5 with a trigram tokenizer, BM25 with column weights, and small pin / recency / stability boosts; hard cap 20 results.
9. Cloud sync is optional, self-hosted, per-project and explicit (enrolment plus token); local SQLite stays the source of truth.
10. The codebase is big for what the core does: about 82k lines of non-test Go and 201k lines of Go tests, plus a 177 KB Pi extension. Most of that volume is identity, ownership, sync and adapter edge cases.

## 1. Identity and maturity

| Item | Value | Evidence |
| --- | --- | --- |
| Repository | https://github.com/Gentleman-Programming/engram | `gh repo view` |
| License | MIT (SPDX `MIT`), copyright 2026 Alan Buscaglia | `LICENSE:1-3`, `gh repo view` licenseInfo |
| Language | Go 1.26 (module `github.com/Gentleman-Programming/engram/v3`) | `go.mod:1-3` |
| Storage | SQLite via `modernc.org/sqlite` (pure Go, no cgo); Postgres via `pgx` only for the cloud server | `go.mod` |
| Other deps | `mark3labs/mcp-go` (MCP), Bubble Tea (TUI), `a-h/templ` (dashboard) | `go.mod` |
| Size | ~81.9k lines non-test Go, ~201k lines test Go; `internal/store` 23.4k, `internal/cloud` 19.6k, `internal/mcp` 5.3k | `wc -l` on the clone |
| Created | 2026-02-16 | `gh repo view` |
| Activity | 8,249 stars, 831 forks, 73 open issues, 63+ contributors, 100+ releases; pushed the day of this research | `gh repo view`, `gh api` |
| Latest release | v3.7.2, 2026-11-14 (same as installed) | `gh repo view`, `engram version` |

Maturity reading (opinion): very active and heavily tested, but also fast-moving. About 100 releases in nine months and three major versions mean the contract changes often; the docs include release-pair and compatibility procedures (`docs/RELEASE-POLICY.md`, `docs/bundled-upgrade.md`).

Database location: `engram.db` under the data directory, default `~/.engram`, overridable with `ENGRAM_DATA_DIR` (`engram --help`, `internal/store/compatibility.go:63`). Connection pragmas: `busy_timeout(5000)`, `journal_mode(WAL)`, `synchronous(NORMAL)`, `foreign_keys(1)` (`internal/store/store.go:1215-1218`).

## 2. Data model

Schema source: `internal/store/store.go:1468-1707` (base), `1845-1870` (relations), later additive migrations in the same function.

### Core tables

- **sessions** — `id TEXT PK` (opaque, caller-provided), `project`, `ownership_mode` (`shared` | `project_owned`), `directory`, `started_at`, `ended_at`, `summary`, `runtime_lease_expires_at` (local liveness only), `local_creation_project`.
- **observations** — `id INTEGER PK AUTOINCREMENT`, `sync_id` (portable id), `session_id` (FK), `type`, `title`, `content`, `tool_name`, `project`, `scope` (default `project`), `topic_key`, `normalized_hash`, `revision_count`, `duplicate_count`, `last_seen_at`, `pinned`, `created_at`, `updated_at`, `deleted_at` (soft delete), `review_after`, `superseded_by_sync_id`, `expires_at`, `org`, and `embedding` / `embedding_model` / `embedding_created_at`.
- **observation_versions** — `observation_id`, `title`, `content`, `version`, `UNIQUE(observation_id, version)`: history of prior contents.
- **user_prompts** — `id`, `sync_id`, `session_id`, `content`, `project`, `created_at`, plus inbox identity columns for idempotent capture.
- **memory_relations** — `sync_id UNIQUE`, `source_id`, `target_id` (observation sync ids), `relation` (default `pending`), `reason`, `evidence`, `confidence`, `judgment_status`, `marked_by_actor/kind/model`, `session_id`, `superseded_at`, `superseded_by_relation_id`. No uniqueness on the pair: disagreement between actors is allowed.
- **project_aliases** — `(kind IN ('key','cwd'), alias_key) -> project`.
- **FTS** — `observations_fts(title, content, tool_name, type, project, topic_key)` and `prompts_fts(content, project)`, both external-content FTS5 with `tokenize='trigram remove_diacritics 1'`, kept in sync by triggers (`store.go:3246-3310`).

### Supporting tables

`session_finalizations`, `capture_project_provenance` (local-only), `prompt_tombstones`, `prompt_source_confirmations`, `sync_delete_tombstones` (+ remote floors), `review_clear_events`, `sync_chunks`, `sync_chunk_delete_evidence`, `sync_state`, `sync_mutations` (the outbound journal), `sync_enrolled_projects`, `sync_apply_deferred`, `cloud_upgrade_state`, `observation_save_operations`.

### Concepts

- **Project**: a normalized string (NFC, lowercase, trimmed, collapsed separators — `store.go:13910-13914`). There is no projects table; a project exists when rows reference it.
- **Scope**: `project` (default), `personal`, `global`; anything else normalizes to `project` (`store.go:13900-13908`). `org` is a separate free-text grouping axis.
- **Type**: free text. The tool description lists `decision, architecture, bugfix, pattern, config, discovery, learning`; default `manual` (`internal/mcp/mcp.go:600`, `1660`). `session_summary`, `policy` and `preference` also appear in lifecycle rules.
- **Topic key**: optional slash-separated key (e.g. `architecture/auth-model`). A save with a topic key is an upsert on `project + scope + topic_key`, incrementing `revision_count` and writing the old content to `observation_versions` (`docs/ARCHITECTURE.md` "Topic Key Workflow", "Scope interaction").
- **Dedupe**: an identical save (hash + project + scope + type + title) within 15 minutes increments `duplicate_count` instead of inserting (`store.go:893`, `docs/ARCHITECTURE.md` "Memory Hygiene").
- **Limits**: content truncated at 50,000 characters; search and context capped at 20 results (`store.go:890-893`).
- **Review lifecycle**: `review_after` is set by type (3, 6 or 12 months); overdue rows report `state="needs_review"` but are never hidden or deleted. Hard expiry is not implemented (`docs/ARCHITECTURE.md` "Memory Hygiene").
- **Embeddings**: the three columns are reserved; no code outside the schema migration reads or writes them (grep of `internal/`). Search is lexical only. Inferred: semantic search is planned, not shipped.

### Conflict / judgment flow

After a successful `mem_save`, `FindCandidates` runs an FTS query for similar observations in the same project and scope (default 3 candidates), inserts a `pending` row in `memory_relations` for each, and returns them as `candidates[]` with a `judgment_id` and `judgment_required=true` (`internal/store/relations.go:367-390`, `internal/mcp/mcp.go:1762-1790`). The agent then calls `mem_judge` (or `mem_judge_many`, up to 32) with one of `related | compatible | scoped | conflicts_with | supersedes | not_conflict`, optional reason, evidence and confidence. The tool text instructs the agent to ask the user when confidence is below 0.7, or when the verdict is `supersedes`/`conflicts_with` on `architecture`, `policy` or `decision` types (`mcp.go:1150-1168`). Detection failure never rolls back the save; it is reported as `candidate_detection_status: incomplete`. `mem_compare` stores a verdict for two arbitrary ids. A CLI path (`engram conflicts scan --semantic`) can run an external LLM CLI as judge (`ENGRAM_AGENT_CLI`).

## 3. Tool surface (MCP)

Registered in `internal/mcp/mcp.go:490-1270`, `consolidate.go:22`, `session_finalize.go:16`. Core/deferred lists: `mcp.go:347-363`. Profiles: `mcp.go:260-296` (`engram mcp --tools=agent` gives 23 tools; default `all` gives 27).

### Core (always loaded, 9)

| Tool | Purpose | Key parameters |
| --- | --- | --- |
| `mem_save` | Save one observation; upsert when `topic_key` is set | `title`*, `content`, `type`, `scope`, `topic_key`, `project`, `session_id`, `org`, `capture_prompt`, `project_choice_reason`, `recovery_token` |
| `mem_search` | FTS search, compact previews | `query`*, `type`, `project`, `all_projects`, `scope`, `org`, `match_mode` (`all`/`any`), `response_format`, `limit` |
| `mem_context` | Recent sessions and observations for a project | `project`, `scope`, `max_bytes`, `older_history`, `compact` |
| `mem_get_observation` | Full content by id, optional version history | `id`*, `include_history`, `history_cursor`, `project` |
| `mem_session_summary` | Structured end-of-session summary | `content`*, `session_id`, `project`, recovery fields |
| `mem_save_prompt` | Store a user prompt | `content`*, `directory`/`cwd`, `session_id`, `project`, recovery fields |
| `mem_current_project` | Detect project from cwd; never errors | `directory` / `cwd` |
| `mem_judge` | Verdict on one pending conflict | `judgment_id`*, `relation`*, `reason`, `evidence`, `confidence` |
| `mem_compare` | Persist an externally judged verdict for two ids | `memory_id_a`*, `memory_id_b`*, `relation`*, `confidence`, `reasoning`, `model` |

### Deferred, agent profile (14)

| Tool | Purpose |
| --- | --- |
| `mem_update` | Patch an observation by `id`; requires `expected_project`; supports `find`/`replace` |
| `mem_review` | `action=list` overdue reviews, `action=mark_reviewed` |
| `mem_pin` / `mem_unpin` | Local-only pin that raises context priority (not synced) |
| `mem_suggest_topic_key` | Suggest a stable key from `type`, `title`, `content` |
| `mem_session_start` | Register a caller-provided session id (`id`, `directory`) |
| `mem_session_end` | Mark a session ended, optional summary |
| `mem_session_finalize` | Atomic summary plus close |
| `mem_capture_passive` | Extract a `## Key Learnings:` section into observations |
| `mem_search_prompts` | Search stored prompts, full content |
| `mem_list_projects` | All projects with counts |
| `mem_doctor` | Read-only diagnostics (same envelope as `engram doctor --json`) |
| `mem_judge_many` | 1..32 verdicts in one call |
| `mem_consolidate` | Preview/confirm atomic curation of several observations |

### Deferred, admin profile only (4)

`mem_delete` (soft by default, `hard_delete`), `mem_stats`, `mem_timeline` (neighbours of an observation in its session), `mem_merge_projects` (destructive rename/merge).

Outside MCP, the same store is reachable through the HTTP API on port 7437 (`engram serve`; `DOCS.md` "sessions", `docs/HTTP-AGENT-WORKFLOWS.md`) and the CLI (`engram search|save|context|timeline|export|import|projects|doctor`).

## 4. Project resolution

### Detection order

`internal/project/detect.go:178-262`, for a given directory:

1. **Config**: nearest `.engram/config.json` with `project_name` (source `config`). An invalid file is an error, not a fallback.
2. **Git binding**: if inside a repository, a per-clone identity file `engram-project-identity.json` in the Git common directory (shared by linked worktrees) holds the project name. It is created on first use from the `origin` remote's repository name, or without a remote from the repository root (sources `git_remote`, `git_root`; `detect.go:263-345`, `internal/project/identity.go:19`). The remote is only consulted at creation, so renaming the remote later does not rename the project.
3. **Single child repo**: the directory is not a repo but contains exactly one child repo: auto-promote (source `git_child`, with a warning).
4. **Multiple child repos**: `ErrAmbiguousProject`, empty project, `available_projects` = child names (source `ambiguous`).
5. **Fallback**: directory basename (source `dir_basename`). The child scan has a 200 ms budget (`detect.go:101`).

Process-level override, applied before cwd detection: `engram mcp --project NAME`, then `ENGRAM_PROJECT` (`engram --help`, `mcp.go:3094-3104`). Write paths additionally require an explicit project for untracked children of the home directory (`RequireExplicitHomeProject`, `mcp.go:3062-3068`).

Important: the MCP server uses **its own process working directory** (`os.Getwd()`, `mcp.go:3079`, `1308`). That is fixed when the host launches `engram mcp`. An agent that later works in another repository does not change it. Only `mem_current_project` and `mem_save_prompt` accept a `cwd`/`directory` argument; `mem_save` does not.

### Write precedence

`resolveSaveWriteProjectForSession`, `mcp.go:3221-3395`:

1. If `session_id` is given and known, load the session's project and ownership mode.
2. If an explicit `project` is given: normalize it, then check it against the session (`sessionProjectResolutionError`, `mcp.go:3046-3058`). It is accepted only if it is an existing project, matches the session, matches the repo config, or comes through ambiguous-project recovery; otherwise `unknown_project`.
3. If no explicit project but the session has one: use the session's project (source `session`), regardless of cwd.
4. Otherwise detect from cwd.

When `session_id` is omitted, the server picks one: the host-bound session (a file written by the host's SessionStart hook under `<data dir>/host-sessions/<pid>.json`), else the single active runtime session for that project and directory, else a deterministic `manual-save-<project>` session; several live candidates are an error, not a recency guess (`mcp.go:3905-3966`).

### `ambiguous_project`

Fires when cwd detection hits case 4 above and no override, config or usable session resolves it (`mcp.go:3667`). The error envelope carries `available_projects` and a `recovery_token` valid for 5 minutes (`internal/mcp/activity.go:14`). Expected client behaviour (`mcp.go:3848`, and the local protocol block): ask the user to pick exactly one value, then retry the same write tool with `project=<choice>`, `project_choice_reason=user_selected_after_ambiguous_project` and the token. The choice is ignored when detection is not actually ambiguous, "so agents cannot drift writes to arbitrary buckets" (`mcp.go:3148-3150`). Alternatives: run from inside the target repo, or add `.engram/config.json`.

### `session_project_mismatch` — the cross-repository failure

Message: `Session "<id>" belongs to project "X", but request targeted "Y"` (`mcp.go:3762-3768`).

Exact cause, as found in source:

1. At SessionStart the Claude Code plugin registers the host session with `ownership_mode: project_owned`, bound to the project of the starting directory, X (`docs/PLUGINS.md` "On session start"; `plugin/claude-code/scripts/session-start.sh:47-54`). "Claude keeps an existing registered owner; only first registration requires inspection" (`docs/PLUGINS.md:33`).
2. A `PreToolUse` hook (`engram hook claude-pre-tool-use`, `plugin/claude-code/hooks/hooks.json`) rewrites the input of every Engram write tool and **forces `session_id` to the host session id**, replacing whatever the model supplied (`cmd/engram/hook_claude.go:482-525`).
3. The agent moves to repository Y and, following the protocol, passes `project: "Y"`.
4. `sessionProjectResolutionError(session, "X", "project_owned", "Y")` returns the mismatch error: the session has a project, it differs, and the mode is not `shared` (`mcp.go:3046-3056`). The store enforces the same rule a second time (`store.go:12075-12083`).
5. If the agent instead omits `project`, step 3 of the write precedence sends the memory to X, silently misfiled.

So within one Claude Code session there is no MCP argument that writes to Y. The server hint — "use a project that matches the existing session, or omit session_id and write to a different project" (`mcp.go:3870`) — cannot be followed by the model, because the hook re-injects the session id. This is by design: a session is an ownership boundary, and attribution comes from the host, not the model.

What a client is expected to do:

- Start a new host session in repository Y (new session, new owner). This is the documented answer for Pi's equivalent warning (`plugin/pi/README.md:960`).
- Or write outside the session with the CLI: `engram save <title> <msg> --project Y`, which uses the independent `manual-save-Y` session (wording from `mcp.go:3959`).
- Reads are not affected: `mem_search` / `mem_context` with `project: "Y"` work from any session.
- The Pi adapter solves it properly: when a write targets another project it registers a derived **satellite session** `<runtimeID>@<project>`, `project_owned`, no directory, `isolated: true`, and writes through it (`plugin/pi/README.md:937-947`, `DOCS.md:388`). The Claude Code adapter has no equivalent in the code read. A session of unclassified legacy ownership fails with `session_project_ownership_ambiguous` instead and needs `engram projects rescue-ownership`.

Not verified: the installed 3.7.2 binary was not traced, only the repository head one week after that release; the logic above is assumed unchanged in that window.

## 5. Session lifecycle and hooks

Claude Code plugin (`plugin/claude-code/hooks/hooks.json`, `docs/PLUGINS.md:222-250`):

| Event | Behaviour |
| --- | --- |
| SessionStart (`startup|resume|clear|fork`) | Ensure `engram serve` is running; register the session (`resume: true`, `project_owned`); import Git-synced chunks if `.engram/manifest.json` exists; inject the Memory Protocol text plus `GET /context?compact=1&pinned=20&max_bytes=16384`; a second exec-form hook publishes the host-process binding |
| SessionStart (`compact`) | Inject prior context and instruct the agent to call `mem_session_summary` first |
| UserPromptSubmit | First prompt: inject a ToolSearch instruction to load deferred tools. Later prompts: ask `POST /prompts/capture-decision`, store the prompt if allowed; nudge to save when there has been no save for 15 min in a session older than 5 min, debounced 900 s. On Windows Git Bash the path is builtin-only and skips prompt persistence and nudges |
| PreToolUse (Engram write tools) | Force the authoritative `session_id`; `onFailure: block` |
| SubagentStop / PostToolUse `SubagentHandback` | POST the subagent's final text to `/observations/passive` |
| SessionEnd | Mark the session (or its live continuation) ended; fail-open, 1 s budgets |

Passive capture is narrow: the server extracts only a `## Key Learnings:` / `## Aprendizajes Clave:` section with bulleted or numbered items, one observation per item (`store.go:14200-14261`). Without that heading nothing is saved.

Resume: an ended session id is never reopened; the core creates a `<id>:resume:N` continuation in one transaction (`docs/ARCHITECTURE.md` "Session Lifecycle").

### Wiring on this machine (verified, no values read)

- Plugin `engram@engram` is enabled in `~/.claude/settings.json`; cached plugin versions 0.1.21-0.1.23. Hooks come from the plugin, not from a `hooks` block in `settings.json`.
- A direct MCP registration also exists in `~/.claude.json`: name `engram`, command `engram`, args `mcp --tools=agent`, no env keys. Tools therefore appear under the `mcp__engram__` prefix; `settings.json` pre-allows both that prefix and `mcp__plugin_engram_engram__`.
- `~/.claude/CLAUDE.md` lines 67-107 hold the `gentle-ai:engram-protocol` block, written by a separate tool (gentle-ai), not by Engram.

## 6. Search

`internal/store/store.go:5872-6320`.

- Query handling: each whitespace term is quoted (`sanitizeFTS`, `14155-14168`), so FTS operators are not available to callers; terms are ANDed (`match_mode=all`) or ORed (`any`). Query cap 65,536 bytes.
- Tokenizer: trigram with diacritics removed, so substring and accent-insensitive matches work, but terms shorter than 3 characters cannot use the index. Those queries fall back to an escaped `LIKE` scan over six columns with rank 0 (`hasShortFTSTerm`, `buildSearchLIKEQuery`).
- Topic-key shortcut: a query containing `/` is first matched exactly against `topic_key`, ordered by `updated_at`.
- Ranking: `bm25(observations_fts, 5.0, 1.0, 0, 0, 0, 3.0)` — title 5, content 1, topic key 3 — multiplied by `1 + 0.10 (pinned) + 0.06 * recency + 0.04 * stability`, where recency halves at 30 days since last seen and stability grows with `revision_count + duplicate_count` (`store.go:442-449`, `6206-6224`).
- Filters: `type`, `project` (case-insensitive), `scope`, `org`; soft-deleted rows excluded. Default scope is the current project; `all_projects=true` is explicit.
- Limits: default 10, maximum 20. Results are 300-character previews with a `truncated` flag; full text needs `mem_get_observation` ("progressive disclosure", `docs/ARCHITECTURE.md`).
- No vector or hybrid search.

## 7. Sync and cloud (overview)

Two independent mechanisms:

- **Git sync**: `engram sync` exports new memories as compressed chunks plus a manifest into the repository's `.engram/` directory; `engram sync --import` reads them back. Teams share memory by committing those files (`engram --help`, `internal/sync/`).
- **Engram Cloud**: `engram cloud serve` is a self-hosted server (Postgres via `ENGRAM_DATABASE_URL`, browser dashboard, bearer token plus `ENGRAM_JWT_SECRET`, mandatory project allowlist `ENGRAM_CLOUD_ALLOWED_PROJECTS`). Clients configure a server URL (`engram cloud config`), enrol each project explicitly (`engram cloud enroll`, table `sync_enrolled_projects`), then run `engram sync --cloud --project P` or enable background autosync with `ENGRAM_CLOUD_AUTOSYNC=1` (`docs/engram-cloud/README.md`, `engram --help`).

Mechanics: every local write appends to the `sync_mutations` journal; the autosync manager (lease-guarded goroutine inside `engram serve` / `engram mcp`, 500 ms debounce) pushes batches of up to 100 mutations to `POST /sync/mutations/push` and pulls from `GET /sync/mutations/pull`, filtered server-side by enrolment (`docs/ARCHITECTURE.md:317-352`). Payloads are sessions, observations, prompts, relations and tombstones for enrolled projects; local-only columns (pins, provenance, embeddings, leases) are excluded per schema comments. The transport envelope is gzip, explicitly "not encryption"; confidentiality depends on HTTPS (`docs/engram-cloud/README.md:80-93`).

Failure signals are reason codes surfaced by `engram cloud status` / `GET /sync/status`: `blocked_unenrolled`, `paused`, `auth_required`, `transport_failed`, among others (`internal/cloud/constants`). Network work never holds the SQLite write lock, so a dead server does not block local saves. The troubleshooting guide documents several journal-repair procedures (`docs/engram-cloud/troubleshooting.md`), which indicates that stuck journals are a real operational mode. The cloud was not exercised in this research.

## 8. Integration cost

Prompt text an agent carries to use Engram as wired here:

| Piece | Size | Source |
| --- | --- | --- |
| MCP server instructions (core/deferred list, save rule, delivery guarantee, conflict surfacing) | ~1.5 KB | observed in session; `mcp.go:347-420` |
| SessionStart protocol injection | ~3.3 KB, plus up to 16 KB of memory context | `session-start.sh:163-212` |
| `gentle-ai:engram-protocol` block in user CLAUDE.md | ~2.6 KB | local file, lines 67-107 |
| Plugin memory skill (on demand) | 6.6 KB | `plugin/claude-code/skills/memory/SKILL.md` |
| Tool schemas | 9 core tool definitions always loaded; `mem_save` alone carries a ~2 KB description | `mcp.go:562-587` |
| First-prompt ToolSearch bootstrap | ~2 KB, once | `user-prompt-submit.sh:87` |

A "slim" protocol mode exists (`engram protocol-mode <agent>`), not measured here.

Runtime requirements: the binary on PATH, a local HTTP daemon for hooks (port 7437), `bash`/`curl`/`jq` for the Claude hook scripts (with a degraded builtin-only path on Windows), and write access to the data directory.

Failure modes, observed or documented:

- Cross-project writes refused in one session (section 4). Observed on this machine.
- Silent misfiling when the project is omitted after changing repository (section 4, inferred from the precedence code).
- Project identity depends on where the MCP process was launched, not where the agent is working.
- `ambiguous_project` when launched from a parent folder of several repos; needs a user round-trip and a 5-minute token.
- Protocol rules are duplicated across four places (server instructions, hook injection, CLAUDE.md block, skill) maintained by two different tools; they can disagree. For example, the server says `mem_session_summary` is for "significant explicit closure" only, while the local block says to call it "before saying done".
- Conflict surfacing adds extra tool calls (and possibly a user question) after saves.
- Windows: hook scripts avoid forking under Git Bash, dropping prompt capture and save nudges (`user-prompt-submit.sh:27-31`); the changelog's unreleased section lists a Windows hook recovery fix.
- Version coupling between core binary, plugin assets and Pi companion package (`docs/RELEASE-POLICY.md`, `plugin/pi/README.md` "Quick start").

## 9. Depend on it, embed it, or reimplement it

Facts relevant to a single-package ecosystem on Pi:

- A first-party Pi adapter already exists: npm package `gentle-engram` 0.8.0 (MIT), a Pi extension exposing native `mem_*` tools over the Engram HTTP server, with peer dependencies on `@earendil-works/pi-coding-agent` and `@earendil-works/pi-tui` (`plugin/pi/package.json`). It needs the Go binary installed separately and is 177 KB of TypeScript in one file.
- The Go core cannot be linked into a TypeScript package; "embedding" means shipping or downloading a per-platform binary and managing a daemon.
- The essential model is small: four tables, two FTS5 indexes, one ranking expression, a topic-key upsert, a dedupe window. The ranking formula and schema are fully visible in source and MIT-licensed.
- The bulk of the code handles things a single-user, single-agent tool may not need: multi-agent session attribution, ownership repair, cloud replication, tombstones, legacy migrations, fourteen agent installers.

| Option | Gains | Costs |
| --- | --- | --- |
| **Depend** (use `gentle-engram` + binary) | Shared memory with Claude Code, Codex and others on the same machine; cloud sync and dashboard; maintained upstream; satellite sessions already solve cross-project writes on Pi | Second install step and a background daemon; version pairing between binary and companion; fast release cadence; large prompt and behaviour surface not under your control; not a single package |
| **Embed** (bundle the binary, own thin Pi extension over its HTTP API) | Single install experience; upstream storage, search and sync kept; own tool descriptions and protocol text | Per-platform binaries in the package; daemon lifecycle and upgrades become your problem; must track the HTTP contract and its ownership rules (`session_project_conflict`, isolated registration capability) |
| **Reimplement** (own SQLite/FTS5 store in TypeScript) | True single package; only the concepts needed; project and session semantics designed for Pi from the start; small prompt | No interoperability with existing Engram data unless import/export of its JSON format is added; no cloud sync; must re-solve dedupe, upserts, identity and migration correctness that upstream covers with ~200k lines of tests |

Opinions, labelled as such:

- The concepts worth carrying over regardless of route are: agent-curated saves with a fixed content shape, `topic_key` upserts with version history, project/personal/global scope, compact search results with a separate full-read call, and soft delete.
- The concepts to treat with caution are the session-as-ownership-boundary rule and cwd-at-launch project identity; both produced the failure observed here, and upstream needed a satellite-session mechanism to relax the first.
- If interoperability with memories already stored by Engram matters, depending on or embedding it is the only route that preserves it without a migration; `engram export` / `import` (JSON) is the documented bridge.

## 10. Verified versus inferred

Verified from source or CLI: license, schema, tool list and parameters, detection order, write precedence, both error paths, hook wiring, search query and constants, local registration (names and command only).

Inferred or not verified:

- That 3.7.2 behaves identically to the repository head for the mismatch path (head is one week newer; shallow clone, no tag diff).
- That the embedding columns are unused at runtime (based on grep, not on execution).
- Cloud behaviour, enrolment and failure modes: documentation and code reading only; no server was contacted.
- Exact payload contents of sync mutations: read from schema and docs, not from captured traffic.
- Prompt sizes are byte counts of source text, not token counts; the "slim" protocol mode was not measured.
- `TRADEMARKS.md` terms (relevant if the name "Engram" were reused) were not reviewed.
- The contents of the local memory database were deliberately not read.
