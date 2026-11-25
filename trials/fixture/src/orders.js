import { priceOrder } from "./pricing.js";
import { formatMoney } from "./money.js";

/**
 * request: { customer, date, items: [{ sku, qty }] }
 * catalog: Map sku -> { sku, name, priceCents, onOffer }
 */
export function createOrder(request, catalog) {
  if (!request.customer) throw new Error("customer is required");
  if (!request.items?.length) throw new Error("an order needs at least one item");

  const lines = request.items.map((item) => {
    const product = catalog.get(item.sku);
    if (!product) throw new Error(`unknown product ${item.sku}`);
    if (!Number.isInteger(item.qty) || item.qty < 1) throw new Error(`invalid quantity for ${item.sku}`);
    return { sku: product.sku, unitPriceCents: product.priceCents, qty: item.qty, onOffer: product.onOffer === true };
  });

  const pricing = priceOrder(lines);
  return { customer: request.customer, date: request.date, lines, ...pricing };
}

export function receiptText(order) {
  const rows = order.lines.map((l) => `${l.qty} x ${l.sku}  ${formatMoney(l.unitPriceCents * l.qty)}`);
  rows.push(`Discount  ${formatMoney(-order.discountCents)}`);
  rows.push(`Total  ${formatMoney(order.totalCents)}`);
  return rows.join("\n");
}
