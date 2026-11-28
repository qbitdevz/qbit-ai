---
id: TOOL-subagent_continue
kind: both
layer: tool
order: 60
guard: R09
---
## description
Continue a cut-off worker in its own session, with a new window of limits. Only after the user decided (continue, switch model or stop). message: what to tell it; default says to continue without repeating completed steps.
## parameters
```json
{
  "type": "object",
  "required": [
    "id"
  ],
  "properties": {
    "id": {
      "type": "string"
    },
    "message": {
      "type": "string"
    }
  }
}
```
