---
id: FILE-task
kind: text
layer: detail
order: 10
file: task.md
max: 1750
---
## detail
```
# <feature>
Objective: <one line>
Requirement: REQ-nn[, RN-nn]        or   Exempt: bug fix | refactor | internal technical - <reason>
Level: Tracked | Sensitive - <reason>        Rules at stake: RN-nn, ... | none
Interface: {{snippet:interface}}
Contract: v<n>         Branch: <name> | none (not a git repository)         Test runner: <command or none>
Data change: backup <path> | dry run <result> | rollback <how>        (only when stored data is rewritten)
## Specs
S1 "<the owner's exact words>" [RN-nn]
S4 "<client words>" supersedes S1          S1 [superseded by S4]
## Tasks
T1 S1 [RN-nn] <route> <pending|active|blocked|done|dropped> <evidence: RED/GREEN, commit or file list>
## Assumptions
A1 not defined: <X>; the system does <Y>
## Log
L1 <original request, verbatim>
L2 <date> client change, contract v<n>, touches S<n>/RN-nn: <verbatim>
L3 <date> verified: RN-nn met|unmet|out of scope|not checked ...; reviewed: <result line>
L4 <date> start T<k>        L5 <date> cut off at T<k>: touched <files>; state unknown
```

S# are the owner's or the client's words and are never edited; the only change allowed is the `superseded` marker. An extra is never an S#: it goes under Assumptions (D12.1). Hand-off is by reference: `{{snippet:spec-example}}` (R15). The file is the only record: no mirror, no todo copy (R16, R18 dropped). Resume: read the task file, then the recall of A07 (R17). The agent writes the `start T<k>` line before it launches a writer. An optional header line `Risk items: <n>, ... | none` names the L01 items; a declaration adds to it and never lowers it.
