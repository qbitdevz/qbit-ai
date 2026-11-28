# Modos de BCDD

Leé solo la sección del modo que te toca.

## Fuentes (común a Iniciar, Adoptar y Actualizar)

1. **Descubrir.** Primero lo que el usuario pasó en el mensaje. Después buscá en el repo sin asumir
   estructura: `docs/`, `documentacion/`, `transcripciones/`, `reuniones/`, `meetings/`, `notas/`,
   archivos con fechas o con palabras como reunión, acta, minuta, transcript.
2. **Clasificar.** Separá material del cliente (reuniones, pedidos, documentos suyos) de
   documentación técnica. Solo lo primero es fuente del contrato.
3. **Confirmar una sola vez.** Mostrá la lista y preguntá: "¿Es todo, o hay material en otro lado
   (Drive, mails, chats, audios)?". Si no hay quien responda, seguí y declaralo.
4. **Declarar.** Sección 6: cada ruta usada y cada fuente externa que no pudiste leer.
5. **Material extenso.** Si no entra todo junto, procesá un archivo por vez: extraé de cada uno
   problema, reglas, pedidos, descartes y preguntas con su puntero, y redactá recién al final desde
   esas notas. No resumas de memoria lo que no leíste.
6. **Audio o video sin transcribir.** No lo podés leer: pedí la transcripción y anotalo como externo.
7. **Apuntes propios.** Si son notas del usuario y no palabras del cliente, separá lo que dijo el
   cliente (fuente: la nota) de lo que agrega el usuario (fuente `equipo`, "A confirmar"). Si no se
   distingue, preguntá una vez; sin respuesta, tratá lo dudoso como `equipo`. Si el usuario declara
   que algo ya funciona así y lo da por acordado aunque no haya registro, es "Vigente" (ver Adoptar).
8. **Lluvia de ideas con el cliente.** Lo que el cliente aceptó entra como regla o requisito; lo que
   solo se mencionó como posibilidad queda "A confirmar"; lo que se descartó va a Fuera de alcance.
   Idear sin el cliente cómo construir algo no es fuente del contrato.
9. **Datos sensibles.** Si las fuentes están en un repo versionado y traen precios, datos personales
   o información reservada, avisalo en una línea. No toques `.gitignore`.

Cuando dos fuentes se contradicen vale la más reciente y la contradicción se anota en Cambios.

## Iniciar

Proyecto sin contrato y sin código propio. Extraé: problema, resultados visibles, actores, flujo
principal, reglas de negocio y todo lo conversado que se descartó o postergó. Versión 1, `borrador`.
Lo que propone el equipo y el cliente todavía no validó entra con fuente `equipo` y estado
"A confirmar".

## Adoptar

Proyecto con código o historial y sin contrato. Además de las fuentes, leé el código (qué hace hoy,
visto por quien lo usa), `odd/tasks/*.md` si existen, el historial reciente de git, el README y la
memoria persistente si está disponible.

En un proyecto terminado o avanzado casi nada tiene registro: se resolvió antes de grabar, o es
criterio del equipo tras charlas con el cliente. No lo conviertas en dudas: armá una **línea base**.

1. **Proponer.** Con el código y las fuentes, listá en lenguaje llano las reglas que importan para
   cambios futuros (hasta unas 12) y las capacidades que ya funcionan, agrupadas (de 3 a 8, no una
   por pantalla). No es un inventario del sistema.
2. **Preguntar una sola vez**, con la lista completa: por cada punto, ¿ya funciona así y lo das
   por acordado, tenés dudas, o no es así? En la misma ronda, ¿qué se conversó y quedó afuera?
3. **Clasificar con la respuesta:**
   - Tiene respaldo en material del cliente: "Acordada/Acordado", con su puntero.
   - El usuario declara que ya funciona así y lo da por acordado: **"Vigente"**, con fuente
     `equipo · [nombre] · [fecha]` (podés sumar `código · ruta`). Sin pregunta abierta.
   - El usuario duda, o el código contradice lo que dice: "A confirmar", con pregunta abierta.
   - Nadie responde: fuente `código` y "A confirmar". Nunca marques "Vigente" por tu cuenta.
