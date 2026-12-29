import { formatDate, formatLongDate, formatPrice, formatTime } from "./format";

/** Without a number, WhatsApp opens and lets the customer choose the contact. */
export function whatsappLink(number: string, text: string) {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

type OrderForMessage = {
  ref: string;
  name: string;
  phone: string;
  deliveryMethod: string;
  city: string | null;
  address: string | null;
  note: string | null;
  deliveryFee: number;
  total: number;
  amountDueNow: number;
  items: {
    name: string;
    size: string;
    quantity: number;
    unitPrice: number;
    isPreorder: boolean;
    shipDate: string | null;
  }[];
};

export function orderMessage(order: OrderForMessage, url: string) {
  const lines = [
    `Hello RuthyGlow! I'd like to confirm order *${order.ref}*.`,
    "",
    ...order.items.map((item) => {
      const pre = item.isPreorder
        ? ` (pre-order${item.shipDate ? `, ships ${formatDate(item.shipDate)}` : ""})`
        : "";
      return `• ${item.quantity} × ${item.name}, size ${item.size}${pre}: ${formatPrice(item.unitPrice * item.quantity)}`;
    }),
    "",
    order.deliveryMethod === "delivery"
      ? `Delivery to ${[order.address, order.city].filter(Boolean).join(", ")}: ${formatPrice(order.deliveryFee)}`
      : "Pick up at the studio",
    `*Total: ${formatPrice(order.total)}*`,
  ];
  if (order.amountDueNow < order.total) lines.push(`Due now: ${formatPrice(order.amountDueNow)}`);
  if (order.note) lines.push(`Note: ${order.note}`);
  lines.push("", `Name: ${order.name}`, `Phone: ${order.phone}`, url);
  return lines.join("\n");
}

export function bookingMessage(
  booking: { ref: string; name: string; serviceName: string; startsAt: Date | string; note: string | null },
  url: string,
) {
  return [
    `Hello RuthyGlow! I'd like to confirm booking *${booking.ref}*.`,
    "",
    `Service: ${booking.serviceName}`,
    `When: ${formatLongDate(booking.startsAt)} at ${formatTime(booking.startsAt)}`,
    `Name: ${booking.name}`,
    ...(booking.note ? [`Note: ${booking.note}`] : []),
    url,
  ].join("\n");
}
