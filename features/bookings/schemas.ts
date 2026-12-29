import { z } from "zod";
import { PAYMENT_STATUSES } from "@/lib/constants";
import { dayFilter, listQuery } from "@/lib/list";
import { contact, day, optionalText, shortText } from "@/lib/schemas";

export const bookingBody = z.object({
  serviceId: z.string({ error: "Choose a service" }).min(1, "Choose a service").max(64),
  startsAt: z.iso.datetime({ offset: true, error: "Choose a day and a time" }),
  ...contact,
  note: optionalText(1000),
});
export type BookingInput = z.output<typeof bookingBody>;

export const closedDateBody = z.object({ date: day, reason: shortText(200) });
export type ClosedDateInput = z.output<typeof closedDateBody>;

export const bookingList = listQuery.extend({
  tab: z.enum(["pending", "upcoming", "completed", "cancelled"]).optional(),
  payment: z.enum(PAYMENT_STATUSES).optional(),
  from: dayFilter,
  to: dayFilter,
});
export type BookingList = z.output<typeof bookingList>;
