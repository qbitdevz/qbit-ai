# Engram — prior-art reference

Research date: 2026-11-24 (amends the 2026-11-20 document). Source read: `github.com/Gentleman-Programming/engram` at the **tag v3.7.2** (commit `c6ba9e3`, 2026-11-14), plus `gentle-shell` at tag v5.0.0 for the Pi companion management, plus the installed CLI `engram 3.7.2` (`engram version`, `engram --help`; nothing else was run, the user's Engram database was not opened).

Citation convention: paths are relative to the `engram/` clone unless prefixed `gentle-shell/`; the Pi package lives in `plugin/pi/` (name `gentle-engram`, version 0.8.0, `plugin/pi/package.json`). `file:line` refers to the tag. Token figures are bytes divided by four (an estimate, not a tokenizer count). No network service was contacted; no credential or database content is quoted.

## Changes since the earlier document

Corrections (the earlier statement was wrong or imprecise):

| # | Earlier statement | Now | Evidence |
| --- | --- | --- | --- |
| C1 | Source was `main` at `72e8e18`; the mismatch path was "assumed unchanged" at 3.7.2 | Everything below is read at tag v3.7.2. About 25 spot-checked line citations of the earlier document (mcp.go, detect.go, store.go) land on the same code, and the mismatch path is unchanged. The "one week newer" caveat is closed | `git describe` on the clone = `v3.7.2` |
| C2 | Size ~81.9k non-test / ~201k test lines; `store` 23.4k | 81,724 non-test / 200,066 test lines in all Go; `internal/store` 23,328 / 56,552 | `wc -l` (section 9) |
| C3 | Content truncated at "50,000 characters" | The limit is **50,000 bytes** (`len`), cut back to a UTF-8 boundary, with the suffix `... [truncated]` | `store.go:890`, `5112-5133` |
| C4 | Topic-key upsert is on `project + scope + topic_key` | It is on `topic_key + project + scope + org` (org is part of the key). The key is lowercased, whitespace becomes `-`, cut at 120 bytes. The upsert also **reassigns the row's `session_id`** to the saving session and always writes the prior state to `observation_versions` | `store.go:4462-4505`, `14053-14062` |
| C5 | Dedupe on hash + project + scope + type + title | Also `org`. The hash is sha256 of the lower-cased, whitespace-collapsed content | `store.go:4524-4535`, `14072-14076` |
| C6 | "27 tools: 9 core, 18 deferred"; the agent profile has "14 deferred" including `mem_search_prompts` and `mem_list_projects` | "Core" is only the 9-name list used in the server instruction text. The wire-level `defer_loading` flag is set on **16** tools; `mem_search_prompts` and `mem_list_projects` are **not** deferred. Agent profile 23 = 11 immediate + 12 deferred; the second profile adds 4 | `mcp.go:347-363`, `535-552`, `1111-1128`; `consolidate.go:24`; `session_finalize.go:21` |
| C7 | A garbled redaction placeholder where the second profile's name should be (tool table and CLI text) | It is the `ProfileAdmin` profile (6 tools: `mem_judge_many`, `mem_session_finalize`, `mem_delete`, `mem_stats`, `mem_timeline`, `mem_merge_projects`); the CLI help names it with the lowercase form of that word | `mcp.go:283-290`, `engram --help` |
| C8 | Project normalization "collapsed separators" | NFC, lower-case, trim, then only runs of `-` and runs of `_` are collapsed (mixed `-_` stay). Implemented in the `project` package, not in `store.go` | `internal/project/resolution.go:127-136`, `store.go:13915-13925` |
| C9 | "Every local write appends to `sync_mutations`" | A local write is journaled **only when its project is enrolled** for cloud sync; an unenrolled project accumulates no journal rows (enrolment backfills once) | `store.go:11875-11935` |
| C10 | Search: "default scope is the current project" | The default is a **project filter** (the detected project); no scope filter unless one is given. `scope=personal` without an explicit project clears the project filter | `mcp.go:1401`, `2248` |
| C11 | Short-term fallback described per term; no cap | If **any** term has fewer than 3 characters the whole query leaves FTS for a `LIKE` scan on six columns (rank 0, ordered by `updated_at`), capped at 768 terms. The `/` topic-key shortcut compares the raw query string and its hits are placed first (rank -1000) | `store.go:5872-6040`, `6259-6270`, `6290-6335`, `store.go:51` |
| C12 | Review dates "3, 6 or 12 months by type" | Exact map: `preference`, `config` 3; `decision`, `discovery`, `pattern` 6; `policy`, `architecture`, `bugfix` 12; other types none. Set at insert only, never on upsert | `store.go:434-466`, `session_finalize.go:101-122` |
| C13 | Passive capture "narrow" | Header regex `##`/`###` + `Aprendizajes [Clave]` / `Key Learning(s)` / `Learning(s)`; the **last** matching section only; numbered items win over bullets; each item needs ≥20 bytes and ≥4 words; stored as type `passive`, 60-byte title, scope `project`, deduplicated by hash across the project (not the session) | `store.go:14189-14330` |
| C14 | Conflict candidates "an FTS query for similar observations" | OR of the quoted title words, default FTS5 rank (not the weighted one), `rank <= 0`, limit 3, excluding rows with an already **judged** relation; MCP saves add a relevance gate (same `topic_key`, or at least two shared significant title words). Pending rows are inserted only if no relation exists between the pair in either direction | `relations.go:1123-1165`, `381-520`, `candidate_relevance.go:44-105`, `mcp.go:1772-1779` |
| C15 | Pi package "177 KB in one file", "exposing native `mem_*` tools over the HTTP server" | Confirmed size (`index.ts` 176,900 bytes, 3,377 lines) but incomplete: four helper modules and a CLI add 17.9 KB. The package registers 23 tools (the agent profile), hooks 7 Pi events, injects a 5,978-byte protocol, and pins a runtime contract `engram.pi-http-runtime/v1` checked by gentle-shell | section 7 |
| C16 | "Only `mem_current_project` and `mem_save_prompt` accept a `cwd`" | True of the **MCP** server. The Pi-native `mem_save`, `mem_save_prompt`, `mem_session_summary` and `mem_session_finalize` also accept `cwd` and resolve it through `/project/current` | `plugin/pi/index.ts:2022-2045`, `plugin/pi/README.md:928-940` |
| C17 | `session_project_mismatch` doc line `plugin/pi/README.md:960`; store rule `store.go:12075-12083` | Line drift only: README row is `:951`; store rule is `store.go:12076-12084`. `SKILL.md` is 6,097 bytes (earlier 6.6 KB) | `wc -c`, `grep -n` |
| C18 | `TRADEMARKS.md` "not analysed" | Read: the names Engram, Engram Cloud and `engram` are marks of Alan Buscaglia; truthful nominative references and "compatible with" statements are allowed; forks and modified distributions need a distinct primary name; confusingly similar product, package or domain names need written permission; the policy does not change the MIT licence | `TRADEMARKS.md` |

Extensions (new material, no earlier claim contradicted): storage model with write and update paths (section 2), exact retrieval algorithm and quality limits (section 3), CLI/MCP/HTTP surfaces with the Pi runtime contract (section 4), the Pi integration in depth (section 7), code size by area (section 9), and the closing section on reusable ideas.

Not changed: licence (MIT), identity-detection order, write precedence, the `session_project_mismatch` analysis, the Claude Code hook table, cloud overview, the machine-wiring facts (carried over, not re-read, see section 11).

## Summary

1. Engram is a single Go binary that gives coding agents persistent memory: SQLite + FTS5 storage, an MCP stdio server, a local HTTP API (127.0.0.1 only), a CLI and a TUI.
2. Licence is **MIT** (`LICENSE:1-3`). The name is a separate matter: see C18.
3. The data model is small at its core (sessions, observations, versions, prompts, relations) and large at its edges (sync journals, tombstones, provenance, cloud upgrade state, 21 tables plus two FTS5 virtual tables).
4. The agent decides what to save. Saves are structured text with a `type`, `scope`, optional `org` and optional `topic_key` (upsert key).
5. The MCP surface is 27 tools; the `agent` profile exposes 23. The HTTP API has 53 routes. The Pi package talks HTTP only and registers its own 23 tools.
6. Project identity is resolved from the working directory (config file, then a per-clone Git binding, then child-repo scan, then basename), never from free text.
7. A session is an ownership boundary: `project_owned` sessions refuse writes to another project (`session_project_mismatch`). Pi works around it with satellite sessions; the Claude Code adapter does not.
8. Retrieval is lexical only: FTS5 trigram, BM25 with column weights and small pin/recency/stability boosts, hard cap 20. `mem_context` is not ranked by relevance, only by recency.
9. Cloud sync is optional, self-hosted, per-project and explicit; local SQLite stays the source of truth.
10. About 5k of 82k non-test Go lines are the actual store/search core; identity, ownership and sync together are about 35k (section 9).

## 1. Identity and maturity

| Item | Value | Evidence |
| --- | --- | --- |
| Repository | https://github.com/Gentleman-Programming/engram | `plugin/pi/package.json` |
| Licence | MIT, copyright 2026 Alan Buscaglia | `LICENSE:1-3` |
| Language | Go 1.26 (module `github.com/Gentleman-Programming/engram/v3`) | `go.mod:1-3` |
| Storage | SQLite via `modernc.org/sqlite` v1.58 (pure Go, no cgo); Postgres via `pgx` only for the cloud server | `go.mod` |
| Other deps | `mark3labs/mcp-go` v0.44 (MCP), Bubble Tea (TUI), `a-h/templ` (dashboard) | `go.mod` |
| Size | 81,724 non-test and 200,066 test Go lines; see section 9 | `wc -l` |
| Release | v3.7.2, commit date 2026-11-14 (same as installed `engram version`) | `git log -1`, `engram version` |
| Activity (from `gh`, previous pass; not re-queried, no network) | 8,249 stars, 831 forks, 73 open issues, 100+ releases, created 2026-02-16 | earlier document |

Maturity reading (opinion): very active and heavily tested (test code is 2.4x the product code), but fast-moving. The contract changes often; the repository carries release-pair and compatibility procedures (`docs/RELEASE-POLICY.md`, `docs/bundled-upgrade.md`) and gentle-shell pins a digest of the core's HTTP contract (section 7.6).

Database location: `engram.db` under the data directory, default `~/.engram`, overridable with `ENGRAM_DATA_DIR` (`engram --help`). Connection pragmas: `busy_timeout(5000)`, `journal_mode(WAL)`, `synchronous(NORMAL)`, `foreign_keys(1)` (`store.go:1215-1218`); write transactions use an immediate lock (`_txlock=immediate`, `store.go:1205-1213`). Schema versioning is `PRAGMA user_version` with `schemaVersion = 1` (`store.go:1270`), not a numbered ladder: `migrate()` (`store.go:1460`) is a set of idempotent `CREATE ... IF NOT EXISTS` and "add column if missing" steps, serialized by a `.migrate.lock` file and a generation fence; a database with a newer `user_version` is left untouched (`store.go:1273-1310`).

## 2. Storage model

### 2.1 Tables and indexes

Schema source: `store.go:1468-1707` (base), `1784-1798` and `1845-2070` (later additive steps). 21 tables plus two FTS5 virtual tables (counted from `CREATE TABLE` in `store.go:1468-2070`).

**Content tables**

| Table | Columns that matter | Indexes |
| --- | --- | --- |
| `sessions` | `id TEXT PK` (opaque, caller-provided), `project NOT NULL`, `ownership_mode` (`shared`/`project_owned`), `directory`, `started_at`, `ended_at`, `summary`, `runtime_lease_expires_at` (local liveness), `local_creation_project` | `idx_sessions_project`, `idx_sessions_project_lower` |
| `observations` | `id INTEGER PK AUTOINCREMENT`, `sync_id` (portable id), `session_id` (FK), `type`, `title`, `content`, `tool_name`, `project`, `scope` (default `project`), `topic_key`, `normalized_hash`, `revision_count`, `duplicate_count`, `last_seen_at`, `pinned`, `created_at`, `updated_at`, `deleted_at` (soft delete), `review_after`, `superseded_by_sync_id`, `expires_at`, `org`, `embedding`, `embedding_model`, `embedding_created_at` | `idx_obs_session`, `_type`, `_project`, `_created`, `_scope`, `_sync_id`, `_project_lower`, `_topic (topic_key, project, scope, updated_at DESC)`, `_deleted`, `_dedupe (normalized_hash, project, scope, type, title, created_at DESC)`, `_org` |
| `observation_versions` | `observation_id` (FK, cascade), `title`, `content`, `version`, `created_at`, `UNIQUE(observation_id, version)` | the unique key |
| `user_prompts` | `id`, `sync_id`, `session_id`, `content`, `project`, `created_at`, plus `source_inbox_id` and `local_creation_*` identity columns for idempotent capture | `idx_prompts_session`, `_project`, `_created`, `_project_lower`, `_sync_id`, unique `(session_id, source_inbox_id)` |
| `memory_relations` | `sync_id UNIQUE`, `source_id`/`target_id` (observation `sync_id`s), `relation` (default `pending`), `reason`, `evidence`, `confidence`, `judgment_status`, `marked_by_*`, `session_id`, `superseded_at`, `superseded_by_relation_id`. No uniqueness on the pair: disagreeing actors are allowed | `idx_memrel_source`, `_target`, `_supersede`, `_status_created` |
| `project_aliases` | `(kind IN ('key','cwd'), alias_key) -> project` | primary key |
| `observations_fts` | external-content FTS5 over `title, content, tool_name, type, project, topic_key`, `tokenize='trigram remove_diacritics 1'`, kept in sync by four triggers (`obs_fts_insert/delete/update/update_insert`) | `store.go:1688-1708`, `3246-3310` |
| `prompts_fts` | same tokenizer over `content, project`, four triggers | same |

**Support tables (local bookkeeping, sync, cloud upgrade)**: `session_finalizations`, `capture_project_provenance` (local-only retry journal), `prompt_tombstones`, `prompt_source_confirmations`, `sync_delete_tombstones` and `sync_delete_tombstone_remote_floors`, `review_clear_events`, `sync_chunks`, `sync_chunk_delete_evidence`, `sync_state`, `sync_mutations` (outbound journal, indexes on `(target_key, seq)`, pending, lookup, transport, project), `sync_enrolled_projects`, `sync_apply_deferred`, `cloud_upgrade_state`, `observation_save_operations` (idempotency ledger for saves).

**Embeddings** are reserved columns: apart from the migration list (`store.go:1836-1838`) and a comment (`store.go:14835`) nothing reads or writes them (grep of `internal/`). Inferred: semantic search is planned, not shipped.

### 2.2 What `mem_save` writes (`AddObservationWithResult`, `store.go:4390-4577`)

All inside one write transaction (`withWriteTimings`, retried on SQLite busy):

1. Normalize the project; strip `<private>...</private>` to `[REDACTED]` in title and content; truncate content to 50,000 bytes; reject an empty title (post-strip) or empty content; normalize scope (anything but `personal`/`global` becomes `project`) and topic key.
2. If an `operation_id` was supplied, look it up in `observation_save_operations`: same fingerprint returns the original id without writes ("replayed"); different fingerprint is a conflict. This is what makes a retried save safe (the Pi package uses it, section 7.5).
3. `resolveWriteProjectTx` checks the session: the write project must match the session's project unless the session is `shared`; an unowned legacy session adopts the project (journaled) unless it already parents a record of another project (`store.go:12137-12200`).
4. **If `topic_key` is set** and a live row exists with the same `topic_key + project + scope + org`: copy the old title and content into `observation_versions` (next version number), then `UPDATE` the same row in place: new `session_id`, `type`, `title`, `content`, `tool_name`, `org`, hash, `revision_count + 1`, `last_seen_at`, `updated_at`. `review_after` is not recomputed.
5. Else, if an identical row (hash + project + scope + org + type + title, not deleted) was **created within 15 minutes**: only `duplicate_count + 1`, `last_seen_at` and `updated_at` change; no new row.
6. Else `INSERT` a new row (`newSyncID("obs")`, `revision_count = duplicate_count = 1`) and, for types in the decay map, set `review_after` (now + 3, 6 or 12 months; C12). Record the project provenance.
7. Every branch ends by writing the idempotency ledger row (when an operation id exists) and enqueueing a sync mutation (a no-op for unenrolled projects, C9).

After the commit, the MCP handler adds the optional prompt capture for the same save (`capture_prompt`), a similar-title warning, a path warning, a suggested topic key when none was given, and the conflict-candidate step of section 2.6 (`mcp.go:1740-1800`). MCP writes pass through a serialized queue of 32 slots (`internal/mcp/write_queue.go:12`).

### 2.3 What `mem_update` writes (`updateObservation`, `store.go:5483-5600`)

By id, with a mandatory `expected_project` (`ValidateExpectedProject`); optional `find`/`replace` literal replacement bounded by the 50,000-byte limit and mutually exclusive with `content`. The project is immutable (`ErrObservationProjectImmutable`). A version row is written **only when title or content changes**; metadata-only changes (type, scope, topic key) write none. `revision_count` always increments, `updated_at` moves, the hash is recomputed, and a sync mutation is enqueued. There is no dedupe window and no conflict-candidate step on update. Changing `topic_key` through update can re-point a row to a key that another row already holds; no uniqueness is enforced (the upsert simply picks the most recently updated match).

### 2.4 Other writes

- **Delete**: soft by default (`deleted_at`), `hard_delete` removes the row; versions survive a soft delete (`store.go:5651-5760`, `12889-12915`).
- **Pin / unpin**: local-only flag, excluded from sync payloads (`store.go:761-765`, schema comment).
- **Session end / summary**: `EndSession(id, summary)`; `mem_session_finalize` writes the summary observation and ends the session atomically with a local retry journal (`session_finalize.go`, `internal/store/store.go:3967`).
- **Prompts**: `user_prompts` rows, idempotent through `source_inbox_id`; prompts carry the same project and session ownership as observations.
- **Resume**: an ended session id is never reopened; the core creates `<root>:resume:N` in one transaction (`store.go:3649`). Runtime sessions carry a 30-minute local lease (`store.go:3574`).

### 2.5 Concepts

- **Project**: a normalized string (C8). There is no projects table; a project exists when rows reference it. `project_aliases` maps legacy keys and cwds.
- **Scope**: `project` (default), `personal`, `global` (`store.go:13900-13908`). `org` is a separate free-text grouping axis stored on each observation and used in filters and in the topic-key identity.
- **Type**: free text. The tool description lists `decision, architecture, bugfix, pattern, config, discovery, learning`; default `manual` (`mcp.go:600`, `1660`). `session_summary`, `policy`, `preference` and `passive` are used by lifecycle code.
- **Topic key**: optional; the suggestion helper builds `family/segment` (family inferred from type, title and content; segment from the title, 120-byte cap, `store.go:14000-14050`). The key is identity only inside one `project + scope + org`.
- **Limits**: `MaxObservationLength` 50,000 bytes, `MaxContextResults` 20, `MaxSearchResults` 20, `DedupeWindow` 15 min (`store.go:886-907`).
- **Review lifecycle**: overdue rows report `state="needs_review"` but are never hidden or deleted; `mem_review` lists and marks them. `expires_at` exists and is never set.

### 2.6 Conflict / judgment flow

After a successful `mem_save`, `FindCandidates` (`relations.go:381-520`) runs an FTS query built from the saved **title** (each word quoted, ORed), scoped to the same project and scope, excluding the row itself and any row with a *judged* relation to it, keeps only `rank <= 0`, orders by default FTS5 rank and limits to 3 (`defaultCandidateLimit`). MCP saves set `RequireSaveRelevance`: a candidate must share the `topic_key`, or at least two distinct significant title words after dropping a fixed stop list and generic verbs such as `add`, `fix`, `update`, `use` (`candidate_relevance.go:44-105`). Each surviving candidate gets a `pending` row in `memory_relations` unless any relation already exists for the pair in either direction, and is returned in `candidates[]` with a `judgment_id` and `judgment_required=true`. The agent then calls `mem_judge` (or `mem_judge_many`, 1..32) with `related | compatible | scoped | conflicts_with | supersedes | not_conflict`, optional reason, evidence and confidence. The tool text asks the agent to ask the user when confidence is below 0.7, or when the verdict is `supersedes` or `conflicts_with` on `architecture`, `policy` or `decision` (`mcp.go:430-436`, `1150-1168`). Detection failure never rolls back the save; it reports `candidate_detection_status: incomplete`. `mem_compare` stores a verdict for two arbitrary ids. `engram conflicts scan --semantic` can run an external LLM CLI as judge (`ENGRAM_AGENT_CLI`, `cmd/engram/llm.go`).

Search results carry relation annotations for rows that have judged relations (`SearchPreviewRelationsContext`, `store/search_projection.go:10`).

## 3. Retrieval

Two read paths for observations: **search** (`mem_search`, `GET /search`, `engram search`) and **context** (`mem_context`, `GET /context`, `engram context`). Prompts have their own search. All are lexical.

### 3.1 Search (`store.go:5872-6040`, `6205-6270`)

1. **Validation**: `match_mode` must be `all` (default) or `any`; the query is capped at 65,536 bytes (`store.go:45`); the project filter is normalized (C8). `limit` defaults to 10 and is clamped to 20 (`store.go:5897-5903`). The MCP layer then resolves the project: `all_projects=true` skips detection; `scope=personal` without an explicit project clears the project filter (C10) (`mcp.go:1375-1405`).
2. **Topic-key shortcut**: if the raw query contains `/`, rows with `topic_key = <query exactly>` (and the same type/project/scope/org filters, not deleted) are fetched first by `updated_at DESC` and placed ahead of everything else with rank -1000. The match is on the unnormalized string, so a different case or spacing misses it (inference from the code: the stored key is lower-cased, the query is not).
3. **Branch on term length**: if any whitespace-separated term has fewer than 3 runes, the query goes to a `LIKE '%term%'` scan over `title, content, tool_name, type, project, topic_key`, terms ANDed (or ORed for `any`), rank 0, ordered by `updated_at DESC`, with at most 768 terms. Otherwise FTS5.
4. **FTS query**: every term is wrapped in double quotes (`sanitizeFTS`, `store.go:14155-14168`), so FTS operators, column filters and prefix syntax are not available to the caller; terms are joined by space (AND) for `all`, or by ` OR ` for `any`. Because the tokenizer is trigram, each quoted term is a substring match of its own, not a word match.
5. **Ranking**: `bm25(observations_fts, 5.0, 1.0, 0, 0, 0, 3.0)`, i.e. title 5, content 1, topic key 3, other columns ignored, multiplied by `1 + 0.10*pinned + 0.06*recency + 0.04*stability`. `recency = 1 / (1 + days_since(last_seen_at or updated_at or created_at) / 30)`; `stability = n / (n + 4)` with `n = revision_count + duplicate_count` (`store.go:441-449`, `6205-6240`). BM25 is negative in SQLite, so the multiplier makes a pinned, fresh, often-revisited row sort earlier. Ties break on `sync_id`, then `id`.
6. **Filters**: `type`, `project` (case-insensitive, `LOWER(project)`), `scope`, `org`; soft-deleted rows excluded; no scope filter by default.
7. **What comes back**: for MCP, `SearchPreviewsContext` returns `id, sync_id, type, title`, a 300-byte `preview`, `truncated`, project, topic key, scope, org, `review_after`, `pinned`, `created_at`, plus relation annotations and a `state` (`active` or `needs_review`); full content needs `mem_get_observation` (progressive disclosure). `response_format=compact` returns a smaller projection. The HTTP `GET /search` returns full rows unless `response_format=compact` (`server.go:872-910`).
8. **Prompts**: `mem_search_prompts` uses `prompts_fts` (`bm25` default rank) with the same short-term fallback; it returns full prompt content.

### 3.2 Context (`FormatContextWithOptions`, `store.go:6513-6700`)

No query and no relevance ranking. For one project (and optional scope) it renders `## Memory from Previous Sessions` from: recent sessions (default 5, summaries cut at 200 bytes, with observation counts), recent user prompts (10, cut at 200), pinned observations (up to 20 in MCP, newest first), and recent unpinned observations (default 20, `created_at DESC`; 300-byte inline preview unless `compact`). `older_history` adds a bounded overview of older rows (2,048-byte budget, or a quarter of `max_bytes`). The whole result is capped by `max_bytes` (MCP default 16 KiB, ceiling 64 KiB; `mcp.go:2134-2167`) and cut at a UTF-8 boundary with a `[truncated]` marker; a "Memory stats" suffix (sessions, observations, up to 8 project names) is appended inside the budget (`mcp.go:2228-2300`). `scope=personal` without an explicit project returns personal memories across projects.

`GET /context/compaction?session_id=` renders `## Memory from This Session` for one persisted session only (its project is read from the store, never from the caller) with the session line, up to 10 prompts, pinned and up to 20 recent observations (`store.go:6720-6790`); the Pi package uses it after compaction.

### 3.3 Where the quality limits come from

- **Lexical only.** No embeddings, no synonyms, no stemming. Trigram plus `remove_diacritics` gives accent-insensitive substring matching, which finds `auth` inside `authentication` but cannot connect `login` to `sign-in`.
- **AND by default.** `match_mode=all` requires every quoted term as a substring in some indexed column, so a long natural-language query often returns nothing; the Pi protocol text works around it by telling the agent to retry with `any` and `all_projects` (section 7.4).
- **Trigram noise.** Short terms and very common trigrams produce weak BM25 discrimination; terms under 3 characters bypass ranking entirely (rank 0, recency order).
- **Weights are fixed constants** (`store.go:441-449`); there is no per-query tuning, no field boosting beyond title/topic key, and the recency/stability boosts are at most 10%, 6% and 4%, so relevance still dominates.
- **Quality depends on what the agent writes.** Title carries weight 5; vague titles and the free-text `type` reduce recall. Dedupe and upsert depend on a stable `topic_key` that the agent must supply; without it, near-duplicate rows accumulate (the 15-minute window only catches identical content).
- **Context is recency, not relevance.** The newest 20 unpinned rows are injected whether or not they relate to the task; pinning is the only steering and is local-only.
- **Hard cap of 20** results per call, previews of 300 bytes, and a 16 KiB context budget bound what an agent sees per call.
- **Project scoping hides rows.** A memory saved under another project (or a misfiled one, section 5) is invisible to a default search; `all_projects` is explicit.

## 4. Surfaces

### 4.1 CLI (`engram --help`)

Server and daemon: `serve [port]`, `serve --session-owned` (private ephemeral server, needs a token, stops on stdin EOF), `run [-d] [-p PORT]`, `ps`, `stop`, `logs [-f]`, `restart`, `mcp [--tools=PROFILE] [--project NAME]`, `tui`. Memory: `search`, `save`, `delete` (observation, `session`, `prompt`, `project`), `timeline`, `context`, `stats`, `export`, `import`, `projects list|merge|consolidate|prune`, `init [name]` (writes `.engram/config.json`). Curation and health: `conflicts list|show|stats|scan|deferred`, `doctor [repair]`, `test`, `compatibility`, `migrate-copy`, `hook resolve-hook-project`. Integration and sync: `setup [agent]` (14 agents), `sync [--import|--status|--cloud]`, `cloud status|enroll|config|serve`, `obsidian-export`, `version`. The CLI writes through the same store, so `engram save --project Y` is the supported way to write outside a session.

### 4.2 MCP tools

27 tools registered in `mcp.go:417-1270`, `consolidate.go:19`, `session_finalize.go:16`. Profiles (`mcp.go:260-296`): `agent` = 23; the `ProfileAdmin` profile = 6; default `all` = 27. The server's own instruction text lists the 9 "core" names, the deferred names, the save rule, the delivery guarantee and conflict surfacing (`mcp.go:386-440`).

**Immediate (11, not flagged `defer_loading`)**

| Tool | Purpose | Key parameters |
| --- | --- | --- |
| `mem_save` | Save one observation; upsert when `topic_key` is set | `title`*, `content`, `type`, `scope`, `topic_key`, `project`, `session_id`, `org`, `capture_prompt`, `project_choice_reason`, `recovery_token` |
| `mem_search` | Search, compact previews | `query`*, `type`, `project`, `all_projects`, `scope`, `org`, `match_mode`, `response_format`, `limit` |
| `mem_context` | Recent sessions and observations for a project | `project`, `scope`, `max_bytes`, `older_history`, `compact` |
| `mem_get_observation` | Full content by id, optional version history | `id`*, `include_history`, `history_cursor`, `project` |
| `mem_session_summary` | Structured end-of-session summary | `content`*, `session_id`, `project`, recovery fields |
| `mem_save_prompt` | Store a user prompt | `content`*, `directory`/`cwd`, `session_id`, `project`, recovery fields |
| `mem_current_project` | Detect project from cwd; never errors | `directory` / `cwd` |
| `mem_judge` | Verdict on one pending conflict | `judgment_id`*, `relation`*, `reason`, `evidence`, `confidence` |
| `mem_compare` | Persist an externally judged verdict for two ids | `memory_id_a`*, `memory_id_b`*, `relation`*, `confidence`, `reasoning`, `model` |
| `mem_search_prompts` | Search stored prompts, full content | `query`*, `project`, `all_projects`, `limit` |
| `mem_list_projects` | All projects with counts | `org` |

**Deferred, agent profile (12)**: `mem_update` (patch by `id`, needs `expected_project`, supports `find`/`replace`), `mem_review` (`list` / `mark_reviewed`), `mem_pin` / `mem_unpin` (local-only), `mem_suggest_topic_key`, `mem_session_start`, `mem_session_end`, `mem_session_finalize`, `mem_capture_passive`, `mem_doctor`, `mem_judge_many`, `mem_consolidate` (preview/confirm atomic curation of several observations).

**Deferred, second profile only (4)**: `mem_delete`, `mem_stats`, `mem_timeline`, `mem_merge_projects` (destructive).

### 4.3 HTTP API

`engram serve` / `run -d`, default port 7437, bound to `127.0.0.1` only (`server.go:283`). 53 routes: 20 declared in `server.go:512-562` and 32 in a registry (`internal/server/runtime_contract.go:42-77`) plus `GET /runtime-contract`. Auth: with `ENGRAM_HTTP_TOKEN` unset, `requireAuth` routes are open; when set, they need `Authorization: Bearer` with a constant-time compare (`server.go:187-257`); `requireConfiguredAuth` routes (ownership rescue) refuse to work without a configured token (`server.go:259-270`). Main families: sessions (`POST /sessions`, `/sessions/{id}/end`, `/finalize`, `/runtime-sessions/resolve|end`), observations (`POST /observations`, `GET /observations/{id}`, `PATCH`, `DELETE`, pin, `/observations/passive`, `/observations/save-result`, `/observations/consolidate`), search (`/search`, `/prompts/search`, `/timeline`), context (`/context`, `/context/compaction`), `/review`, `/prompts` (+ `/prompts/capture-decision`), `/stats`, `/projects`, `/project/current`, `/doctor` (+ `/doctor/caller-binding`), `/conflicts/*`, `/export`, `/import`, `/sync/status`, `/health` (advertises capabilities such as `isolated_session_registration`, `root_session_resume`, `server.go:576`), `/compatibility`, `/runtime-contract`.

The Pi runtime contract `engram.pi-http-runtime/v1` (revision 1, `runtime_contract.go:105-150`) maps 23 tool names to their HTTP bindings and computes a sha256 digest over the projection; `plugin/pi/runtime-contract.json` carries the digest the companion expects (`0af9af17…9810f`).

### 4.4 What each integration uses

| Agent | Mechanism | Evidence |
| --- | --- | --- |
| Claude Code | Marketplace plugin (hooks, scripts, skill) calling the local HTTP server, plus MCP registration (`engram mcp --tools=agent`) for the tools | `docs/PLUGINS.md:16-24`, `plugin/claude-code/hooks/hooks.json` |
| Codex | Plugin hooks + MCP registration + instruction files | `plugin/codex/`, `docs/PLUGINS.md:16-24` |
| OpenCode | TypeScript plugin (`plugin/opencode/engram.ts`) plus MCP registration | `docs/PLUGINS.md:16-24` |
| Pi | Pi package `gentle-engram`: native tools and hooks over **HTTP only**; setup adds no MCP server; an existing `mcpServers.engram` entry is preserved and warned about | `docs/PLUGINS.md:16-24`, `plugin/pi/README.md:884` |
| Gemini CLI, Antigravity, Windsurf, Qwen, Kiro, Cursor, VS Code Copilot, Kilo, CommandCode, Kimi | MCP registration plus a "Memory Protocol" instruction file written to the agent's rules location; no hooks | `internal/setup/agents.go:36-195` |
| Obsidian | Separate plugin and `engram obsidian-export` | `plugin/obsidian/`, `engram --help` |

## 5. Project resolution

### Detection order

`internal/project/detect.go:178-262`, for a given directory:

1. **Config**: nearest `.engram/config.json` with `project_name` (source `config`). An invalid file is an error, not a fallback.
2. **Git binding**: if inside a repository, a per-clone identity file `engram-project-identity.json` in the Git common directory (shared by linked worktrees) holds the project name. It is created on first use from the `origin` remote's repository name, or without a remote from the repository root (sources `git_remote`, `git_root`; `detect.go:263-345`, `internal/project/identity.go:19`). The remote is only consulted at creation, so renaming the remote later does not rename the project.
3. **Single child repo**: the directory is not a repo but contains exactly one child repo: auto-promote (source `git_child`, with a warning).
4. **Multiple child repos**: `ErrAmbiguousProject`, empty project, `available_projects` = child names (source `ambiguous`).
5. **Fallback**: directory basename (source `dir_basename`). The child scan has a 200 ms budget (`detect.go:101`).

Process-level override, applied before cwd detection: `engram mcp --project NAME`, then `ENGRAM_PROJECT` (`engram --help`, `mcp.go:3093-3104`). Write paths additionally require an explicit project for untracked children of the home directory (`RequireExplicitHomeProject`, `mcp.go:3062-3068`).

Important: the MCP server uses **its own process working directory** (`os.Getwd()`, `mcp.go:3079`, `1308`). That is fixed when the host launches `engram mcp`. An agent that later works in another repository does not change it. Only `mem_current_project` and `mem_save_prompt` accept a `cwd`/`directory` argument over MCP; `mem_save` does not (the Pi-native tool does, C16).

### Write precedence

`resolveSaveWriteProjectForSession`, `mcp.go:3221-3395`:

1. If `session_id` is given and known, load the session's project and ownership mode.
2. If an explicit `project` is given: normalize it, then check it against the session (`sessionProjectResolutionError`, `mcp.go:3046-3058`). It is accepted only if it is an existing project, matches the session, matches the repo config, or comes through ambiguous-project recovery; otherwise `unknown_project`.
3. If no explicit project but the session has one: use the session's project (source `session`), regardless of cwd.
4. Otherwise detect from cwd.

When `session_id` is omitted, the server picks one: the host-bound session (a file written by the host's SessionStart hook under `<data dir>/host-sessions/<pid>.json`, `internal/hostbind/hostbind.go:27`), else the single active runtime session for that project and directory, else `manual-save-<project>` (or `manual-fallback-<sha256>` if that id belongs to a different project); several live candidates are an error, not a recency guess (`mcp.go:3905-3966`, `store.go:3553-3570`).

### `ambiguous_project`

Fires when cwd detection hits case 4 and no override, config or usable session resolves it (`mcp.go:3667`). The error carries `available_projects` and a `recovery_token` valid for 5 minutes (`internal/mcp/activity.go:14`). Expected client behaviour: ask the user to pick one value, then retry the same write with `project=<choice>`, `project_choice_reason=user_selected_after_ambiguous_project` and the token. The choice is ignored when detection is not actually ambiguous "so agents cannot drift writes to arbitrary buckets" (`mcp.go:3148-3150`). Alternatives: run from inside the target repo, or add `.engram/config.json`.

### `session_project_mismatch` — the cross-repository failure

Message: `Session "<id>" belongs to project "X", but request targeted "Y"` (`mcp.go:3040-3044`, `3761`).

1. At SessionStart the Claude Code plugin registers the host session with `ownership_mode: project_owned`, bound to the project of the starting directory, X (`docs/PLUGINS.md` "On session start"; `plugin/claude-code/scripts/session-start.sh:47-54`).
2. A `PreToolUse` hook (`engram hook claude-pre-tool-use`, `plugin/claude-code/hooks/hooks.json:6`) rewrites the input of every Engram write tool and **forces `session_id` to the host session id** (`cmd/engram/hook_claude.go:482-525`).
3. The agent moves to repository Y and passes `project: "Y"`.
4. `sessionProjectResolutionError(session, "X", "project_owned", "Y")` returns the mismatch: the session has a project, it differs, and the mode is not `shared` (`mcp.go:3046-3058`). The store enforces the same rule a second time (`store.go:12076-12084`).
5. If the agent omits `project`, step 3 of the write precedence sends the memory to X, silently misfiled.

The server hint ("use a project that matches the existing session, or omit session_id", `mcp.go:3866`) cannot be followed by the model because the hook re-injects the session id. This is by design: a session is an ownership boundary and attribution comes from the host.

Way out: start a new host session in Y; or write outside the session with `engram save <title> <msg> --project Y` (independent `manual-save-Y` session); reads are unaffected. The Pi adapter solves it with **satellite sessions** (section 7.5). The Claude Code adapter has no equivalent; `isolated` appears only in the server, MCP contract and Pi code (grep of `cmd`, `plugin/claude-code`). The changelog's unreleased section lists a related fix that binds the Claude PreToolUse *gate* to the registered owner instead of the hook cwd (#1717, `CHANGELOG.md:40`); whether that changes the MCP-level mismatch above was not traced. A session of unclassified legacy ownership fails with `session_project_ownership_ambiguous` and needs `engram projects rescue-ownership`.

## 6. Session lifecycle and Claude Code hooks

Claude Code plugin (`plugin/claude-code/hooks/hooks.json`, `docs/PLUGINS.md:222-250`):

| Event | Behaviour |
| --- | --- |
| SessionStart (`startup|resume|clear|fork`) | Ensure `engram serve` is running; register the session (`resume: true`, `project_owned`); import Git-synced chunks if `.engram/manifest.json` exists; inject the Memory Protocol text (3,229 bytes of script text, `session-start.sh:163-212`) plus `GET /context?compact=1&pinned=20&max_bytes=16384`; a second hook publishes the host-process binding |
| SessionStart (`compact`) | Inject prior context and instruct the agent to call `mem_session_summary` first |
| UserPromptSubmit | First prompt: ToolSearch bootstrap for deferred tools. Later prompts: ask `POST /prompts/capture-decision`, store the prompt if allowed; nudge to save after 15 minutes without a save in a session older than 5 minutes, debounced 900 s. On Windows Git Bash the path is builtin-only and skips prompt persistence and nudges |
| PreToolUse (Engram write tools) | Force the authoritative `session_id`; `onFailure: block` |
| SubagentStop / PostToolUse `SubagentHandback` | POST the subagent's final text to `/observations/passive` |
| SessionEnd | Mark the session (or its live continuation) ended; fail-open, 1 s budgets |

Passive capture on the server side: see C13. Without a matching heading nothing is saved, so passive capture depends on the agent writing that section.

### Wiring on this machine (carried over from the earlier document; not re-read in this pass)

- Plugin `engram@engram` enabled in the Claude settings; cached plugin versions 0.1.21-0.1.23; hooks come from the plugin.
- A direct MCP registration also exists: name `engram`, command `engram`, args `mcp --tools=agent`, no env keys; tools appear under the `mcp__engram__` prefix.
- The `gentle-ai:engram-protocol` block in the user's CLAUDE.md is written by gentle-ai, not by Engram.
- The Pi harness in use here receives its protocol from `gentle-engram` (section 7); the same 5,978-byte text is present in this session's system prompt (observed).

## 7. Pi integration (`gentle-engram` 0.8.0, managed by gentle-shell 5.0.0)

The package source is `engram/plugin/pi/` (not inside the `gentle-shell` repository); gentle-shell installs it as the companion `npm:gentle-engram` (`gentle-shell/lib/gentle-shell-bundled.ts:278`) and guards how it is started. File sizes: `index.ts` 3,377 lines / 176,900 bytes; `compaction-recovery.js` 106 lines; `memory-tool-chrome.js` 167; `private-redaction.js` 44; `runtime-contract.js` 26; `cli.js` (`pi-engram`) 114; tests 13,819 lines in `plugin/pi/test/*.mjs`.

### 7.1 Pi events hooked

Registered in `registerEngram` (`index.ts:3072-3377`). If `ENGRAM_STARTUP_POLICY` is set to anything but `allow`, only a `session_start` handler is registered and shows "memory disabled" (`index.ts:3075-3082`, `48-49`); no tools, protocol or capture are installed.

| Pi event | Line | What it does |
| --- | --- | --- |
| `input` | 3105 | Records the latest idle input and its source for the next turn (queued steer/follow-ups bypass `before_agent_start`) |
| `message_start` | 3112 | On later user messages, invalidates the stored prompt proof so a consumed queued turn never inherits an earlier turn's proof |
| `session_start` | 3130 | Observes the Pi runtime session id, bumps an epoch, installs the bridge responder, starts/verifies the server (`initOnceForHook`), sets the status line |
| `session_shutdown` | 3151 | Skips on `reload`; otherwise waits for in-flight registrations, ends the effective session (`POST /sessions/{id}/end`, empty summary), ends satellite sessions, clears local maps |
| `session_compact` | 3220 | Extracts the compaction summary, registers the effective session, archives it as an observation, loads session-scoped context and queues a recovery notice (7.7) |
| `before_agent_start` | 3259 | Injects the protocol (7.4), delivers the queued recovery notice, captures the user prompt (7.6) |
| `tool_execution_end` | 3341 | Passive capture of every non-Engram tool result (7.6) |

It also answers a cross-extension "bridge" over `pi.events` (`engram:bridge:claim:v1` / `engram:bridge:decision:v1`, `index.ts:2994-3070`): another extension may ask whether this package owns session registration or prompt capture for a given runtime session and prompt digest, with a 1,000 ms claim timeout; the reply is `owned` or `unknown`. This lets a second memory consumer avoid double capture. Purpose inferred from the code; no consumer was traced.

### 7.2 Tools registered

`registerMemoryTools` (`index.ts:2945-2985`) registers 23 tools from `ENGRAM_TOOLS` (`index.ts:88-112`): `mem_search`, `mem_search_prompts`, `mem_save`, `mem_update`, `mem_consolidate`, `mem_suggest_topic_key`, `mem_save_prompt`, `mem_session_summary`, `mem_session_finalize`, `mem_context`, `mem_get_observation`, `mem_session_start`, `mem_session_end`, `mem_current_project`, `mem_doctor`, `mem_capture_passive`, `mem_review`, `mem_judge`, `mem_judge_many`, `mem_compare`, `mem_list_projects`, `mem_pin`, `mem_unpin`. That is the agent profile; the four second-profile tools are not registered. 9 are registered with `exposure: "deferred"` (`mem_search_prompts`, `mem_consolidate`, `mem_session_finalize`, `mem_session_start`, `mem_judge_many`, `mem_compare`, `mem_list_projects`, `mem_pin`, `mem_unpin`; `index.ts:119-129`) and are re-registered as direct when the session cannot reach deferred tools (no `codemode` or `tool_search`, `index.ts:2987-2992`). Every tool shares the same one-line description ("Engram memory tool: …"); the parameter descriptions live in TypeBox schemas (`index.ts:2213-2370`, 10,873 bytes for all 23, about 2.7k tokens upper bound; only the direct tools are declared per turn).

Tool arguments are mapped onto HTTP calls in `callMemoryTool` (`index.ts:2500-2860`), e.g. `mem_save` to `POST /observations` with `capture_prompt`/`current_prompt`, `mem_update` to `PATCH /observations/{id}?expected_project=`. `mem_save`, `mem_save_prompt`, `mem_session_summary` and `mem_session_finalize` accept `cwd` (C16). `mem_session_end` accepts only the current host session id.

### 7.3 Server startup and transport

The package does not embed the core. On the first hook or tool call it probes `ENGRAM_URL` / `127.0.0.1:7437`, then starts the daemon with `engram run -d` (falling back to a detached `engram serve` for cores older than 3.7.0, `index.ts:1236-1330`), or a private `engram serve --session-owned` child with a bearer token when `ENGRAM_SERVER_MODE=session-owned` (`index.ts:1408-1450`). Timeouts: writes 3 s, reads 10 s with 3 attempts, session registration 5 s, doctor 15 s, startup 10 s with exponential retry (`index.ts:70-87`). Writes are single attempt because a dispatched write may have committed; saves carry a client-generated `operation_id` and an unknown outcome is resolved with `GET /observations/save-result` rather than a blind retry (`index.ts:569-600`, `2889`). Every payload passes through `redactValue` (replaces `<private>…</private>` with `[REDACTED]`, `private-redaction.js`).

### 7.4 The injected memory protocol

`MEMORY_INSTRUCTIONS` (`index.ts:135-227`) is **5,978 bytes** (about 1,495 tokens) after unescaping the template literal, 92 lines. It is appended to the system prompt on every `before_agent_start` (as `${systemPrompt}\n\n${text}` on older Pi, or through `appendPromptSection(systemPromptOptions, …)` on newer Pi, `index.ts:3273-3284`); `ENGRAM_DEFER_MEMORY=1` suppresses it, and it is also skipped if the selected tools lack memory tools (`selectionLacksMemoryTools`, `index.ts:366`). Sections, in order:

1. `## Engram Persistent Memory — Protocol`: states that the package is the authoritative Pi memory contract.
2. **CANONICAL TOPIC WORKFLOW**: six rules — search first, read in full, same topic → `mem_update` by id keeping the `topic_key`, new topic → `mem_save` with a distinct key, ambiguous or failed lookup → neither overwrite nor duplicate, never merge across projects or scopes. Then what to persist (decisions with rationale, non-obvious root causes, constraints, resumption-relevant pending work), what not to (secrets, speculation, raw dumps, routine progress), and the field shapes for `mem_save` (title, type, scope, topic_key, `What/Why/Where/Learned` content) and `mem_update` (id, `expected_project`, topic key, full rewritten content with superseded facts recorded as history).
3. **NATIVE SESSION ATTRIBUTION**: do not invent `session_id`; the package owns the effective persisted identity, including resumed continuations and cross-project targets.
4. **PASSIVE CAPTURE**: tool outputs are scanned automatically, final assistant responses are not.
5. **DELIVERY GUARANTEE**: report unavailable memory evidence honestly; do not blindly repeat writes; memory work is bookkeeping and the answer is the last message with no later tool call.
6. **WHEN TO SEARCH MEMORY**: recall order (`mem_context`, then 1–2 keyword searches, `any` + `all_projects` retry before concluding nothing exists, then `mem_get_observation`).
7. **SESSION CLOSE PROTOCOL**: `mem_session_summary` only at significant closure; project-unknown failure → ask the user.
8. **AFTER COMPACTION**: follow the recovery guidance; otherwise save the compacted summary with `mem_session_summary`, then `mem_context`.

gentle-shell strips the equivalent `gentle-ai:engram-protocol` block from the primary and child context files because "gentle-engram injects its own protocol every turn" (`gentle-shell/extensions/gentle-ai.ts:13139-13148`, `gentle-shell/extensions/child-context.ts:27-40`); the file on disk is untouched. This removes the duplicate that section 10 describes for Claude Code.

### 7.5 Session attribution and satellite sessions

- The **runtime id** is Pi's own session id (`ctx.sessionManager.getSessionId()`). The package registers it with `POST /sessions` `{id, project, directory, ownership_mode: "project_owned", resume}` (`index.ts:1741-1790`). The core may answer with the root id or a continuation `<id>:resume:N`; the package accepts only those two shapes, remembers the **effective id** and persists it in the Pi session as an `engram-effective-session` entry (`index.ts:1657-1658`, `1795-1800`), plus an `engram-rejected-effective-session` entry for conflicts. Resume support is a capability read from `GET /health` (`root_session_resume`).
- Memory-writing tool schemas have no `session_id`, so the model cannot pick the session for `mem_save`, `mem_save_prompt` or `mem_session_summary`; `mem_session_end` refuses any id but the current host session and `mem_session_finalize` rejects any parameter other than `summary`, `project`, `cwd` (`index.ts:2680-2740`). `mem_session_start` is the exception: its schema takes a free `id` and posts it as given (`index.ts:2309-2312`, `2722-2727`), but no write tool uses that session.
- The project comes from `GET /project/current?cwd=` (5 attempts, `index.ts:1969-1983`), not from the model; if the server is too old it falls back to a local `.engram/config.json`. Unresolved or ambiguous detection blocks writes with the server's hint and `available_projects` (`index.ts:2048-2056`).
- **Satellite sessions**: when a write names another project (via `project` or `cwd`) than the runtime session's owner, `registerSatelliteSession` (`index.ts:1837-1915`) registers `<runtimeID>@<project>` with `ownership_mode: project_owned`, `resume: true`, `isolated: true`, no directory; it first requires `capabilities.isolated_session_registration === true` in `/health` and refuses otherwise. Implicit writes never use a satellite. At shutdown the satellites are ended (`index.ts:1916-1930`, `3208`). Ownership of the runtime session never changes.

### 7.6 Prompt and passive capture

- **Prompt capture** (`before_agent_start`, `index.ts:3297-3335`): if the trimmed prompt is longer than 10 characters, project and session are resolved, the prompt is stripped of `<private>` blocks, truncated to 2,000 characters and posted to `POST /prompts`. It is skipped for synthetic input (source `extension`) and for subagent children (`GENTLE_PI_AGENTS_CHILD` set). A saved-id acknowledgement is turned into a SHA-256 "prompt proof" that the bridge responder can confirm.
- **Passive capture** (`tool_execution_end`, `index.ts:3341-3377`): for every tool except Engram's own, a result longer than 50 characters is stripped of private tags and posted to `POST /observations/passive` with the tool name as `source`. This is **one HTTP call per qualifying tool execution**; the server stores something only if the text contains the `## Key Learnings:` style section of C13, so most posts are no-ops. Final assistant messages are never captured (protocol text says so).

### 7.7 Compaction recovery

On `session_compact` the package reads the summary from the first matching of 19 payload paths (`compaction-recovery.js:1-20`), posts it as an observation `type: session_summary`, title `Compaction recovery summary`, `topic_key: session/compaction-recovery` (an upsert, so one row per project and scope) (`index.ts:2382-2404`), then fetches `GET /context/compaction?session_id=` and queues a hidden custom message (`engram-compaction-recovery`, `display: false`) delivered on the next `before_agent_start`. The message text depends on the archive outcome: confirmed (no manual call needed), unknown (do not retry; verify with `mem_search`/`mem_doctor` first), failed (call `mem_session_summary` first), or unavailable (verify project and session first) (`compaction-recovery.js:48-106`).

### 7.8 gentle-shell's role (v5.0.0)

- Installs `npm:gentle-engram` and the bundled core, sets `ENGRAM_BIN` to a Shell-owned guard so no provider runs an Engram binary against a store directly, and passes the startup policy; allowed memory reaches the shared server through `ENGRAM_URL` only (`gentle-shell/lib/gentle-shell-bundled.ts:265-278`).
- Refuses memory (notice, not an error) when it cannot verify the server: minimum core 3.4.0 for `GET /compatibility` (`gentle-shell-bundled.ts:285-297`), daemon lifecycle `run -d` from 3.7.0 (`:323-335`), and a SQLite header `user_version` newer than the bundled schema (`:514-533`).
- **Contract gate**: compares the digest the companion ships with the digest the running core answers on `GET /runtime-contract`; pinned table `3.5.2 → 4bf327…`, `3.7.0` and `3.7.2 → 0af9af…`; mismatch only warns, never blocks (`:460-510`).
- Requires the companion to declare `engram.startupPolicy: 1` in its `package.json` (`:549-551`, `gentle-shell/bin/gentle-shell.mjs:423-465`).
- `gentle-shell/lib/auto-permission-memory.ts` (99 lines) binds auto-permission decisions for `mem_save` / `mem_session_summary` to a project proven by a prior `mem_current_project` call from a tool whose source matches `npm:gentle-engram`, so a lookalike tool cannot gain the permission.

## 8. Sync and cloud (overview)

Two independent mechanisms:

- **Git sync**: `engram sync` exports new memories as compressed chunks plus a manifest into the repository's `.engram/` directory; `engram sync --import` reads them back (`internal/sync/`, 3,299 lines).
- **Engram Cloud**: `engram cloud serve` is a self-hosted server (Postgres via `ENGRAM_DATABASE_URL`, browser dashboard, bearer token plus `ENGRAM_JWT_SECRET`, project allowlist `ENGRAM_CLOUD_ALLOWED_PROJECTS`). Clients configure a server URL (`engram cloud config`), enrol each project (`engram cloud enroll`, table `sync_enrolled_projects`), then run `engram sync --cloud --project P` or enable background autosync with `ENGRAM_CLOUD_AUTOSYNC=1` (`docs/engram-cloud/README.md`, `cmd/engram/cloud.go`).

Mechanics: a local write appends to `sync_mutations` only for enrolled projects (C9); the autosync manager (goroutine inside `engram serve` / `engram mcp`, 500 ms debounce, batches of 100, `internal/cloud/autosync/manager.go:203-290`) pushes to `POST /sync/mutations/push` and pulls from `GET /sync/mutations/pull?since_seq=&limit=` (`internal/cloud/remote/transport.go:496`, `528`), refusing to ack local sequence numbers unless the cloud accepted all of them (`manager.go:793-797`). Local-only columns (pins, provenance, embeddings, leases) are excluded. The transport envelope is gzip, explicitly "not encryption" (`docs/engram-cloud/README.md:83-91`); confidentiality depends on HTTPS. Failure signals are reason codes (`blocked_unenrolled`, `paused`, `auth_required`, `transport_failed`, …) in `engram cloud status` / `GET /sync/status`. Network work does not hold the SQLite write lock, so a dead server does not block local saves. `docs/engram-cloud/troubleshooting.md` documents journal-repair procedures, which indicates stuck journals are a real operational mode. The cloud was not exercised (no network).

## 9. Size of the code by area

Go lines, `wc -l`, excluding `_test.go` unless stated. Total: **81,724 non-test, 200,066 test**.

| Area | Non-test | Test | Notes |
| --- | --- | --- | --- |
| `internal/store` | 23,328 | 56,552 | see split below |
| `internal/cloud` (server, store, dashboard, autosync, auth, chunk codec) | 19,645 | 28,955 | dashboard 7,231, of which 5,251 are generated `templ` code |
| `cmd/engram` (CLI, hooks, daemon, cloud commands) | 11,264 | 33,092 | `main.go` 4,297; `cloud*.go` ~1.7k; `conflicts.go` 751; hooks ~1.3k |
| `internal/mcp` | 5,302 | 21,723 | `mcp.go` 4,005 |
| `internal/server` (HTTP) | 3,240 | 10,729 | `server.go` 2,479 |
| `internal/sync` (Git sync) | 3,299 | 9,851 | |
| `internal/setup` (agent installers) | 3,428 | 8,153 | 14 agents |
| `internal/tui` | 2,969 | 3,068 | |
| `tools/release-candidate` | 2,470 | — | release tooling |
| `internal/diagnostic` | 1,832 | 2,731 | doctor |
| `internal/project` + `identityfile` + `hostbind` | 1,691 | 3,016 | project identity and host binding |
| `internal/obsidian` | 1,148 | 3,898 | |
| `internal/llm`, `daemon`, `selftest`, `version`, `agentops`, `cloudconfig`, `timeutil`, `command`, `plugin/*.go` | 2,108 | 11,644 | small packages; 9,718 of the test lines are the plugin hook-script tests in `plugin/*_test.go` |
| Root-level and `tools/` tests | — | 6,654 | release and config tests |
| Pi package (`plugin/pi`, TypeScript/JS, not Go) | 3,834 | 13,819 (mjs) | |

`internal/store/store.go` is 14,865 lines in one file (403 functions). A split by **function-name keyword heuristic** (approximate; names containing sync, mutation, tombstone, chunk, enroll, cloud, export/import → sync; project, alias, ownership, session, provenance → identity; migrate, repair, legacy, diagnose, fence → migration; relation, judge, consolidate → conflict; the rest → core):

| Slice of `store.go` | Lines |
| --- | --- |
| sync, journals, tombstones, cloud, export/import | 5,642 |
| core: observations, prompts, search, context, versions, FTS, passive capture | 4,717 |
| project and session identity, ownership | 3,064 |
| migration, repair, diagnostics | 992 |
| conflict relations | 450 |

Adding the remaining store files: conflict and curation (`relations.go` 1,776, `relations_scan_batch.go` 325, `consolidate.go` 416, `candidate_relevance.go` 115) = 2,632; diagnostics and migration (`diagnostic.go` 1,416, `migrate_copy.go` 558, `generation_fence.go` 541, `dead_row_prune.go` 265, compatibility, locks, filesystem policy) ≈ 3,300; identity extras (`session_identity_repair.go`, `project_alias.go`, `project_history.go`, provenance files, `session_finalize.go`) = 1,022; prompt privacy (`prompt_discard.go`, `prompt_source_confirmation.go`) = 619; sync extras = 254; context (`context_history.go`, `context_observations.go`, `search_projection.go`) = 328.

Reading (derived from the table, not measured separately):

- **Core** (CRUD, FTS, search, context, versions): about 5.1k lines (4,717 in `store.go` plus 328 context/search-projection files plus `prompt_capture.go`), roughly 6% of non-test Go.
- **Project and session identity**: about 5.8k (3,064 + 1,022 in store, plus `internal/project`, `identityfile`, `hostbind` 1,691), roughly 7%.
- **Sync, cloud and export**: about 29k (cloud 19,645, Git sync 3,299, `store.go` sync slice 5,642, sync extras 254, `cloudconfig` 163), roughly 36%.
- **Surfaces** (MCP 5.3k, HTTP 3.2k, CLI 11.3k, TUI 3.0k, setup 3.4k): about 26k, roughly 32%.
- Diagnostics, migration, repair and conflict curation make up most of the rest. Test code is 2.4x product code overall and 2.4x in the store.

## 10. Integration cost

Prompt text an agent carries to use Engram:

| Piece | Size | Source |
| --- | --- | --- |
| Pi protocol injected by `gentle-engram` | 5,978 bytes (~1,495 tokens), every turn | `plugin/pi/index.ts:135-227` |
| Pi tool schemas (23 tools; 9 deferred) | ≤10,873 bytes (~2.7k tokens) declared, deferred ones omitted per turn | `plugin/pi/index.ts:2213-2370` |
| MCP server instructions (core/deferred lists, save rule, delivery guarantee, conflict surfacing), Claude/MCP agents | ~1.5 KB (estimate from the generating code; not re-measured) | `mcp.go:386-440` |
| Claude SessionStart protocol injection | 3,229 bytes, plus up to 16 KiB of memory context | `session-start.sh:163-212` |
| Claude plugin memory skill (on demand) | 6,097 bytes | `plugin/claude-code/skills/memory/SKILL.md` |
| First-prompt ToolSearch bootstrap (Claude) | ~2 KB, once | `user-prompt-submit.sh:87` |
| Pi context at start | none injected automatically; the protocol asks the agent to call `mem_context` | `index.ts:202-212` |

A "slim" protocol mode exists (`engram protocol-mode <agent>`), not measured.

Runtime requirements: the binary on PATH (or `ENGRAM_BIN`), a local HTTP daemon (port 7437), and for Claude hooks `bash`/`curl`/`jq` (degraded builtin-only path on Windows). Pi adds a Node runtime for the extension, which it already has.

Failure modes, observed or documented:

- Cross-project writes refused in one Claude session (section 5). Observed on this machine in the earlier pass.
- Silent misfiling when the project is omitted after changing repository (inferred from the precedence code).
- Project identity depends on where the MCP process was launched, not where the agent is working.
- `ambiguous_project` from a parent folder of several repos needs a user round-trip and a 5-minute token.
- Protocol rules duplicated across places maintained by different tools (server instructions, hook injection, CLAUDE.md block, skill) can disagree: for example the server says `mem_session_summary` is for "significant explicit closure" only while the older local block said "before saying done". In Pi, gentle-shell removes the duplicate block (7.4).
- Conflict surfacing adds tool calls (and possibly a user question) after saves.
- Every non-Engram tool result over 50 characters in Pi costs an HTTP post that usually stores nothing (7.6).
- Windows: Claude hook scripts avoid forking under Git Bash, dropping prompt capture and save nudges (`user-prompt-submit.sh:27-31`).
- Version coupling between core binary, plugin assets and Pi companion (`docs/RELEASE-POLICY.md`, `plugin/pi/README.md`); gentle-shell pins and warns on a contract-digest mismatch (7.8).

## 11. Depend on it, embed it, or reimplement it (trade-offs)

- A first-party Pi adapter exists (`gentle-engram` 0.8.0, MIT, peer dependencies on `@earendil-works/pi-coding-agent` and `@earendil-works/pi-tui`, `plugin/pi/package.json`). It needs the Go binary installed separately.
- The Go core cannot be linked into a TypeScript package; "embedding" means shipping or downloading a per-platform binary and managing a daemon, which is what gentle-shell does (7.8).
- The essential model is small: four content tables, two FTS5 indexes, one ranking expression, a topic-key upsert, a dedupe window (sections 2 and 3). Schema and formulas are visible in source under MIT.
- The bulk of the code handles things a single-user, single-agent tool may not need: multi-agent session attribution, ownership repair, cloud replication, tombstones, legacy migrations, fourteen agent installers (section 9).

| Option | Gains | Costs |
| --- | --- | --- |
| **Depend** (`gentle-engram` + binary) | Shared memory with Claude Code, Codex and others on the same machine; cloud sync and dashboard; maintained upstream; satellite sessions solve cross-project writes on Pi | Second install step and a background daemon; version pairing between binary and companion; fast release cadence; protocol and behaviour surface not under your control |
| **Embed** (bundle the binary, own thin Pi extension over its HTTP API) | Single install experience; upstream storage, search and sync kept; own tool descriptions and protocol text | Per-platform binaries; daemon lifecycle and upgrades; must track the HTTP contract and its ownership rules (`session_project_conflict`, isolated registration capability, contract digest) |
| **Reimplement** (own SQLite/FTS5 store in TypeScript) | True single package; only the needed concepts; semantics designed for Pi; small prompt | No interoperability with existing Engram data unless its JSON export/import is added; no cloud sync; must re-solve dedupe, upserts, identity, migration correctness that upstream covers with ~200k test lines |

If interoperability with memories already stored by Engram matters, depending on or embedding it is the only route that preserves it without a migration; `engram export` / `import` (JSON) is the documented bridge.

## 12. Verified versus inferred

Verified from source at the tag, or from `engram --help`: licence, trademark policy text, schema, indexes and triggers, save/update/dedupe/upsert paths, search and context queries and constants, tool list and profile membership, route list, detection order, write precedence, both error paths, Claude hook wiring, Pi hooks, tools, protocol text and size, satellite mechanism, gentle-shell guard and contract table, code line counts.

Inferred or not verified:

- That the installed `engram 3.7.2` binary is byte-identical to the tag build (only `engram version` was compared).
- That the embedding columns are unused at runtime (grep, not execution).
- Whether the #1717 change in the changelog affects the MCP-level `session_project_mismatch` for Claude Code (not traced).
- The topic-key shortcut missing on a differently cased query (read from the code, not run).
- The purpose of the bridge responder (no consumer traced).
- Cloud behaviour, enrolment and failure modes: code and documentation only; no server contacted. Sync payload contents read from schema and docs.
- Whether Pi's `callMemoryTool` branches for `mem_stats`/`mem_timeline`/`mem_delete` are reachable (the tools are not in `ENGRAM_TOOLS`).
- Repository activity figures (stars, forks, issues) and the "Wiring on this machine" facts: carried over from the earlier document, not re-queried.
- The `store.go` area split uses a function-name heuristic and is approximate; token figures are bytes/4.
- MCP server instruction size (~1.5 KB) and the "slim" protocol mode were not measured.
- The local memory database was deliberately not read.

## 13. Reusable ideas and what to avoid

Facts and trade-offs only; no design for any particular project.

Reusable ideas (each with its cost):

- **Agent-curated saves with a fixed content shape** (`What/Why/Where/Learned`, a type, a scope). Keeps the store small and meaningful. Cost: recall quality depends entirely on the agent's titles and on following the protocol (section 3.3).
- **`topic_key` upsert with version history.** One row per evolving topic, the old text kept in `observation_versions`. Cost: the key must be supplied and kept stable by the agent; the upsert key includes project, scope and org, so the same topic under another scope is a different row; the upsert silently moves the row to the latest session (C4).
- **Small lexical retrieval that is cheap to run**: FTS5 trigram with `remove_diacritics`, three column weights and bounded multiplicative boosts for pin, recency and revision count. Cost: substring semantics, AND-by-default misses, short terms bypass ranking, no semantic recall.
- **Progressive disclosure**: 300-byte previews with a `truncated` flag, full read by id, hard cap 20, byte budgets with a visible `[truncated]` marker. Bounds the context an agent can spend per call.
- **Idempotent writes**: a client `operation_id` plus a fingerprint ledger, and a "save-result" lookup to resolve unknown outcomes, avoids duplicate saves when a request times out. Cost: an extra table and lookup path.
- **Soft delete and local-only flags**: `deleted_at`, `pinned` not synced; versions survive deletion.
- **Review dates instead of expiry**: type-based `review_after`, reported as `needs_review`, never deleted automatically. Cost: nothing enforces it; `expires_at` is unused.
- **Conflict candidates at write time**: find similar rows with the same FTS, store them as pending relations and let the agent judge. Cost: extra tool calls and user questions after saves, a relevance gate needed to avoid noise, and relations that need their own sync handling.
- **Server-side identity, not model-supplied**: project from the working directory, session from the host, with the model unable to set `session_id`. Prevents drift. Cost: misfiling or refusal when the host's directory and the work diverge.
- **Compaction recovery**: archive the summary as an upsert under a fixed topic key, then hand the model an outcome-specific instruction (confirmed / unknown / failed / unavailable) so it neither duplicates nor loses the summary.
- **Contract digest between companion and core**: a computed hash of the HTTP projection checked at startup, warn-only. Catches version skew without blocking.
- **Private tags**: `<private>…</private>` stripped client-side and server-side. It is a convention, not secret scanning.

What to avoid, or pay for knowingly:

- **Sessions as ownership boundaries combined with cwd-at-launch identity.** It produced the cross-repository refusal and silent misfiling (section 5) and needed an `isolated` registration capability, derived satellite sessions and a health capability check to relax.
- **Unbounded growth of edge machinery**: tombstones, remote floors, deferred-apply queues, repair commands and legacy migrations account for most of the 82k lines; sync is the largest single area (about 36%).
- **Duplicated protocol text** across server instructions, hook injection, user rules and a skill, maintained by different tools; they drift. Pi's single injected text plus gentle-shell's removal of the duplicate block is the cleaner case.
- **Per-event HTTP traffic for opportunistic capture** (every tool result in Pi) when the extraction rule is a narrow heading; most posts store nothing.
- **A daemon the host must start, upgrade and trust**: ports, tokens, pidfiles, version pairing, compatibility probes and a SQLite header check are all needed to keep it safe.
- **Reserved but unused schema** (`embedding*`, `expires_at`): promises that the code does not keep; a reader can mistake them for features.
- **Fast contract churn**: three major versions and 100+ releases in nine months; any dependent must pin and test the pair.
- **Name reuse**: `TRADEMARKS.md` requires a distinct primary name for forks and modified distributions and written permission for confusingly similar names (C18).
