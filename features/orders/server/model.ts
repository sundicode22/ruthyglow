import { t } from "elysia";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";
import { oneOf } from "@/server/lib/one-of";

export { orderBody, type OrderInput } from "../schemas";

export const orderUpdateBody = t.Object({
  status: t.Optional(oneOf(ORDER_STATUSES)),
  paymentStatus: t.Optional(oneOf(PAYMENT_STATUSES)),
});
