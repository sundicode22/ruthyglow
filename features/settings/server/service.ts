import { eq } from "drizzle-orm";
import { db, schema } from "@/server/db";
import type { StoreSettings } from "@/server/db/schema";

const KEY = "store";
const weekday = { open: "09:00", close: "18:00" };

export const defaultSettings: StoreSettings = {
  whatsapp: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  country: "Cameroon",
  instagram: "",
  tiktok: "",
  facebook: "",
  deliveryFee: 2000,
  freeDeliveryFrom: 50000,
  bookingCapacity: 1,
  bookingDepositPercent: 30,
  whatsappCheckout: true,
  hours: [null, weekday, weekday, weekday, weekday, weekday, { open: "10:00", close: "17:00" }],
};

export const SettingsService = {
  async get(): Promise<StoreSettings> {
    const row = await db.query.setting.findFirst({ where: eq(schema.setting.key, KEY) });
    return { ...defaultSettings, ...row?.value };
  },
  async save(value: StoreSettings) {
    await db
      .insert(schema.setting)
      .values({ key: KEY, value })
      .onConflictDoUpdate({ target: schema.setting.key, set: { value, updatedAt: new Date() } });
    return value;
  },
};
