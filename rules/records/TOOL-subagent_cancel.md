---
id: TOOL-subagent_cancel
kind: both
layer: tool
order: 90
guard: R09
---
## description
Stop a running worker. Its session is kept and can be continued after the user decides.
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
    }
  }
}
```
