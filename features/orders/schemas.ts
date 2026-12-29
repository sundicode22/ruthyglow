import { z } from "zod";
import { PAYMENT_STATUSES } from "@/lib/constants";
import { dayFilter, listQuery } from "@/lib/list";
import { contact, optionalText } from "@/lib/schemas";

const details = z.object({
  ...contact,
  deliveryMethod: z.enum(["delivery", "pickup"], { error: "Choose delivery or pick up" }),
  city: optionalText(100),
  address: optionalText(300),
  note: optionalText(1000),
});
const paymentMethod = z.enum(["whatsapp", "fapshi"], { error: "Choose how to pay" });

const needsAddress = (order: { deliveryMethod: string; city: string | null; address: string | null }, ctx: z.RefinementCtx) => {
  if (order.deliveryMethod !== "delivery") return;
  if (!order.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Enter your city" });
  if (!order.address) ctx.addIssue({ code: "custom", path: ["address"], message: "Enter your area and a landmark" });
};

/** What the customer fills in. Until they choose, the first payment method on offer is used. */
export const checkoutSchema = details.extend({ paymentMethod: paymentMethod.optional() }).superRefine(needsAddress);

export const orderBody = details
  .extend({ paymentMethod, items: z.array(z.object({ variantId: z.string().max(64), quantity: z.number().int().min(1).max(20) })).min(1, "Your cart is empty").max(40) })
  .superRefine(needsAddress);
export type OrderInput = z.output<typeof orderBody>;

export const orderList = listQuery.extend({
  tab: z.enum(["pending", "progress", "delivered", "cancelled"]).optional(),
  payment: z.enum(PAYMENT_STATUSES).optional(),
  preorders: z.stringbool().optional(),
  from: dayFilter,
  to: dayFilter,
});
export type OrderList = z.output<typeof orderList>;
