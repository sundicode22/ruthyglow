import { z } from "zod";
import { optionalEmail, shortText, whole } from "@/lib/schemas";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time");
const phone = z.string().trim().max(30).regex(/^[+\d\s()-]*$/, "Use digits, for example 237 6 70 00 00 00");
const link = z.string().trim().max(300, "Use up to 300 characters").refine((v) => !v || (v.startsWith("https://") && URL.canParse(v)), "Use the full address, starting with https://");
const hours = z.object({ open: time, close: time }).refine((h) => h.close > h.open, { path: ["close"], message: "Closing time must be after opening time" });

export const settingsBody = z.object({
  whatsapp: phone,
  phone,
  email: optionalEmail.transform((v) => v ?? ""),
  address: shortText(300),
  city: shortText(100),
  country: shortText(100),
  instagram: link,
  tiktok: link,
  facebook: link,
  deliveryFee: whole(0),
  freeDeliveryFrom: whole(0),
  bookingCapacity: whole(1, 50),
  bookingDepositPercent: whole(0, 100),
  whatsappCheckout: z.boolean(),
  /** Sunday first. null means closed. */
  hours: z.array(hours.nullable()).length(7),
});
export type SettingsInput = z.output<typeof settingsBody>;
