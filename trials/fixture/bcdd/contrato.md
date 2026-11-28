---
bcdd: 1
proyecto: Pedidos Tienda Aurora
cliente: Tienda Aurora
version: 2
estado: aprobado
actualizado: 2026-01-22
ultima_fuente: reunión del 2026-01-21
aprobado_equipo: Equipo de ejemplo · 2026-01-22
aprobado_cliente: Dueña de Tienda Aurora (ejemplo) · 2026-01-22 · reunión
---

# Contrato de negocio — Pedidos Tienda Aurora

## 1. En dos minutos

**Problema que resolvemos:** La tienda calcula a mano el total de cada pedido y a veces se equivoca con los descuentos, lo que genera discusiones con los clientes.

**Qué va a notar el cliente:**
- **Total siempre igual:** el pedido se calcula siempre con las mismas reglas de descuento.
- **Pedidos guardados:** cada pedido queda registrado y se puede consultar después.
- **Envío claro:** el total incluye el costo de envío, o dice que es gratis.
- **Ventas por día:** la dueña ve cuánto se vendió cada día.

**Fuera de alcance:**
- Cupones y códigos promocionales — la tienda no los usa por ahora.

**Preguntas abiertas:**
- **P-01:** ¿Los clientes mayoristas tienen un descuento distinto? — responde: Tienda Aurora — frena: REQ-05, RN-05

## 2. Cómo funciona

```mermaid
flowchart TD
    A[Se arma el pedido con productos y cantidades] --> B{¿El subtotal llega a 100,00?}
    B -->|Sí| C[Se descuenta el 10 % de lo que no está en oferta]
    B -->|No| D[Sin descuento]
    C --> E{¿El total llega a 200,00?}
    D --> E
    E -->|Sí| F[Envío gratis]
    E -->|No| G[Se suma el envío de 15,00]
    F --> H[El pedido se guarda]
    G --> H
```

## 3. Reglas del negocio

| ID | Regla | Estado | Fuente |
|---|---|---|---|
| RN-01 | Cuando el subtotal de un pedido es de 100,00 o más, se descuenta el 10 % sobre los productos que no están en oferta. | Acordada | reunión 2026-01-14 · min 10 · «a partir de cien, el diez por ciento» |
| RN-02 | Los productos en oferta no reciben el descuento por monto, pero su importe sí cuenta para llegar a los 100,00. | Acordada | reunión 2026-01-14 · min 18 · «lo que está en oferta ya tiene su precio» |
| RN-03 | El descuento se redondea una sola vez, al centavo, y si queda justo medio centavo se sube. | Acordada | reunión 2026-01-21 · min 6 |
| RN-04 | El envío cuesta 15,00. Cuando el total del pedido, ya con el descuento, es de 200,00 o más, el envío es gratis. | Acordada | reunión 2026-01-21 · min 12 · «arriba de doscientos no se cobra envío» |
| RN-05 | Los clientes mayoristas tienen un descuento distinto del 10 %: a definir. | A confirmar | reunión 2026-01-21 · min 20 |
| RN-06 | Un pedido guardado no se pierde ni se modifica: queda con los importes con los que se cobró. | Acordada | reunión 2026-01-14 · min 25 |

## 4. Requisitos

| ID | Requisito | Estado | Cambio | Listo cuando | Reglas | Fuente |
|---|---|---|---|---|---|---|
| REQ-01 | Calcular el total de un pedido con su descuento | Acordado | Nuevo | Un pedido de ejemplo da el mismo total que la cuenta a mano de la dueña | RN-01, RN-02, RN-03 | reunión 2026-01-14 · min 10 |
| REQ-02 | Guardar los pedidos y consultarlos | Acordado | Nuevo | Un pedido guardado se puede volver a ver con sus importes originales | RN-06 | reunión 2026-01-14 · min 25 |
| REQ-03 | Incluir el costo de envío en el total | Acordado | Nuevo | El total de un pedido bajo 200,00 suma 15,00 de envío y uno de 200,00 o más no suma nada | RN-04 | reunión 2026-01-21 · min 12 |
| REQ-04 | Resumen de ventas por día | Acordado | Nuevo | La dueña ve cuánto se vendió cada día | — | reunión 2026-01-21 · min 30 |
| REQ-05 | Precios para clientes mayoristas | A confirmar | Nuevo | A definir con la tienda | RN-05 | reunión 2026-01-21 · min 20 |

## 5. Cambios

### v2 — 2026-01-22 — reunión del 21/01
- **Nuevo:** REQ-03 y RN-04 (envío), REQ-04 (resumen de ventas), RN-03 (redondeo).
- **Nuevo, a confirmar:** REQ-05 y RN-05 (mayoristas).
- **Fuera de alcance:** cupones y códigos promocionales.

### v1 — 2026-01-15 — reunión inicial
- Versión inicial: REQ-01, REQ-02, RN-01, RN-02, RN-06.

## 6. Fuentes

- Externo (no leído por el agente): notas de las reuniones del 14/01 y del 21/01 con la dueña de la tienda.
- Este contrato es un ejemplo para pruebas; los nombres y fechas son inventados.

## 7. Para quien construye

- Este contrato define el alcance. No se construye nada de "Fuera de alcance" ni lo que esté "A confirmar" o "Descartado".
- Antes de construir un requisito, leé la fuente original que indica su columna Fuente: acá está el resumen, allá el detalle.
- Cada "Listo cuando" y cada regla (RN) asociada al requisito se convierte en una verificación o prueba.
- Si la fuente original contradice una regla o un "Listo cuando", frená y preguntá antes de seguir.
- Si el estado del contrato es `borrador`, pedí confirmación antes de construir.
- No edites este archivo al construir. Los cambios de alcance entran por BCDD.
