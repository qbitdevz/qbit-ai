---
id: FILE-contract
kind: text
layer: detail
order: 50
needs: [module:bcdd]
file: contract.md
max: 1100
---
## detail
# Reading the contract (module bcdd)

The contract is `bcdd/contrato.md`, or the file the project's `contract.path` setting names. Read the sections you need, not the whole file.

1. Section 3 lists the business rules (RN-nn) and section 4 the requirements (REQ-nn); a requirement's column "Reglas" names the RN it applies. For the change at hand, name the RN it could break, even for a bug fix.
2. Only rows whose Estado is Acordado (or Vigente, for context) are built. "A confirmar" and "Descartado" rows are asked about, never built.
3. Detail test: a change is a detail of an approved requirement only if it touches no RN text, no "Listo cuando" and no Estado. A detail needs one line from me; the bcdd skill records it in Cambios and the contract keeps its state. Anything else changes the contract first.
4. A contract in `borrador`: say so and ask me; my answer is the confirmation.
5. Cite the REQ in the task file (`Requirement:`) and list the RN at stake (`Rules at stake:`).
