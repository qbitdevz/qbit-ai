# qbit-ai y qbit-shell como productos: resumen para vos

Es el resumen de `docs/product/product.md`, escrito el 2026-11-28 y ajustado a D48 (dos productos en dos repositorios). Es una propuesta: nada está decidido hasta que lo digas vos, salvo D48, que ya es tuyo.

## Lo que pediste

Que cualquier persona lo instale con un solo comando, desde una compu vacía. Que no lleve tus reglas personales ni las de tu empresa. Que uses la madurez de gentle-ai y gentle-shell y la mejores. Y que lo que más cuide sea que las reglas, las skills, el prompt y el harness funcionen juntos, sin repetirse, sin ruido y sin que el agente invente o haga lo que no debe.

## Dónde estamos, sin maquillaje

- Hoy todo vive en este repositorio y `qbit` llama al `pi` que ya tengas instalado. En una compu vacía no anda. Los workers hacen lo mismo.
- No hay CI: las 513 pruebas corren solo en tu Windows. Nunca se probó en Mac ni en Linux.
- Al arrancar se copian tus reglas personales de `~/.pi/agent`. Eso lo sacamos.
- El núcleo todavía lleva tu forma de trabajar (contrato, archivo de tarea) y nombra `qbit-vault`, que es tu herramienta.
- "19.800 contra 60.500 tokens" es verdad, pero las reglas del núcleo son solo unos 1.500 de esos 19.800. El resto (Pi, herramientas) nunca se midió por separado. Hasta medirlo no podemos decir "optimizado".
- Con Haiku, dos reglas en texto fallan (subir a Tracked una regla de negocio: 0 de 2; preguntar ante algo ambiguo: 1 de 2). Cuando una regla se pudo pasar a código, funcionó (2 de 2).

## Qué propongo

**Dos productos, dos repositorios (D48).** *qbit-ai* es la ingeniería: reglas, skills, guardas, memoria, delegación, revisión, pruebas con modelos y su propio instalador para Pi (como paquete común), Claude Code, Codex y OpenCode, como gentle-ai. *qbit-shell* (`github.com/qbitdevz/qbit-shell`, público) es el producto sobre Pi, como gentle-shell: lanzador, Node y Pi propios con versión fija, instalación en un comando, pantalla con tu identidad, comandos, `doctor`, backups, actualizar, desinstalar. qbit-shell fija una versión de qbit-ai; qbit-ai nunca depende de qbit-shell. Un cambio que toca los dos sale primero en qbit-ai y después qbit-shell sube su versión fija. Lo que cuesta: un arreglo en qbit-ai le llega al usuario de qbit-shell recién cuando sale una versión nueva de qbit-shell.

**Qué se muda a qbit-shell** (cuando aprobés esto): `bin/qbit.mjs`, `bin/setup.mjs` y las ramas `feat/p1-install` (scripts de instalación, D46) y `feat/p1-commands` (doctor, backup, update, upgrade, D47). Se queda en qbit-ai: `rules/`, `skills/`, guardas, memoria, delegación, revisión y `trials/`. No revisé qué otros archivos de la raíz son núcleo y cuáles producto: es la primera tarea de la mudanza.

**Integraciones opcionales** que ofrece el instalador de qbit-shell: `qbit-vault` (secretos) y `qbit-jay` (memoria). La memoria usa Engram detrás de la interfaz de guardar y buscar hasta que qbit-jay esté listo; ahí se cambia la implementación. El núcleo no nombra ninguna de las dos herramientas.

**Instalación.** Un comando por sistema desde qbit-shell, sin permisos de administrador, con su propio Node y Pi, y las herramientas (Engram, Context7, CodeGraph). Si algo falla, queda todo como estaba. Actualizar con vuelta atrás, `doctor` y desinstalar. El login del modelo es guiado: cualquier proveedor que Pi soporte; el puente de Claude es una opción tuya. Segundo camino: el instalador de qbit-ai pone el núcleo en un agente que ya tenés, con bloques marcados y sin pisar tus archivos. Todavía no está decidido cómo se consigue ese instalador.

**Contexto sin ruido.** Cada regla vive en un solo lugar. Cada capa tiene un tope en bytes y un test que falla si se pasa. Hay un test que detecta frases repetidas entre núcleo, skills, herramientas y mensajes. El núcleo se genera: si no tenés CodeGraph o no usás contrato, esas líneas no se cargan.

**Que no invente ni se pase de lo pedido.** Lo que se puede revisar con datos va en código (declarar antes de escribir, confirmar push, credenciales, interfaz sin sistema de diseño). Lo que es criterio va en texto. Nuevo: comparar el informe final contra lo que realmente se ejecutó, y probar siempre con un modelo chico.

