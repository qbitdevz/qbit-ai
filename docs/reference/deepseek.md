# DeepSeek: what it brings to a harness

Written on 2026-11-25 from DeepSeek's published API documentation, read the same day
(`api-docs.deepseek.com`: pricing, context caching, Anthropic API compatibility, Claude Code
integration). Nothing was called or tested; no account was used.

## 1. It is a model provider, not a coding agent

DeepSeek publishes models and an API. No coding agent of its own was found in the pages read; its
documentation instead explains how to point other agents at its API (a Claude Code guide was
read; the section is named "agent integrations").

Consequence for qbit-ai: with DeepSeek there is **no built-in system prompt to conflict with**.
The model receives whatever the host agent sends. The harness in play is the host's:

| How DeepSeek is used | Whose prompt and rules the model gets |
|---|---|
| As a provider inside Pi | Pi's base prompt plus the installed extensions |
| Behind Claude Code (`ANTHROPIC_BASE_URL` pointed at DeepSeek) | Claude Code's full prompt, written for Claude models |
| As the model of a subagent | Whatever the parent's harness gives that subagent |

What can differ is how well the model follows a given prompt. That is a property of the model,
not documented by the provider, and was not measured here.

## 2. Models and limits

| | `deepseek-flash` | `deepseek-v4-pro` |
|---|---|---|
| Model version | DeepSeek-V4.1-Flash-1017 | DeepSeek-V4-Pro-0813 |
| Context length | 1M tokens | 1M tokens |
| Maximum output | 384K tokens | 384K tokens |
| Thinking mode | On by default, can be switched off | Same |
| Tool calls | Yes | Yes |
| Images | Yes | No (replaced by the text `[Unsupported Image]`) |

The older names `deepseek-v4-flash` and `deepseek-v4-flash-vision-exp` are still accepted but are
served by the current Flash model. gentle-shell's own measurement used the name
`nan/deepseek-v4-flash` (`gentle-shell/docs/readme-reference.md:1279`).

## 3. Price

Per million tokens, peak hours. Off-peak is half. Peak is 01:00-04:00 and 06:00-10:00 UTC, Monday
to Friday.

| | `deepseek-flash` | `deepseek-v4-pro` |
|---|---|---|
| Input, cache hit | $0.006 | $0.044 |
| Input, cache miss | $0.30 | $1.32 |
| Output | $1.20 | $3.96 |

- Usage is deducted from a "topped-up balance or granted balance". The pages read describe no
  permanent free tier. Under the owner's rule that he is never billed, DeepSeek through its own
  API is usable only while a granted balance lasts; this must be checked on the account before
  relying on it.
- A cache hit costs 2% of a miss on Flash (0.006 against 0.30). The size of the fixed prompt
  matters far less than whether it stays identical from one request to the next.

## 4. Caching: automatic, by exact prefix

- Caching is on by default and needs no markers. `cache_control` in the Anthropic format is
  ignored.
- A later request hits the cache only if it **fully matches** a stored prefix unit. Units are
  stored at the end of the user input, at the end of the model output, at fixed token intervals
  on long content, and for a common prefix once the system has seen it in several requests.
- Example from the documentation: after a request `A + B`, a request `A + C` misses; only then is
  `A` stored, and a third request `A + D` hits.

Consequence for a harness: anything that changes early in the prompt (a date, a status line, a
re-ordered tool list, a notice injected before the conversation) turns the whole request into a
miss, at fifty times the price on Flash. gentle-shell records the same kind of problem on the
Claude bridge: 17 cache prefix breaks before a fix and 0 after
(`gentle-shell/odd/tasks/cost-speed-painpoints.md:182`).

## 5. Anthropic-format compatibility

The API accepts the Anthropic Messages format at `https://api.deepseek.com/anthropic`.

| Feature | Status |
|---|---|
| `system` | Fully supported |
| Client tools (`name`, `input_schema`, `description`) | Fully supported |
| `cache_control` | Ignored everywhere |
| `mcp_servers`, `container`, `service_tier`, `top_k` | Ignored |
| `thinking` | `enabled` and `disabled`; `adaptive` treated as `enabled`; `budget_tokens` ignored |
| `tool_choice: any` or a named tool, in thinking mode | Returns a 400 error when only client tools are declared |
| `disable_parallel_tool_use` | Ignored |
| `is_error` on a tool result | Ignored |
| MCP tool blocks, code-execution results, redacted thinking | Not supported |

Three details that affect a harness:

- In thinking mode the assistant's full content, including thinking blocks, must be sent back
  when continuing tool calls; otherwise the request can fail with a 400 error.
- "For certain main-agent requests from Claude Code or OpenCode in thinking mode", the service can
  raise the effective `max_tokens` above the requested value. The API recognizes those two agents
  and treats their requests specially.
- A tool result marked as an error is not distinguished from a success by the API. A harness that
  blocks a call and returns an error must say so in the text of the result.

## 6. DeepSeek's own guide for Claude Code

The guide sets `ANTHROPIC_BASE_URL` to the DeepSeek endpoint, uses a DeepSeek API key, and maps
model names: names starting with `claude-opus` go to `deepseek-v4-pro`, names starting with
`claude-sonnet` or `claude-haiku` go to `deepseek-flash`. It also sets the subagent model and an
auto-compact window of 786,432 tokens.

This path uses an API key, not a Claude subscription, so the restrictions in
`claude-bridge.md` section 8 about subscription sign-in do not apply to it. Whether Anthropic's
terms allow running the Claude Code program against another provider's endpoint was not checked.

## 7. What this means for the rules

- No conflict of instructions comes from DeepSeek itself. The risk is the opposite one: a prompt
  written for a frontier model, long and full of exceptions, given to a smaller model.
  gentle-shell's "full delegation" mode addresses that by having the main agent write explicit
  instructions for light workers (`proposal-rules-and-harness.md` section 3.2).
- The rule set must be stable byte for byte across a session, because of section 4.
- A harness refusal must be readable from the result text alone, because of section 5.

## 8. Not verified

- How DeepSeek models follow long rule sets, tool descriptions or on-demand files in practice.
- Whether a free or granted balance exists for the owner's account, and its size.
- Rate limits (the page was not read).
- The provider named `nan` in gentle-shell's measurement, and how Pi reaches DeepSeek on this
  machine.
- Other agent integration guides besides the Claude Code one.
