import { formatPrice } from "@/lib/format";

type Totals = { subtotal: number; deliveryFee: number; total: number; amountDueNow: number };

export function OrderSummary({ totals, delivery }: { totals: Totals; delivery: "delivery" | "pickup" | "later" }) {
  const rows = [
    ["Items", formatPrice(totals.subtotal)],
    ["Delivery", delivery === "later" ? "Chosen at checkout" : delivery === "pickup" ? "Pick up" : totals.deliveryFee ? formatPrice(totals.deliveryFee) : "Free"],
  ];
  return (
    <dl className="space-y-2.5 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-foreground/15 pt-3 text-lg">
        <dt>Total</dt>
        <dd>{formatPrice(totals.total)}</dd>
      </div>
      {totals.amountDueNow < totals.total && (
        <>
          <div className="flex justify-between gap-4"><dt>Due now</dt><dd>{formatPrice(totals.amountDueNow)}</dd></div>
          <div className="flex justify-between gap-4 text-muted-foreground"><dt>Due before delivery</dt><dd>{formatPrice(totals.total - totals.amountDueNow)}</dd></div>
        </>
      )}
    </dl>
  );
}
