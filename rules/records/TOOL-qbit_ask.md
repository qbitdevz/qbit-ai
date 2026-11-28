---
id: TOOL-qbit_ask
kind: both
layer: tool
order: 20
guard: A06
---
## description
Ask the user one real decision (R02), with 2 or 3 options, each with its consequence, and your recommendation with its reason. At most 3 questions per message, 2 messages per feature; cutoff: true if a worker was cut off. Technical choices are yours: decide and report them.
## parameters
```json
{
  "type": "object",
  "required": [
    "question",
    "options",
    "recommendation",
    "reason"
  ],
  "properties": {
    "question": {
      "type": "string",
      "minLength": 1,
      "maxLength": 240,
      "description": "one line, in business language"
    },
    "options": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "label",
          "consequence"
        ],
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 60
          },
          "consequence": {
            "type": "string",
            "minLength": 1,
            "maxLength": 160,
            "description": "what happens if this option is chosen, one line"
          }
        }
      },
      "minItems": 2,
      "maxItems": 3
    },
    "recommendation": {
      "type": "string",
      "description": "the label of the option you recommend"
    },
    "reason": {
      "type": "string",
      "minLength": 1,
      "maxLength": 160,
      "description": "why you recommend it, one line"
    },
    "cutoff": {
      "type": "boolean",
      "description": "true only for a worker that is at a cap or cut off"
    }
  }
}
```
