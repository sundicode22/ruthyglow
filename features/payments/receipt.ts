/** RG-ABC1234 -> RC-ABC1234. One receipt per order or booking, updated as payments come in. */
export const receiptNumber = (ref: string) => ref.replace(/^[A-Z]+-/, "RC-");

export const hasOrderReceipt = (o: { amountPaid: number }) => o.amountPaid > 0;
export const hasBookingReceipt = (b: { amountPaid: number; status: string }) => b.amountPaid > 0 || b.status === "confirmed" || b.status === "completed";

export const providerName = (provider: string) => (provider === "fapshi" ? "Mobile Money" : "Paid to the studio");

/** {deliveryFee} -> 2,000 FCFA */
export const fillTokens = (text: string, tokens: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, name: string) => tokens[name] ?? all);
