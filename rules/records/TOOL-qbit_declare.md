---
id: TOOL-qbit_declare
kind: both
layer: tool
order: 10
guard: A14
---
## description
Declare what you understood before the first write of a task: what you understood, what you assume, the level, the business rules at stake, whether it touches an interface, and the task file. Writes are refused until this is called. The user sees it. If you assume anything, the user is asked to confirm it before the declaration counts; when unsure, ask the user instead.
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
    "rulesAtStake": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "RN-nn ids; empty means none"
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
