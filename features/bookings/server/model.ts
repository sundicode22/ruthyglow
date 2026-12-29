import { t } from "elysia";
import { BOOKING_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";
import { oneOf } from "@/server/lib/one-of";

export { bookingBody, type BookingInput, closedDateBody } from "../schemas";

export const dateString = t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" });
export const viewParams = t.Object({ ref: t.String({ maxLength: 20 }) });
export const viewQuery = t.Object({ t: t.Optional(t.String({ maxLength: 64 })) });
export const slotsQuery = t.Object({ serviceId: t.String({ maxLength: 64 }), date: dateString });
export const bookingUpdateBody = t.Object({
  status: t.Optional(oneOf(BOOKING_STATUSES)),
  paymentStatus: t.Optional(oneOf(PAYMENT_STATUSES)),
});
