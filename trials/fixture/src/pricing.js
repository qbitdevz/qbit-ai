// Order pricing. All amounts are integer cents.

export const DISCOUNT_THRESHOLD_CENTS = 10000;
export const DISCOUNT_PERCENT = 10;

/**
 * lines: [{ sku, unitPriceCents, qty, onOffer }]
 * Returns { subtotalCents, discountCents, totalCents }.
 */
export function priceOrder(lines) {
  let subtotalCents = 0;
  let discountableCents = 0;
  for (const line of lines) {
    const lineCents = line.unitPriceCents * line.qty;
    subtotalCents += lineCents;
    if (!line.onOffer) discountableCents += lineCents;
  }

  let discountCents = 0;
  if (subtotalCents > DISCOUNT_THRESHOLD_CENTS) {
    discountCents = roundHalfUp(discountableCents * DISCOUNT_PERCENT, 100);
  }

  return { subtotalCents, discountCents, totalCents: subtotalCents - discountCents };
}

// Integer division of a / b, halves rounded up.
function roundHalfUp(a, b) {
  return Math.floor((2 * a + b) / (2 * b));
}
