---
id: FILE-report
kind: text
layer: detail
order: 40
file: report.md
max: 700
---
## detail
# Report shapes (A10)

Closing report, one block per line, each only when it has content, names in my language. qbit_close prints the first six; you write Result, Set aside and Next:
```
Risk: item <n>, <n> (<reason>) | none (<reason>)
Checks: <command> pass | fail | not run
Not checked: <check> - <why>
Extras: <what you added unasked>
Rules: <RN-nn>
Memory: <type>: <item>
Result: <what works>
Set aside: P<n> (meets <ID>)
Next: <what remains>
```

Question message, one per real decision:
```
<question in plain words>
Options: <A> | <B>. I recommend <A>: <reason>.
```
