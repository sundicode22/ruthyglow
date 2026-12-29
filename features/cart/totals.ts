type Line = { unitPrice: number; quantity: number; depositPercent: number };
type Fees = { deliveryFee: number; freeDeliveryFrom: number };

/** Used by the cart for display and by the server for the real order, so they always agree. */
export function orderTotals(lines: Line[], deliveryMethod: "delivery" | "pickup", fees: Fees) {
  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const free = fees.freeDeliveryFrom > 0 && subtotal >= fees.freeDeliveryFrom;
  const deliveryFee = deliveryMethod === "delivery" && !free ? fees.deliveryFee : 0;
  const dueForItems = lines.reduce(
    (sum, l) => sum + Math.ceil((l.unitPrice * l.quantity * l.depositPercent) / 100),
    0,
  );
  return { subtotal, deliveryFee, total: subtotal + deliveryFee, amountDueNow: dueForItems + deliveryFee };
}