4. **Registrar** en Cambios v1: "Línea base: N reglas y M requisitos vigentes, declarados por
   [nombre]". Completá el aviso de línea base de la plantilla.

Reglas de la línea base:

- "Vigente" no frena nada ni se reconstruye; cambiarlo es un cambio de alcance y entra por
  Actualizar. Un requisito "Vigente" no necesita "Listo cuando".
- Al cliente no se le pregunta punto por punto: Compartir lleva lo vigente en un solo bloque para
  que avise si algo no es así. Lo que confirme pasa a "Acordada/Acordado" (ver Aprobar).
- Quien dirige el proyecto puede aprobar la línea base apenas la revisa; no hace falta esperar al
  cliente para salir de `borrador`.
- El código dice qué hace el sistema, no qué se acordó: lo que solo sale del código y nadie
  declaró lleva fuente `código` y queda "A confirmar".
- **Si el sistema hace algo distinto de lo acordado** (por ejemplo, otro plazo u otro límite), la
  regla se escribe como se acordó, y la diferencia va como pregunta abierta ("se acordó X, el
  sistema hoy hace Y: ¿se corrige?") y como "Diferencia detectada" en Cambios. No elijas vos cuál vale.
- Escribí en lenguaje llano las reglas que el código ya aplica. Es lo más valioso de adoptar.
- Marcá "Entregado" únicamente lo que el usuario confirme como entregado o lo que tenga evidencia
  explícita de cierre (por ejemplo, tarea cerrada con verificación en `odd/tasks/`).
- "Fuera de alcance" no se deduce del código. Sale de las fuentes o de lo que el usuario responda
  en la ronda única; si no hay nada, escribí "Sin exclusiones registradas", sin abrir una pregunta.
- En repos grandes, trabajá por módulo (ver `redaccion.md`, Proyectos grandes).

## Actualizar

Primero decidí si el cambio es un **detalle** (camino corto, más abajo) o un cambio (los pasos de esta lista).

1. Leé el contrato vigente completo; después, el material nuevo completo.
2. Clasificá cada hallazgo: Nuevo, Modificado, Eliminado, o pasa a Fuera de alcance. Aplica igual a
   las reglas: una regla que cambia se reescribe en su fila y el antes/ahora va a Cambios.
3. **Antes de escribir**, mostrá el impacto en una lista corta y marcá lo que contradice algo ya
   aprobado o ya entregado. Si el usuario está presente, esperá su visto bueno.
4. Escribí: `version` +1, `actualizado`, `ultima_fuente`, `estado: borrador`, vaciá
   `aprobado_equipo` y `aprobado_cliente`, y agregá la entrada en Cambios (la más nueva arriba).
5. Recalculá la columna Cambio de todas las filas respecto de la versión anterior.
6. Un requisito o regla eliminado queda como Descartado/Descartada durante esa versión; en la
   siguiente sale de la tabla y solo queda en Cambios.
7. Cerrá las preguntas abiertas que el material nuevo responde y anotá la respuesta en Cambios.

### Detalle

Una aclaración dentro de un requisito ya aprobado. Es un detalle solo si cumple las tres:

- no cambia el texto de ninguna regla (RN);
- no cambia ningún "Listo cuando";
- no cambia ningún estado, y no agrega ni elimina ningún REQ ni RN.

Si dudás, no es un detalle: seguí los pasos de arriba. Un detalle necesita una línea de una persona
("sí, es un detalle") y nunca se supone.

1. Mostrá el detalle en una línea y pedí esa línea. Sin ella no escribas nada.
2. Aplicá el cambio donde corresponda y agregá, al final de la entrada de la versión vigente en
   Cambios, una sola línea: `- detalle · [nombre] · [AAAA-MM-DD] · [qué]`. El nombre es el de la
   persona que dio su visto bueno.
3. No cambies `version`, `estado`, `aprobado_equipo` ni `aprobado_cliente`: el contrato sigue como
   estaba. Podés actualizar la fecha de `actualizado`. No recalcules la columna Cambio.
4. Cerrá con el Output Contract e indicá que fue un detalle.

## Consultar

Respondé desde el contrato citando ID. No modifiques nada. Si preguntan por el avance de
construcción, el contrato no lo sabe: miralo en `odd/tasks/` o en el seguimiento del proyecto y
decí de dónde lo sacaste.

## Recorrido

Para cuando se construyó más rápido de lo que se conversó y hay que probar la aplicación o
mostrársela al cliente. Compara lo acordado con lo construido. No modifica el contrato ni el código.

1. Leé el contrato completo. Si no hay contrato, pasá primero por Adoptar.
2. Leé el código visto por quien lo usa (qué puede hacer cada rol y qué reglas aplica),
   `odd/tasks/*.md` si existen y el historial de git posterior a `actualizado`. En repos grandes,
   trabajá por módulo y decí cuáles quedaron sin revisar.
3. Redactá el recorrido con `assets/recorrido.md` y mostralo en la respuesta. No lo guardes como
   archivo salvo que lo pidan; si lo piden, va como `recorrido-[AAAA-MM-DD].md` junto al contrato.
   Es una foto de ese día, no un documento que se mantiene.
4. No ejecutes la aplicación salvo que te lo pidan. Describí lo que el código hace y aclará que no
   lo verificaste en uso.
5. Cerrá ofreciendo el paso siguiente: lo que el usuario declare sobre lo construido fuera del
   contrato entra por Actualizar, como "Vigente" si lo da por acordado o "A confirmar" si hay que
   consultarlo. No lo decidas vos, y no lo pegues en el contrato dentro de este modo.

Lo construido fuera del contrato no es un error: es lo que el equipo resolvió sobre la marcha y
todavía nadie anotó. Nombralo sin juzgarlo.

## Compartir

Genera la versión para el cliente. No cambia el contrato.

1. **Mensaje:** redactá el texto con `assets/mensaje-cliente.md` y mostralo en la respuesta.
2. **Documento (si lo piden o el mensaje no alcanza):**
   `node <carpeta de la skill>/scripts/exportar.mjs <contrato>` genera `contrato-cliente.html` junto
   al contrato: una página lista para enviar o imprimir a PDF, sin rutas internas.
3. Recordale al usuario que la respuesta del cliente vuelve a entrar por Actualizar o Aprobar.

## Aprobar

Solo cuando una persona lo dice de forma explícita.

- Aprobación de quien dirige el proyecto: `estado: aprobado` y
  `aprobado_equipo: [nombre] · [fecha]`.
- Aprobación del cliente: `aprobado_cliente: [nombre] · [fecha] · [medio: mail, WhatsApp, reunión]`.
- Con la respuesta del cliente, pasá a "Acordado/Acordada" lo que confirmó, incluido lo "Vigente",
  y registralo en Cambios.
- Cualquier cambio posterior que no sea un detalle vuelve todo a `borrador`. Un detalle (ver Actualizar)
  no cambia el estado ni las aprobaciones: la persona que lo confirma queda en su línea de Cambios.

## Construir

BCDD no implementa. Cuando piden construir algo del contrato:

- Si está en `borrador`, avisalo y pedí confirmación. Si lo que se va a construir es un detalle (ver
  Actualizar) y la persona lo confirma en una línea, anotá esa confirmación en Cambios con la línea
  `- detalle · [nombre] · [AAAA-MM-DD] · [qué]` bajo la versión vigente, sin cambiar el estado. La
  confirmación de cualquier otra cosa no se registra en el contrato.
- Pasá referencias, no resúmenes: ruta del contrato, ID a construir y rutas de sus fuentes.
- Rigen las reglas de la sección 7 del contrato. Seguí después el flujo de desarrollo del proyecto
  (ODD u otro); tareas, pruebas y evidencia viven ahí, no en el contrato.
- Cuando el usuario confirme la entrega de un requisito, cambiá su Estado a "Entregado". Nada más.
