# Fase 4 en una página: el núcleo y las reglas, pulidos

Para vos, el dueño. Es un resumen del plan completo (`00-plan.md` y los 13 documentos que lo acompañan). Todo está escrito, nada está construido todavía.

## Qué es la fase 4

Es la fase en la que qbit-ai pasa de "un montón de reglas escritas a mano" a un núcleo prolijo, más chico y con más cosas que se **comprueban solas** en vez de depender de que el modelo se acuerde. Vos pediste que ODD, TDD y RDD sean obligatorios, que BCDD sea opcional, que haya verificación independiente según el riesgo, commits por unidad de trabajo y todo lo bueno de gentle-ai, mejorado. Eso es lo que se planifica acá.

## Lo que cambia, en palabras de todos los días

1. **Cada regla se escribe una sola vez** (en una ficha) y de ahí se generan el núcleo, los textos de los workers y las descripciones de las herramientas. Se acabó escribir lo mismo en tres lugares. También se arregla el archivo `report.md` que el núcleo nombraba y no existía.
2. **Medimos con modelos de verdad**, no solo contando bytes. Se arma un kit para probar a mano, con cinco corridas por caso, y lo primero que se prueba son las dos descripciones que acortamos en la fase 0 (`qbit_ask` y `qbit_remember`), que nunca se habían probado.
3. **BCDD pasa a ser un módulo**: se prende solo si el proyecto tiene una carpeta `bcdd/` (o si lo prendés vos). Quien no lo usa no lee ni una palabra de contrato. Y el mensaje de credenciales deja de nombrar a `qbit-vault`.
4. **Una sola lista de seis riesgos altos** (datos, seguridad, contratos de otros, concurrencia, instaladores/dependencias, regresión que nadie vería) que usan por igual el tamaño de la tarea, el verificador y la revisión. Toda tarea de código cierra con una línea de riesgo.
5. **El cierre lo imprime el programa**: lo que se corrió, el riesgo, la revisión, la memoria. El modelo solo escribe el resultado y lo que sigue. Y **no puede decir "pasaron los tests" si la sesión no los corrió**: el cierre se rechaza, y si lo escribe en el texto final, aparece un aviso.
6. **TDD con prueba**: cada tarea terminada tiene anotado que el test falló primero (RED) y que después pasó (GREEN), y el cierre lo compara con lo que realmente se ejecutó.
7. **El documento de la tarea** tiene una línea "Next" y una copia en la memoria; al retomar (o después de compactar) se comparan los dos. Si el archivo perdió avance, se guardan ambas versiones y se te pregunta.
8. **Verificación independiente solo cuando hay riesgo alto**, con una corrección acotada: una tanda de arreglos, un chequeo, y si sigue mal queda "parcial". Nunca un bucle sin fin.
9. **Commits por unidad**: las tareas de peso se hacen en una rama de feature, un commit por unidad con sus tests, y no se puede cerrar con trabajo sin commitear (salvo que lo digas).
10. **Revisión de código propia** (sin depender del programa de gentle-ai): hasta cuatro "miradas" según el riesgo, te pregunta una vez si querés revisar, corrige una sola vez y deja constancia. Una revisión nunca autoriza entregar.
11. **Autorización remota**: nada de `ssh`, `scp` o subir archivos a un servidor sin que vos confirmes destino, operación y credencial. No es un candado perfecto y el plan lo dice.
12. **Skills**: el programa le pasa a cada worker las rutas exactas de las skills que corresponden (sin crear archivos `.atl/` en tus proyectos) y avisa una vez cuando una skill parece servir.
13. **Idioma y persona**: el chat va en tu idioma, todo lo que se escribe en el proyecto va en inglés salvo que pidas otra cosa. La persona es opcional y viene apagada.

## Los números

- Lo que qbit-ai pone en la primera llamada: hoy **12.436 bytes**; al final, unos **11.050** (−11 %). Núcleo: de 6.149 a unos 5.035 bytes. Ningún paso del camino pasa de lo de hoy.
- Primera llamada real, en una instalación limpia: hoy **9.595 tokens**; la meta es **no pasar de 9.595** (la estimación es unos 9.100) y se vuelve a medir con una sesión real antes de dar la fase por terminada.
- Son **13 piezas**, unas **7.600 líneas** cambiadas en total, ninguna pieza pasa de unas 800 y cada commit apunta a unas 400.
- Orden de construcción: reglas en fichas → kit de pruebas → módulo BCDD → tamaño/riesgo/cierre → afirmaciones contra hechos → TDD → documento de tarea → verificación → commits → revisión → autorización remota → skills → idioma y persona.

## Lo que este plan NO incluye (te lo dejo dicho)

El registro de cambios y el flujo de publicación, el "recibo de alcance" y el retiro de reglas que no se usan, y el chequeo de archivos a medio escribir cuando se corta un worker. Los dejé afuera porque no estaban en tu lista; te propongo una pieza chica aparte.

## Lo que tenés que decidir (5 cosas, con mi recomendación)

1. **Revisión de código y tu suscripción**: ¿que pregunte antes de cada revisión de cambio riesgoso (recomendado), que corra sola, o que se ofrezca en cada commit?
2. **Qué skill de BCDD va en el módulo**: publicar la tuya con los 3 cambios que ya aprobaste (recomendado, después de que la revises), escribir una nueva, o no poner ninguna.
3. **Persona**: ¿viene alguna incluida? Recomiendo ninguna (solo el mecanismo); la voz de marca va en qbit-shell.
4. **Cuánta suscripción gastar en las pruebas con modelos**: recomiendo, mientras se construye, solo los casos de cada pieza con el modelo chico, y antes de cada release 22 casos clave con los dos modelos (unas 220 corridas; no lo medí sobre tu cuota).
5. **Copia del documento de tarea en la memoria**: es un cuarto tipo de entrada que no estaba en tu decisión D24 (preferencias, decisiones, correcciones). Recomiendo dejarla, apagable con un solo ajuste.

Todo lo demás lo decidí yo y está marcado "decided by Opus, pending owner review" en cada documento. Si no contestás, se construye lo recomendado.
