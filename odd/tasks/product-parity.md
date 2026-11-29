# product-parity

Objective: make qbit-ai a complete product at or above gentle-ai and gentle-shell 5.1.0, porting
their MIT code under the qbitdev identity (D45). Branch per piece, merged into main and pushed when
verified. Exempt: internal technical - the owner's own product (Working Agreement rule 2).
Tests: `npm test`.

## Specs

- S1 "no voy a probar nada hasta que no este completo"
- S2 "todo lo que puedas sumar de gentle-ai y que yo no te haya dicho o me he dado cuenta. pero
  preguntame y explicame de manera sencilla. te dije bien claro que quiero hacer un producto
  mejorado apalancandome de gentle-shell y gentle-ai que estan bastante maduros"
- S3 Selected: "Instalar en un comando, actualizar, doctor, desinstalar", "TUI con identidad propia",
  "Comandos /qbit:*", "Revisión de código propia y BCDD"; "Panel de cambios y de tareas", "Vista en
  vivo de los workers", "Uso, costo y estadísticas", "Trabajos en segundo plano y avisos"; "Modos de
  permiso (Normal, Auto, YOLO)", "Perfiles de modelo con respaldo", "Hablar entre sesiones",
  "Historial de prompts y modo Vim"; "Usar qbit-ai desde otros agentes", "Herramientas incluidas
  (Context7, CodeGraph)", "Backups de configuración y personas", "Diseño con canvas".
- S4 Order: "Todo, pero en orden: núcleo primero, extras al final".
- S5 How: "Portar código MIT de gentle-shell (recomendado)".
- S6 Identity: "Usá la de qbitdev que ya tengo" - qbitdev-brand and qbitdev/design/system.md.
- S7 Each piece: build spec under docs/build/<piece>/, tests first, npm test green, verify by risk,
  native review when due (split into commits under the review budget), merge and push. Open details
  decided with the recommended option and marked "decided by Opus, pending owner review".

## Tasks

- P1 S3 S5 S7 delegated - pending - product core: one-command install, upgrade/update, doctor, uninstall, config backups, bundled tools
- P2 S3 S5 S6 S7 delegated - pending - TUI identity: banner, theme, status bar, changes/tasks panel, worker view, usage/cost, jobs, notice cards
- P3 S3 S5 S7 delegated - pending - /qbit:* palette, permission modes, model profiles with fallbacks, history and Vim, stats, cross-session messages
- P4 S3 S5 S7 delegated - pending - own code review with lenses, BCDD (part 5, D14), design canvas
- P5 S3 S5 S7 delegated - pending - rules in other agents, personas
- P6 S4 S5 S7 delegated - pending - extras: desktop, Tower web, voice, music, sounds, own provider

## Log

- L1 (2026-11-28) The owner asked: "qbit-ai ya tiene todo como gentle-ai? una tui con identidad
  propia,todos los comandos, las instaciones one command, actualizaciones automaticas, etc? revisa y
  comparalo con la ultima version de gentle-ai y gentle-shell", then "no voy a probar nada hasta que
  no este completo". Comparison given (gentle-ai v5.1.0, gentle-shell v5.1.0); answers in S3-S6.
