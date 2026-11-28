---
target: appendSystemPrompt
marker: none
limit: 6000
---
# Host: Pi

The rules go to `appendSystemPrompt` at `before_agent_start`, once per session. No marker: the extension appends the text itself and
the tools are registered natively. No override: this is the host the records are written for.
