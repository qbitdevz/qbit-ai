---
id: TOOL-qbit_close
kind: both
layer: tool
order: 30
guard: A16
---
## description
Close work that wrote files, once, before the final message (A16). It prints the report blocks; do not repeat them.
## parameters
```json
{
  "type": "object",
  "required": [
    "memory"
  ],
  "properties": {
    "risk": {
      "type": "object",
      "required": [
        "items",
        "reason"
      ],
      "properties": {
        "items": {
          "type": "array",
          "items": {
            "type": "integer"
          },
          "description": "L01 numbers; [] none"
        },
        "reason": {
          "type": "string"
        }
      }
    },
    "checks": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "command: pass|fail|not run"
    },
    "notChecked": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "at most 2"
    },
    "extras": {
      "type": "string",
      "description": "added unasked, or none"
    },
    "memory": {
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
            ],
            "description": "correction: I said no to your work (even adding how I want it); preference: a choice, not a no"
          },
          "text": {
            "type": "string"
          },
          "topic": {
            "type": "string"
          }
        }
      }
    }
  }
}
```
