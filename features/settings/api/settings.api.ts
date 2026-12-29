import type { PaymentMethod } from "@/features/payments/server/providers";
import { http } from "@/lib/http";
import type { StoreSettings } from "@/server/db/schema";

export type PublicSettings = StoreSettings & { paymentMethods: PaymentMethod[] };
/** Which outside services have their keys on the server. */
export type Connections = Record<"fapshi" | "fapshiLive" | "webhook" | "photos" | "email" | "google", boolean>;

export const settingsApi = {
  get: () => http.get<PublicSettings>("/settings"),
  save: (body: StoreSettings) => http.put<StoreSettings>("/admin/settings", body),
  connections: () => http.get<Connections>("/admin/connections"),
};
