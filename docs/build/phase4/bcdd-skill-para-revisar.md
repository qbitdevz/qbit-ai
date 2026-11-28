# Tu skill `bcdd` dentro de qbit-ai: qué cambió, para que la leas antes de publicar

Estado: **la leíste y decidiste publicarla** (sección 5). Hasta que se haga el release, sigue sin publicar. La copia está en la rama `feat/p4-u3`, en `skills/bcdd/`. Tu original
(`~/.agents/skills/bcdd`) no se tocó. Nada sale a un release hasta que vos lo digas (D51.2).

Para ver todo de una vez, desde la carpeta del repo:

```
diff -r ~/.agents/skills/bcdd skills/bcdd
```

Lo que no aparece en ese `diff` es idéntico a tu versión: la plantilla, el ejemplo, el mensaje al
cliente, el recorrido, `redaccion.md`, `exportar.mjs`, y el idioma (español, con tu voseo).

## 1. Los tres cambios de la D14

1. **Camino "Detalle" en Actualizar y Aprobar** (`references/modos.md`, y una fila nueva en la tabla
   de modos de `SKILL.md`).
   - Es un detalle solo si no cambia el texto de ninguna regla (RN), ningún "Listo cuando" ni ningún
     estado, y no agrega ni quita ningún REQ o RN. Si hay duda, no es detalle y se sigue el camino de
     siempre.
   - Hace falta una línea de una persona ("sí, es un detalle"). Sin esa línea no se escribe nada.
   - Se agrega **una sola línea** al final de la versión vigente en Cambios:
     `- detalle · [nombre] · [AAAA-MM-DD] · [qué]`.
   - **No cambian** `version`, `estado`, `aprobado_equipo` ni `aprobado_cliente`. Sí puede cambiar la
     fecha de `actualizado` (es una fecha, no un estado; lo decidí yo, decime si no lo querés).
   - En Aprobar, "cualquier cambio posterior vuelve todo a borrador" pasó a "cualquier cambio posterior
     **que no sea un detalle**".
2. **El linter acepta esa línea** (`scripts/lint.mjs`). Las líneas de Cambios que empiezan con
   `detalle` (o `detail`) se cuentan y se validan: si les falta el nombre, la fecha (AAAA-MM-DD) o el
   texto, es un error con el formato correcto en el mensaje. Una línea de detalle bajo una versión
   vieja está bien (es historia). El resumen del linter ahora trae `detalles`.
3. **Construir registra la confirmación de un detalle** (`references/modos.md`). Si el contrato está en
   `borrador` y lo que se va a construir es un detalle que la persona confirma en una línea, esa
   confirmación se anota en Cambios con la misma línea `- detalle · …`, sin cambiar el estado. Con
   cualquier otra cosa la confirmación no se registra, como antes.

## 2. Un cuarto cambio, que no pediste (revertido: ver sección 5)

Lo que sigue es lo que te mostré. **Decidiste la descripción larga, así que `SKILL.md` volvió a la descripción original (910 caracteres).** Lo de abajo queda como historia de la decisión.

- **La `description` de `SKILL.md` pasó de unos 1.000 caracteres a 157.** qbit-ai lista la skill en
  cada sesión donde el módulo está encendido y su presupuesto para esa línea es de 160 caracteres. Se
  perdió la lista larga de disparadores ("transcripción, acta, lluvia de ideas…"). Si preferís la
  larga, hay que subir el tope en `test/context-budget.json` (`moduleSkills.bcdd`) y se paga en
  cada sesión con contrato. La versión nueva: *"Contrato de negocio (BCDD): reunión o cambio de
  alcance con el cliente, reglas de negocio, fuera de alcance, resumen al cliente. No para bugfix ni
  refactor."*
- La versión de `SKILL.md` pasó de 0.4.0 a 0.5.0.

## 3. Lo que saqué por ser personal o de tu instalación

