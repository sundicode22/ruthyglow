import axios, { isAxiosError } from "axios";
import { AppError } from "@/server/lib/errors";
import type { PaymentProvider, PaymentResult } from "./types";

// https://docs.fapshi.com
const STATUS: Record<string, PaymentResult> = {
  CREATED: "pending",
  PENDING: "pending",
  SUCCESSFUL: "successful",
  FAILED: "failed",
  EXPIRED: "expired",
};

async function call<T>(path: string, body?: unknown): Promise<T> {
  try {
    const { data } = await axios.request<T>({
      baseURL: process.env.FAPSHI_ENV === "live" ? "https://live.fapshi.com" : "https://sandbox.fapshi.com",
      url: path,
      method: body ? "POST" : "GET",
      headers: { apiuser: process.env.FAPSHI_API_USER, apikey: process.env.FAPSHI_API_KEY },
      data: body,
      timeout: 15_000,
    });
    return data;
  } catch (error) {
    // Only these parts are logged: the full axios error holds the API keys.
    const { response, code } = isAxiosError(error) ? error : { response: undefined, code: String(error) };
    console.error("[fapshi]", path.split("/")[1], response?.status ?? code, response?.data ?? "");
    throw new AppError(response ? "The payment service refused the request. Please try again." : "The payment service did not respond. Please try again.", 502);
  }
}

export const fapshi: PaymentProvider = {
  id: "fapshi",
  isEnabled: () => Boolean(process.env.FAPSHI_API_USER && process.env.FAPSHI_API_KEY),
  async initiate({ amount, reference, description, email, redirectUrl }) {
    const data = await call<{ link: string; transId: string }>("/initiate-pay", {
      amount,
      redirectUrl,
      externalId: reference,
      userId: reference,
      message: description,
      ...(email ? { email } : {}),
    });
    return { ref: data.transId, link: data.link };
  },
  async check(ref) {
    const data = await call<{ status: string; amount: number }>(`/payment-status/${encodeURIComponent(ref)}`);
    return { status: STATUS[data.status] ?? "pending", amount: data.amount };
  },
};
