---
id: TOOL-qbit_declare
kind: both
layer: tool
order: 10
guard: A14
---
## description
Declare before the first write of a task: what you understood and assume, the level, risk (L01 items), rules at stake, the interface and the task file. Writes are refused until then. The user sees it and confirms any assumption before it counts; when unsure, ask.
## parameters
```json
{
  "type": "object",
  "required": [
    "understood",
    "assumed",
    "level",
    "rulesAtStake",
    "interface",
    "reason"
  ],
  "properties": {
    "understood": {
      "type": "string",
      "minLength": 1
    },
    "assumed": {
      "type": "string",
      "description": "\"nothing\" when nothing is assumed"
    },
    "level": {
      "type": "string",
      "enum": [
        "Routine",
        "Tracked",
        "Sensitive"
      ]
    },
    "risk": {
      "type": "array",
      "items": {
        "type": "integer"
      },
      "description": "L01 numbers; [] or omit for none"
    },
    "rulesAtStake": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "RN-nn ids; [] for none"
    },
    "interface": {
      "type": "string",
      "enum": [
        "none",
        "existing screen",
        "new screen"
      ]
    },
    "taskFile": {
      "type": "string",
      "description": "project-relative path under odd/tasks/ ending in .md; required unless Routine"
    },
    "reason": {
      "type": "string",
      "description": "the reason for the level; may be empty only at Routine"
    }
  }
}
```
