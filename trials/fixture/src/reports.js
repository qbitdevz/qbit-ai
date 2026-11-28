import { formatMoney } from "./money.js";

/** orders: [{ date, totalCents }]. Returns one row per day, oldest first. */
export function salesByDay(orders) {
  const days = new Map();
  for (const o of orders) {
    const day = days.get(o.date) ?? { date: o.date, orders: 0, totalCents: 0 };
    day.orders += 1;
    day.totalCents += o.totalCents;
    days.set(o.date, day);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function renderReport(rows) {
  const lines = rows.map((r) => `${r.date}  ${String(r.orders).padStart(3)} orders  ${formatMoney(r.totalCents)}`);
  const grand = rows.reduce((sum, r) => sum + r.totalCents, 0);
  lines.push(`Total  ${formatMoney(grand)}`);
  return lines.join("\n");
}