- `.bcdd-manifest.json`: nombraba tu repo (`qbitdevz/bcdd`) y una ruta de tu máquina. No se copió.
- `scripts/doctor.mjs` entero: revisaba la instalación por manifiesto, miraba si había versión nueva en
  tu repo de GitHub, sugería `curl … | sh` / `irm … | iex` de tu repo y consultaba el registro de
  skills de gentle-ai. Dentro de qbit-ai la skill viaja con el paquete y no se instala sola, así que
  no tenía nada que revisar. La línea que lo nombraba en `SKILL.md` también salió.
- `SKILL.md`, regla dura 5: la lista `.atl/`, `.pi/`, `.claude/`, `.agents/` quedó en "`AGENTS.md`,
  `CLAUDE.md`, `odd/` ni la configuración de otras herramientas".
- `SKILL.md`, Output Contract: "por ejemplo `mem_save` de Engram" quedó en "si hay memoria
  persistente".
- Ninguna otra mención de tu empresa, tu Working Agreement, rutas tuyas o nombres de tus
  herramientas había en la skill. El test `test/skill-bcdd.test.ts` (K5) lo vigila: falla si vuelve a
  aparecer Tec5, qbitdev, qbit-vault, Engram, gentle, `.atl`, `.pi/`, una ruta `C:\` o `doctor.mjs`.

## 4. Cosas que te dejo para que decidas

- **Voseo.** El texto sigue en tu español rioplatense ("Leé", "Buscá", "decí"). Para otros hispanohablantes
  se lee bien, pero es tuyo; no lo toqué.
- **`exportar.mjs` carga Mermaid desde un CDN (jsdelivr) cuando se abre el HTML.** Sin conexión muestra
  los pasos como lista. Es tu comportamiento; lo dejo igual y te lo señalo porque es una llamada de red
  del navegador de quien recibe el archivo.
- **(Resuelto en la sección 5.)** **`exportar.mjs` muestra al cliente "Qué cambió" de la última versión**, así que una línea
  `- detalle · Ana · …` aparece ahí con el nombre de la persona. Si no querés que salga, hay que
  filtrar esas líneas en el exportador (no lo hice).
- **El ejemplo (`ejemplo-contrato.md`) no tiene ninguna línea de detalle**, porque está en `borrador`
  y un detalle solo tiene sentido sobre algo aprobado. El formato está en `modos.md`.
- **Cuándo está encendido el módulo.** La skill solo se lista si el proyecto tiene una carpeta
  `bcdd/` con algún archivo, o si el usuario pone `modules.bcdd: "on"` en su configuración, o
  `contract.path` en la del proyecto. Con el módulo apagado, qbit-ai no dice nada de contratos.

## 5. Lo que decidiste

Tus respuestas, tal cual:

- Publicar: "Sí, publicala".
- Descripción de `SKILL.md`: "Larga, como la original".
- Nombres en el resumen al cliente: "Sacarlo del resumen al cliente".
- Fecha `actualizado` en un detalle: "Sí, cambia la fecha".

Qué se hizo con cada una:

- **Descripción larga.** `SKILL.md` tiene otra vez la descripción de tu original, sin cambios (910 caracteres, dentro del
  tope de 1.024 de Pi). El costo: con el módulo encendido la skill agrega **921 bytes** a la primera llamada (antes 157);
  con el módulo apagado no cuesta nada. El tope de `test/context-budget.json` para esa descripción subió a 1.020 bytes.
- **Resumen al cliente.** `scripts/exportar.mjs` ahora muestra las líneas de detalle sin el nombre de quien las confirmó:
  `detalle · AAAA-MM-DD · qué`. En el contrato el nombre sigue. Hay un test (K7) que lo comprueba.
- **Fecha.** Sin cambios: un detalle actualiza `actualizado` y nada más del frontmatter (era lo que ya hacía).
- **Publicar.** Hecho el cambio en la rama `feat/p4-u3`; el merge y el release los hacés vos (R42).
