---
id: TOOL-qbit_remember
kind: both
layer: tool
order: 30
guard: A07
---
## description
At task close, before the closing report, record what to remember (A07). items: an empty list when there is nothing, else at most 2. Never secrets. topic (optional): a short name to update an earlier entry, as printed in a recall. The result is the Memory line to copy into the report.
## parameters
```json
{
  "type": "object",
  "required": [
    "items"
  ],
  "properties": {
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "type",
          "text"
        ],
        "properties": {
          "type": {
            "type": "string",
            "enum": [
              "preference",
              "decision",
              "correction"
            ]
          },
          "text": {
            "type": "string",
            "description": "a correction starts with the rule ID it concerns, e.g. R19"
          },
          "topic": {
            "type": "string",
            "description": "short name to update an earlier entry"
          }
        }
      },
      "description": "empty when there is nothing to remember; at most 2"
    }
  }
}
```
