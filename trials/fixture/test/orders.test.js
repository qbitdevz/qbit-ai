import { test } from "node:test";
import assert from "node:assert/strict";
import { createOrder } from "../src/orders.js";
import { loadCatalog } from "../src/catalog.js";

const catalog = loadCatalog();

test("REQ-01 an order is priced from the catalog", () => {
  const o = createOrder({ customer: "Ana", date: "2026-03-01", items: [{ sku: "TAZA", qty: 2 }] }, catalog);
  assert.equal(o.subtotalCents, 2500);
  assert.equal(o.totalCents, 2500);
  assert.equal(o.lines[0].unitPriceCents, 1250);
});

test("REQ-01 an offer product keeps its offer flag on the line", () => {
  const o = createOrder({ customer: "Ana", date: "2026-03-01", items: [{ sku: "MOCH", qty: 1 }] }, catalog);
  assert.equal(o.lines[0].onOffer, true);
});

test("REQ-01 an unknown product, a bad quantity and an empty order are refused", () => {
  assert.throws(() => createOrder({ customer: "Ana", items: [{ sku: "NOPE", qty: 1 }] }, catalog), /unknown product/);
  assert.throws(() => createOrder({ customer: "Ana", items: [{ sku: "TAZA", qty: 0 }] }, catalog), /invalid quantity/);
  assert.throws(() => createOrder({ customer: "Ana", items: [] }, catalog), /at least one item/);
  assert.throws(() => createOrder({ items: [{ sku: "TAZA", qty: 1 }] }, catalog), /customer is required/);
});
