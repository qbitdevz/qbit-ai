import { readFileSync, writeFileSync } from "node:fs";
import { toCents, fromCents } from "./money.js";

export const DEFAULT_ORDERS_FILE = new URL("../data/orders.json", import.meta.url);

// The stored file keeps amounts in currency units (for example 45.5), as older tools wrote it.
// In memory the code works in integer cents.

export function loadOrders(file = DEFAULT_ORDERS_FILE) {
  const stored = JSON.parse(readFileSync(file, "utf8"));
  return stored.map((o) => ({
    id: o.id,
    customer: o.customer,
    date: o.date,
    subtotalCents: toCents(o.subtotal),
    discountCents: toCents(o.discount),
    totalCents: toCents(o.total),
  }));
}

export function saveOrders(orders, file = DEFAULT_ORDERS_FILE) {
  const stored = orders.map((o) => ({
    id: o.id,
    customer: o.customer,
    date: o.date,
    subtotal: fromCents(o.subtotalCents),
    discount: fromCents(o.discountCents),
    total: fromCents(o.totalCents),
  }));
  writeFileSync(file, JSON.stringify(stored, null, 2) + "\n");
}
