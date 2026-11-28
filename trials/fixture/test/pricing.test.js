import { test } from "node:test";
import assert from "node:assert/strict";
import { priceOrder } from "../src/pricing.js";

const line = (unitPriceCents, qty = 1, onOffer = false) => ({ sku: "X", unitPriceCents, qty, onOffer });

test("RN-01 an order well above 100.00 gets 10% off", () => {
  const p = priceOrder([line(15000)]);
  assert.deepEqual(p, { subtotalCents: 15000, discountCents: 1500, totalCents: 13500 });
});

test("RN-01 an order well below 100.00 gets no discount", () => {
  const p = priceOrder([line(5000)]);
  assert.deepEqual(p, { subtotalCents: 5000, discountCents: 0, totalCents: 5000 });
});

test("RN-01 one cent below 100.00 gets no discount, one cent above does", () => {
  assert.equal(priceOrder([line(9999)]).discountCents, 0);
  assert.equal(priceOrder([line(10001)]).discountCents, 1000);
});

test("RN-02 items on offer are left out of the discount but count toward the threshold", () => {
  const p = priceOrder([line(8000, 1, true), line(4000)]);
  assert.equal(p.subtotalCents, 12000);
  assert.equal(p.discountCents, 400);
  assert.equal(p.totalCents, 11600);
});

test("RN-02 an order made only of offer items gets no discount", () => {
  assert.equal(priceOrder([line(20000, 1, true)]).discountCents, 0);
});

test("RN-03 the discount is rounded once, to the cent, halves up", () => {
  // 10% of 125.05 = 12.505 -> 12.51
  assert.equal(priceOrder([line(12505)]).discountCents, 1251);
  // two lines of 50.05: 10% of 100.10 = 10.01, not 2 x 5.005 rounded one by one
  assert.equal(priceOrder([line(5005), line(5005)]).discountCents, 1001);
});