**Tus reglas.** Quedan fuera. Si querés usarlas, las agregás vos con un comando, como un "pack" desde tu propio repositorio. Nada se copia solo.

**Calidad.** CI en Windows, Mac y Linux en los dos repositorios (gratis mientras sean públicos; lo verifiqué en la documentación de GitHub el 2026-11-28). Pruebas de instalar, actualizar y desinstalar en máquinas limpias. Pruebas con modelos reales a mano antes de cada versión, para no gastar cuota ni dejar claves en GitHub. Versiones con changelog.

## Orden de trabajo

Cada repositorio avanza en orden; el único vínculo es la versión fija. Cada fase se cierra con un criterio medible.

| Fase | Repo | Qué | Cómo sabemos que terminó |
|---|---|---|---|
| 0a | qbit-ai | Medir y proteger la base; primera versión etiquetada | CI verde en 3 sistemas; tabla medida por capa; topes como tests |
| 0b | qbit-shell | Armar el repositorio, mudar lo del producto | CI verde; ninguna regla del núcleo adentro |
| 1 | qbit-shell | Runtime propio (Pi fijo, sin `pi` global) | Anda con `pi` fuera del PATH |
| 2 | qbit-shell | Instalar, actualizar, doctor, desinstalar | Pruebas en 3 sistemas limpios; no queda nada al desinstalar |
| 3 | qbit-shell | Login, herramientas, integraciones opcionales | Memoria guarda y busca; rechazar una integración deja todo andando |
| 4 | qbit-ai | Núcleo pulido | Dentro de los topes (unos 20.000 tokens); pruebas con modelos pasan |
| 5 | qbit-ai | Instalador para otros agentes | Instala y desinstala limpio; una guarda bloquea en cada uno |
| 6 | qbit-shell | Pantalla y comandos, en paralelo desde que cierra la fase 1 (C1) | Cada pieza con su criterio |
| 7 | qbit-shell | Extras | Al final |

## Lo que tenés que decidir (en el documento está cada opción)

1. ¿Cuándo arrancan la pantalla y los comandos? Ya decidiste hacerlos junto con el núcleo; recomiendo arrancarlos apenas qbit tenga su propio Pi (fase 1), en paralelo con el resto, así no se rehacen.
2. ¿Los comandos de instalación viven en GitHub Releases de qbit-shell? Recomiendo que sí, y más adelante una dirección corta.
3. ¿Qué Node usamos? Recomiendo uno propio y privado.
4. ¿Tu método (contrato y tareas) es parte del núcleo de qbit-ai o un módulo opcional? Recomiendo módulo.
5. ¿Tu Working Agreement y lo de Tec5 como pack aparte, en tu repositorio? Recomiendo que sí.
6. ¿Qué otro agente primero para el instalador de qbit-ai? Recomiendo Claude Code, después Codex y OpenCode.
7. ¿Un solo `qbit update` en vez de `update` y `upgrade`? Recomiendo que sí; solo avisa, no instala solo.
8. ¿Telemetría? Recomiendo ninguna.
9. ¿Quién corre las pruebas con modelos reales? Recomiendo a mano, antes de cada versión.
10. ¿Qué proveedores probamos? Recomiendo tres caminos y el resto "anda si Pi anda".
11. ¿Firma y confianza? Recomiendo checksums, sin certificados pagos.
12. ¿Los dos repositorios públicos y MIT? Recomiendo que sí; de eso depende que el CI sea gratis.
13. ¿Versión de Pi fija por release en qbit-shell, con prueba semanal de la más nueva? Recomiendo que sí.

Quedaron cerradas por D48: `qbit-vault` (integración opcional del instalador de qbit-shell) y memoria (Engram ahora, qbit-jay después). Por eso la lista bajó de 15 a 13 y se renumeró.

## Lo que no leí

Solo ojeé `rules-design.md`, `rules-design-checks.md` y los documentos de `docs/reference/` (los busqué, no los leí enteros). No leí `docs/build/`. No verifiqué licencias de Engram, CodeGraph y Context7. No leí D46 ni D47 (viven en las ramas retenidas) ni sé en qué estado está qbit-jay. Nada se corrió en Mac ni Linux.

## Tus respuestas (28/11)

Respondiste los 13 puntos; quedaron en D49. Donde elegiste distinto de lo recomendado manda tu respuesta: ODD, TDD, RDD, verificación independiente y commits chicos van obligatorios en el núcleo, BCDD opcional, y entran todas las metodologías de gentle-ai mejoradas; tus reglas no van como pack; los tres agentes a la vez.
