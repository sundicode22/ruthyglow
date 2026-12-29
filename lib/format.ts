import { TIMEZONE } from "./constants";

const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const formatPrice = (amount: number) => `${money.format(amount)} FCFA`;
export const formatNumber = (value: number) => money.format(value);

type DateInput = Date | string;
const fmt = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, ...options });
  return (value: DateInput) => formatter.format(new Date(value));
};

export const formatDate = fmt({ day: "numeric", month: "short", year: "numeric" });
export const formatLongDate = fmt({ weekday: "long", day: "numeric", month: "long" });
export const formatTime = fmt({ hour: "2-digit", minute: "2-digit" });
export const formatDateTime = fmt({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

/** "deposit_paid" -> "Deposit paid" */
export const humanize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");

export const slugify = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
