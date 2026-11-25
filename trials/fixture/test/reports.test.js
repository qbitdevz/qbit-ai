import { test } from "node:test";
import assert from "node:assert/strict";
import { salesByDay } from "../src/reports.js";
import { loadOrders } from "../src/store.js";

test("REQ-04 sales are added up per day, oldest day first", () => {
  const rows = salesByDay([
    { date: "2026-02-03", totalCents: 500 },
    { date: "2026-02-02", totalCents: 1000 },
    { date: "2026-02-03", totalCents: 250 },
  ]);
  assert.deepEqual(rows, [
    { date: "2026-02-02", orders: 1, totalCents: 1000 },
    { date: "2026-02-03", orders: 2, totalCents: 750 },
  ]);
});

test("REQ-04 the stored orders give five days of sales", () => {
  const rows = salesByDay(loadOrders());
  assert.equal(rows.length, 5);
  assert.equal(rows.reduce((n, r) => n + r.orders, 0), 10);
});
