/** Cameroon is UTC+1 all year, so a fixed offset is safe. */
export const TIMEZONE = "Africa/Douala";
export const UTC_OFFSET = "+01:00";

export const NAIL_SIZES = ["XS", "S", "M", "L", "Custom"] as const;
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "shipped", "delivered", "cancelled"] as const;
export const PAYMENT_STATUSES = ["unpaid", "deposit_paid", "paid", "refunded"] as const;
export const BOOKING_STATUSES = ["pending", "confirmed", "completed", "cancelled", "no_show"] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_MAX_DAYS_AHEAD = 60;
export const BOOKING_MIN_NOTICE_MINUTES = 120;
export const BOOKING_SLOT_STEP_MINUTES = 30;
