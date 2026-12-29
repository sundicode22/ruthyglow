export type PaymentResult = "pending" | "successful" | "failed" | "expired";

/** Implement this and add it to `index.ts` to support another gateway. */
export interface PaymentProvider {
  id: string;
  isEnabled(): boolean;
  initiate(input: {
    amount: number;
    /** Our order or booking number. */
    reference: string;
    description: string;
    email: string | null;
    redirectUrl: string;
  }): Promise<{ ref: string; link: string }>;
  /** Asks the gateway itself. A webhook body is never trusted on its own. */
  check(ref: string): Promise<{ status: PaymentResult; amount: number }>;
}
