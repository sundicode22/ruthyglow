"use client";

import { useQuery } from "@tanstack/react-query";
import { bookingsApi } from "@/features/bookings/api/bookings.api";
import { ordersApi } from "@/features/orders/api/orders.api";
import { formatDate, formatLongDate, formatTime } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { hasBookingReceipt, hasOrderReceipt } from "../receipt";

type Receipt = {
  ref: string; token: string; name: string; phone: string; email: string | null; ready: boolean; refunded: boolean;
  issued: string; amountPaid: number; total: number; fee: { label: string; amount: number } | null; extra: [string, string][];
  lines: { id: string; name: string; detail: string; quantity: number; amount: number }[];
  payments: { id: string; provider: string; amount: number; at: string }[];
};
type Payment = { id: string; status: string; provider: string; amount: number; paidAt: string | null; createdAt: string };
const paid = (payments: Payment[]) => payments.filter((p) => p.status === "successful").map((p) => ({ id: p.id, provider: p.provider, amount: p.amount, at: p.paidAt ?? p.createdAt }));

async function load(kind: "order" | "booking", ref: string, t?: string): Promise<Receipt> {
  if (kind === "order") {
    const o = await ordersApi.get(ref, t);
    const payments = paid(o.payments);
    return {
      ref: o.ref, token: o.token, name: o.name, phone: o.phone, email: o.email, ready: hasOrderReceipt(o), refunded: o.paymentStatus === "refunded", issued: payments.at(-1)?.at ?? o.updatedAt, amountPaid: o.amountPaid, total: o.total,
      fee: { label: o.deliveryMethod === "pickup" ? "Pick up" : "Delivery", amount: o.deliveryFee }, payments,
      extra: o.address ? [["Delivery to", [o.address, o.city].filter(Boolean).join(", ")]] : [["Collection", "At the studio"]],
      lines: o.items.map((i) => ({ id: i.id, name: i.name, detail: `Size ${i.size}${i.isPreorder ? `, pre-order${i.shipDate ? `, ships ${formatDate(i.shipDate)}` : ""}` : ""}`, quantity: i.quantity, amount: i.unitPrice * i.quantity })),
    };
  }
  const b = await bookingsApi.get(ref, t);
  const payments = paid(b.payments);
  return {
    ref: b.ref, token: b.token, name: b.name, phone: b.phone, email: b.email, ready: hasBookingReceipt(b), refunded: b.paymentStatus === "refunded", issued: payments.at(-1)?.at ?? b.updatedAt, amountPaid: b.amountPaid, total: b.price,
    fee: null, payments, extra: [["Visit", `${formatLongDate(b.startsAt)}, ${formatTime(b.startsAt)} to ${formatTime(b.endsAt)}`]],
    lines: [{ id: b.id, name: b.serviceName, detail: "At the studio", quantity: 1, amount: b.price }],
  };
}

/** One shape for the receipt of an order or of a booking. */
export const useReceipt = (kind: "order" | "booking", ref: string, token?: string) => useQuery({ queryKey: queryKeys.receipt(kind, ref, token), queryFn: () => load(kind, ref, token) });
