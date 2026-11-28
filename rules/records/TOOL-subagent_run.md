---
id: TOOL-subagent_run
kind: both
layer: tool
order: 50
guard: R09
---
## description
Start one worker (a separate pi process) and wait for its report. agent: explore (read-only questions), worker (writes code; needs surfaces), verify (independent check; needs spec), review (independent review; needs spec). task: what to do, at most 8,000 bytes, self-contained. spec: the task file reference, e.g. '{{snippet:spec-example}}'. surfaces: the files or folders a worker may write, narrow. The worker gets no rules from this session. The result is its report (at most 2,000 bytes). At most 2 workers run at once. A cut-off worker is never retried: ask the user, then use subagent_continue.
## parameters
```json
{
  "type": "object",
  "required": [
    "agent",
    "task"
  ],
  "properties": {
    "agent": {
      "type": "string",
      "description": "explore, worker, verify or review"
    },
    "task": {
      "type": "string",
      "description": "what to do, self-contained"
    },
    "spec": {
      "type": "string",
      "description": "task file reference: odd/tasks/<feature>.md, T<k>, S<n>"
    },
    "surfaces": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "worker only: narrow files or folders it may write"
    },
    "skills": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "paths of skills the worker may read"
    },
    "background": {
      "type": "boolean",
      "description": "return at once; read the report with subagent_result"
    },
    "requested": {
      "type": "boolean",
      "description": "review only: true when the user asked for a review"
    }
  }
}
```
