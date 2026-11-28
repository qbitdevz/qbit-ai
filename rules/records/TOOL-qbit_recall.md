---
id: TOOL-qbit_recall
kind: both
layer: tool
order: 40
guard: A07
---
## description
Look up saved memory by a few words (for example two rule IDs to find a saved conflict answer). Returns at most 3 one-line entries.
## parameters
```json
{
  "type": "object",
  "required": [
    "query"
  ],
  "properties": {
    "query": {
      "type": "string",
      "minLength": 1,
      "description": "a few words to look up"
    }
  }
}
```
