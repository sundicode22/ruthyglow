import type { Answer } from "@/lib/http";
import type { bookingUpdateBody } from "./server/model";
import type { BookingService } from "./server/service";

export type { BookingInput, ClosedDateInput } from "./schemas";
export type BookingUpdate = typeof bookingUpdateBody.static;
export type BookingCalendar = Answer<typeof BookingService.calendar>;
export type Slots = Answer<typeof BookingService.slots>;
export type BookingDetail = Omit<Answer<typeof BookingService.view>, "userId">;
export type MyBooking = Answer<typeof BookingService.listForUser>["items"][number];
export type AdminBooking = Answer<typeof BookingService.listAll>["items"][number];
export type UpdatedBooking = Answer<typeof BookingService.update>;
/** `paymentLink` is null when no deposit is due, or when the payment page could not be opened. */
export type PlacedBooking = { ref: string; token: string; paymentLink: string | null };