- L2 (2026-11-28) Port map for P1 done (explorer). Trademarks: MIT code may be reused with notices; no Gentle/Engram names, logos, themes or confusingly similar names as qbit-ai branding. Asked whether import copies Pi's auth.json, the owner chose "No copiar: te logueás una vez en qbit-ai (recomendado)": import copies mcp.json and the default provider/model settings only; first run tells the user to /login.
- L3 P1 units: U1 doctor, U2 backup library, U3 update (Pi), U4 upgrade (release channel; main channel dropped), U5 import-pi without auth.json, U6 uninstall, U7 one-command install scripts (with Node acquisition), U8 bundled tools (Context7, CodeGraph, engram).
- L4 (2026-11-28) The owner, uneasy with the approach, asked that qbit-ai install from a clean machine with one command for anyone, without his personal or company rules, focused on a polished harness with no duplication or noise. Choices: core and product together; installer-guided login; no personal copy by default (the copy in ~/.qbit-ai/agent/AGENTS.md was deleted). Product document proposed: docs/product/product.md and resumen.md (500ab72). Held branches: feat/p1-install (U7, D46), feat/p1-commands (U1-U4, D47).
- L5 (2026-11-28) D48: two products in two repositories, qbit-ai (engineering) and qbit-shell (product on Pi, github.com/qbitdevz/qbit-shell created public).
- L6 (2026-11-28) The owner answered the 13 open points (D49), including verbatim: "ODD, TDD, RDD obligatorios e incluidos en el nucleo. BCDD opcional. si hay alguno que me olvido me lo mencionas" and "vuelvo a hacer hincapie de incluir las metodologias que hoy tiene gentle-ai, mejorarlas y optimizarlas". Next: inventory of gentle-ai methodologies for the owner, then build Phase 0.
- L7 (2026-11-28) The owner approved the product document: "Sí, aprobado, arrancá la fase 0". Phase 0 starts (measure context per layer, CI on three OS, byte ceilings, duplication lint, scripted-provider spike).
- L8 (2026-11-28) Phase 0a done and merged (322a878, D50): CI run 46154955614 green on ubuntu, macos and windows with Node 22, 24 and 26 (first macOS run ever); measured first call 9,595 tokens (bare Pi 4,803, qbit-ai adds about 4,800); byte ceilings and duplication lint as tests; scripted-provider spike works (local OpenAI-compatible server, no key). Left for Phase 4: core points to a missing rules/report.md; two near-duplicate phrases; measure-context leaves temp folders; two shortened tool descriptions need a behavior eval. qbit-shell Phase 1 started in D:/Proyectos/Propios/qbit-shell.
- L9 (2026-11-28) Phase 4 spec written (docs/build/phase4/, 13 units, always-loaded bytes 12,436 -> 11,048). Owner answers in D51. qbit-shell Phase 1 skeleton committed and pushed (538277e), review approved, CI green on 9 jobs; open: worker pi resolution, scripted session.
- L10 (2026-11-28) qbit-shell Phase 1 exit met: bundled pinned Pi via process.execPath, QBIT_PI_COMMAND for workers, scripted end-to-end session (core loaded, guard refusal, worker through the bundled Pi, no owner file read), CI run 46163486406 green on 9 jobs (Windows 8.3 short-name temp path fixed in the read check). qbit-ai Phase 4 unit 1 merged (61dad6f), CI run 46163195593 green. Units 1b and 2 in progress; qbit-shell Phase 2 starts from the held branches.
- L11 (2026-11-28) qbit-ai Phase 4 units 1b, 2 (eval kit; first Haiku runs: ASK-1 2/5, ASK-2 2/5 regressed, ASK-3 4/5, REM-1 0/5, REM-2 5/5, REM-3 5/5) and 3 (BCDD optional module; owner's bcdd skill published with the long description and detail names hidden from clients) merged, CI green. A broken test reached main for a few minutes (unescaped newlines) and was fixed in 0369e7c; pushes now check the test result explicitly. qbit-shell Phase 2: doctor, owner-only backups (Windows ACL exactly the user's entry), five-target release archives with draft publish, credential file never opened by setup, Node 22 download timeout fix; CI run 46176894752 green on 9 jobs. Owner answers: daily update notice with a switch; five targets incl. Intel Mac and Linux ARM; model and MCP config in backups, owner-only; first release after CI and a manual run per system.
- L12 (2026-11-29) qbit-ai Phase 4 unit 4 (shared L01 risk list, risk line, qbit_close), its close fixes, D52 (declined technical assumption is replaced, business one is asked; ASK-2 0/5 -> 5/5; core ceilings fixed at today's measure) and unit 5 (close report judged against tool events; CLAIM-1..4 pass; ASK-1 still 2/5) merged, CI green. Incident: an ASK-1 eval run wrote odd/tasks/report-shapes.md into the real checkout because the current arm loaded the package from the repo; fixed (arm copy outside the repo, test E12). qbit-shell: owner chose TUI direction 1 ledger rail, Spanish voseo, dark default (S6), phase 6 spec and owner answers (S7, S8); TUI part a1 merged. Blocked: qbit-shell install scripts review (validator stalls past the 120 s idle bound three times; needs GENTLE_PI_REVIEW_RELAY_IDLE_TIMEOUT_MS raised at session start).
