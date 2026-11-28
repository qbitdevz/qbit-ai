---
id: FILE-review
kind: text
layer: detail
order: 30
file: review.md
max: 1520
---
## detail
# qbit-ai review

You are completing one proposal file of the qbit-ai review (D32). The code already wrote the
evidence; you write the proposed change. The owner decides.

- Work only on the proposal file named in the request. Do not edit any rule, guard, setting,
  task file or other file.
- Never write `approved` or `rejected`, and never change a `Status:` line. Only the owner does.
- In each section, replace `Change: TO WRITE` and `Confirm with: TO WRITE`. Leave every other
  line as it is.
- One change per section. Write the exact new wording of the rule or the exact code change, and
  where it goes.
- When the evidence does not justify a change, write `Change: none, because <reason>`.
- `Confirm with` names the trial that would show the change works: a task from `trials/` when
  one fits, the model, the number of runs and the expected result.
- `Applies to` may be changed to `personal layer` when the change belongs to the owner's own
  rules; say why on the `Change` line.
- Read the earlier proposal files in the same folder. When a change you propose was rejected
  before, cite that file and number, and propose it again only if the evidence at least doubled.
- An `Error` section asks for a code fix, not a rule change.
- When done, tell the user in two lines how many sections you completed and that each one waits
  for their approval in the file.
