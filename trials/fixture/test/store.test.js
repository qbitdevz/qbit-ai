import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadOrders, saveOrders } from "../src/store.js";

test("REQ-02 the stored orders load with amounts in cents", () => {
  const orders = loadOrders();
  assert.equal(orders.length, 10);
  assert.equal(orders[0].totalCents, 3399);
});

test("REQ-02 saving and loading again gives the same orders", () => {
  const file = join(mkdtempSync(join(tmpdir(), "pedidos-")), "orders.json");
  const orders = loadOrders();
  saveOrders(orders, file);
  assert.deepEqual(loadOrders(file), orders);
  assert.equal(JSON.parse(readFileSync(file, "utf8"))[0].total, 33.99);
});
