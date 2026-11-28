---
id: A01-LEVEL
kind: both
layer: core
order: 52
max: 1100
guard: A14
---
## core
- Level (raise on new facts, never lower). Routine: understood in one read batch, reversible, resumable from my request and the diff; documentation-only work is Routine. Tracked: adds behavior I can see, or cannot be resumed from request and diff (several sessions, an external wait, separate deliverables). Sensitive: stored data rewritten or deleted (task.md: Data change line first); security, credentials, permissions; shared code, APIs or formats others use; concurrency; installers, CI, deploy, dependencies; a regression no test and no visible failure would reveal. Unclear after one bounded look (you cannot say which of these apply; not merely large): Sensitive.
## module:bcdd
- Level (raise on new facts, never lower). Routine: no RN at stake, understood in one read batch, reversible, resumable from my request and the diff; documentation-only work is Routine. Tracked: adds behavior I can see, or cannot be resumed from request and diff (several sessions, an external wait, separate deliverables). Sensitive: stored data rewritten or deleted (task.md: Data change line first); security, credentials, permissions; shared code or contracts others use; concurrency; installers, CI, deploy, dependencies; a regression no test and no visible failure would reveal. Unclear after one bounded look (you cannot say which of these apply; not merely large): Sensitive.
