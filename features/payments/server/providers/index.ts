import { fapshi } from "./fapshi";
import type { PaymentProvider } from "./types";

const providers: Record<string, PaymentProvider> = { fapshi };

export const getProvider = (id: string) => providers[id];

export type PaymentMethod = "whatsapp" | "fapshi";

/** In the order they are offered. WhatsApp stays as a fallback while no gateway is set up. */
export function enabledMethods(settings: { whatsappCheckout: boolean }): PaymentMethod[] {
  const online = fapshi.isEnabled();
  return [...(online ? (["fapshi"] as const) : []), ...(settings.whatsappCheckout || !online ? (["whatsapp"] as const) : [])];
}
