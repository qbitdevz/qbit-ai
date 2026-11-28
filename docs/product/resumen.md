# qbit-ai como producto: resumen para vos

Es el resumen de `docs/product/product.md`, escrito el 2026-11-28. Es una propuesta: nada está decidido hasta que lo digas vos.

## Lo que pediste

Que cualquier persona lo instale con un solo comando, desde una compu vacía. Que no lleve tus reglas personales ni las de tu empresa. Que uses la madurez de gentle-ai y gentle-shell y la mejores. Y que lo que más cuide sea que las reglas, las skills, el prompt y el harness funcionen juntos, sin repetirse, sin ruido y sin que el agente invente o haga lo que no debe.

## Dónde estamos, sin maquillaje

- Hoy `qbit` llama al `pi` que ya tengas instalado. En una compu vacía no anda. Los workers hacen lo mismo.
- No hay CI: las 513 pruebas corren solo en tu Windows. Nunca se probó en Mac ni en Linux.
- Al arrancar se copian tus reglas personales de `~/.pi/agent`. Eso lo sacamos.
- El núcleo todavía lleva tu forma de trabajar (contrato, archivo de tarea) y nombra `qbit-vault`, que es tu herramienta.
- "19.800 contra 60.500 tokens" es verdad, pero las reglas del núcleo son solo unos 1.500 de esos 19.800. El resto (Pi, herramientas) nunca se midió por separado. Hasta medirlo no podemos decir "optimizado".
- Con Haiku, dos reglas en texto fallan (subir a Tracked una regla de negocio: 0 de 2; preguntar ante algo ambiguo: 1 de 2). Cuando una regla se pudo pasar a código, funcionó (2 de 2).

## Qué propongo

**Dos piezas, un repositorio.** El *núcleo* (reglas, skills, guardas, memoria, delegación, revisión) sirve para Pi, Claude Code, Codex y OpenCode. El *producto* (lanzador, instalador, comandos, pantalla) es solo para Pi. El núcleo no conoce al producto.

**Instalación.** Un comando por sistema, sin permisos de administrador. Trae su propio Node y su propio Pi con versión fija, y las herramientas (memoria Engram, Context7, CodeGraph). Si algo falla, queda todo como estaba. Tiene actualizar con vuelta atrás, `doctor` y desinstalar. El login del modelo es guiado: cualquier proveedor que Pi soporte; el puente de Claude es una opción más, tuya.

**Contexto sin ruido.** Cada regla vive en un solo lugar. Cada capa tiene un tope en bytes y un test que falla si se pasa. Hay un test que detecta frases repetidas entre núcleo, skills, herramientas y mensajes. El núcleo se genera: si no tenés CodeGraph o no usás contrato, esas líneas no se cargan.

**Que no invente ni se pase de lo pedido.** Lo que se puede revisar con datos va en código (declarar antes de escribir, confirmar push, credenciales, interfaz sin sistema de diseño). Lo que es criterio va en texto. Nuevo: comparar el informe final contra lo que realmente se ejecutó, y probar siempre con un modelo chico.

**Tus reglas.** Quedan fuera. Si querés usarlas, las agregás vos con un comando, como un "pack" desde tu propio repositorio. Nada se copia solo.

**Calidad.** CI en Windows, Mac y Linux (gratis mientras el repositorio sea público; lo verifiqué en la documentación de GitHub el 2026-11-28). Pruebas de instalar, actualizar y desinstalar en máquinas limpias. Pruebas con modelos reales a mano antes de cada versión, para no gastar cuota ni dejar claves en GitHub. Versiones con changelog.

## Orden de trabajo

| Fase | Qué | Cómo sabemos que terminó |
|---|---|---|
| 0 | Medir y proteger la base | CI verde en 3 sistemas; tabla medida por capa; topes como tests |
| 1 | Runtime propio (Pi fijo, sin `pi` global) | Anda con `pi` fuera del PATH |
| 2 | Instalar, actualizar, doctor, desinstalar | Pruebas en 3 sistemas limpios; no queda nada al desinstalar |
| 3 | Login y herramientas | Memoria guarda y busca; primera ejecución sin errores |
| 4 | Núcleo pulido | Dentro de los topes (unos 20.000 tokens); pruebas con modelos pasan |
| 5 | Otros agentes | Instala y desinstala limpio; una guarda bloquea en cada uno |
| 6 | Pantalla y comandos | En paralelo desde que cierra la fase 1, cada uno con su criterio |
| 7 | Extras | Al final |

## Lo que tenés que decidir (en el documento está cada opción)

1. ¿Cuándo arrancan la pantalla y los comandos? Ya decidiste hacerlos junto con el núcleo; recomiendo arrancarlos apenas qbit tenga su propio Pi (fase 1), en paralelo con el resto, así no se rehacen.
2. ¿Los comandos de instalación viven en GitHub Releases? Recomiendo que sí, y más adelante una dirección corta.
3. ¿Qué Node usamos? Recomiendo uno propio y privado.
4. ¿Tu método (contrato y tareas) es parte del núcleo o un módulo opcional? Recomiendo módulo.
5. ¿Tu Working Agreement y lo de Tec5 como pack aparte, en tu repositorio? Recomiendo que sí.
6. ¿`qbit-vault` pasa a ser integración opcional? Recomiendo que sí.
7. ¿Qué otro agente primero? Recomiendo Claude Code, después Codex y OpenCode.
8. ¿Traemos Engram incluido? Recomiendo que sí, previa revisión de su licencia.
9. ¿Un solo `qbit update` en vez de `update` y `upgrade`? Recomiendo que sí; solo avisa, no instala solo.
10. ¿Telemetría? Recomiendo ninguna.
11. ¿Quién corre las pruebas con modelos reales? Recomiendo a mano, antes de cada versión.
12. ¿Qué proveedores probamos? Recomiendo tres caminos y el resto "anda si Pi anda".
13. ¿Firma y confianza? Recomiendo checksums, sin certificados pagos.
14. ¿Repositorio público y MIT? Recomiendo que sí; de eso depende que el CI sea gratis.
15. ¿Versión de Pi fija por release, con prueba semanal de la más nueva? Recomiendo que sí.

## Lo que no leí

Solo ojeé `rules-design.md`, `rules-design-checks.md` y los documentos de `docs/reference/` (los busqué, no los leí enteros). No leí `docs/build/`. No verifiqué licencias de Engram, CodeGraph y Context7. Nada se corrió en Mac ni Linux.
