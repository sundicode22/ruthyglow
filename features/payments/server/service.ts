import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { siteUrl } from "@/lib/site";
import { db, schema, type Tx } from "@/server/db";
import { expire } from "@/server/lib/cache";
import { AppError, notFound } from "@/server/lib/errors";
import { Notify } from "@/features/notifications/server/service";
import { releaseStock } from "@/features/orders/server/stock";
import { getProvider } from "@/features/payments/server/providers";

const { payment, order, booking } = schema;
const LINK_LIFETIME_MS = 23 * 60 * 60 * 1000; // Fapshi links last 24 h
const lastCheck = new Map<string, number>();

/** What an order and a booking have in common when it comes to money. */
export type Payable = {
  kind: "order" | "booking";
  id: string;
  ref: string;
  token: string;
  email: string | null;
  status: string;
  total: number;
  amountDueNow: number;
  amountPaid: number;
};
type OrderRow = typeof order.$inferSelect;
type BookingRow = typeof booking.$inferSelect;

export const orderPayable = (o: OrderRow): Payable => ({ kind: "order", ...pick(o), total: o.total });
export const bookingPayable = (b: BookingRow): Payable => ({ kind: "booking", ...pick(b), total: b.price });
const pick = ({ id, ref, token, email, status, amountDueNow, amountPaid }: OrderRow | BookingRow) => ({ id, ref, token, email, status, amountDueNow, amountPaid });

/** First what is due now (deposit), then whatever is left. */
export const outstanding = (o: Pick<Payable, "amountDueNow" | "amountPaid" | "total">) =>
  o.amountPaid < o.amountDueNow ? o.amountDueNow - o.amountPaid : Math.max(0, o.total - o.amountPaid);

const targetOf = (p: Payable) => (p.kind === "order" ? eq(payment.orderId, p.id) : eq(payment.bookingId, p.id));

/** Adds money to the order or booking and moves it on. */
async function credit(tx: Tx, target: { orderId: string | null; bookingId: string | null }, amount: number) {
  if (target.orderId) {
    const [o] = await tx.select().from(order).where(eq(order.id, target.orderId)).for("update");
    const amountPaid = o.amountPaid + amount;
    await tx.update(order).set({ amountPaid, paymentStatus: amountPaid >= o.total ? "paid" : "deposit_paid", status: o.status === "pending" ? "confirmed" : o.status }).where(eq(order.id, o.id));
    return;
  }
  const [b] = await tx.select().from(booking).where(eq(booking.id, target.bookingId!)).for("update");
  const amountPaid = b.amountPaid + amount;
  await tx.update(booking).set({ amountPaid, paymentStatus: amountPaid >= b.price ? "paid" : "deposit_paid", status: b.status === "pending" ? "confirmed" : b.status }).where(eq(booking.id, b.id));
}

/** The link ran out and nothing was paid: give the items or the time back. */
async function releaseUnpaid(tx: Tx, target: { id: string; orderId: string | null; bookingId: string | null }) {
  const same = target.orderId ? eq(payment.orderId, target.orderId) : eq(payment.bookingId, target.bookingId!);
  const [other] = await tx.select({ id: payment.id }).from(payment).where(and(same, ne(payment.id, target.id), inArray(payment.status, ["pending", "failed", "successful"]))).limit(1);
  if (other) return null;
  if (target.orderId) {
    const [o] = await tx.select().from(order).where(eq(order.id, target.orderId)).for("update");
    if (o.status !== "pending" || o.amountPaid > 0 || o.paymentMethod === "whatsapp") return null;
    await releaseStock(tx, o.id);
    await tx.update(order).set({ status: "cancelled" }).where(eq(order.id, o.id));
    return "order" as const;
  }
  const [b] = await tx.select().from(booking).where(eq(booking.id, target.bookingId!)).for("update");
  if (b.status !== "pending" || b.amountPaid > 0 || b.amountDueNow === 0) return null;
  await tx.update(booking).set({ status: "cancelled" }).where(eq(booking.id, b.id));
  return "booking" as const;
}

export const PaymentService = {
  async start(target: Payable, providerId = "fapshi") {
    const provider = getProvider(providerId);
    if (!provider?.isEnabled()) throw new AppError("Online payment is not available right now");
    if (target.status === "cancelled" || target.status === "no_show") throw new AppError(`This ${target.kind} was cancelled`);
    const amount = outstanding(target);
    if (amount <= 0) throw new AppError(`This ${target.kind} is already paid`);

    // The gateway has no idempotency, so reuse an open link instead of creating a second one.
    const open = await db.query.payment.findFirst({
      where: and(targetOf(target), eq(payment.provider, providerId), eq(payment.amount, amount)),
      orderBy: desc(payment.createdAt),
    });
    if (open?.link && (open.status === "pending" || open.status === "failed") && Date.now() - open.createdAt.getTime() < LINK_LIFETIME_MS) {
      return { link: open.link };
    }

    const created = await provider.initiate({
      amount,
      reference: target.ref,
      description: `RuthyGlow ${target.kind} ${target.ref}`,
      email: target.email,
      redirectUrl: `${siteUrl}/${target.kind}/${target.ref}?t=${target.token}`,
    });
    await db.insert(payment).values({
      orderId: target.kind === "order" ? target.id : null,
      bookingId: target.kind === "booking" ? target.id : null,
      provider: providerId,
      providerRef: created.ref,
      link: created.link,
      amount,
    });
    return { link: created.link };
  },

  /** Ask the gateway for the real status and record it once. Safe to call repeatedly. */
  async sync(providerRef: string) {
    const known = await db.query.payment.findFirst({ where: eq(payment.providerRef, providerRef) });
    if (!known) throw notFound("Payment");
    if (known.status === "successful" || known.status === "expired") return known.status;

    const provider = getProvider(known.provider);
    if (!provider?.isEnabled()) return known.status;
    const result = await provider.check(providerRef);
    if (result.status === known.status) return known.status;
    if (result.status === "successful" && result.amount !== known.amount) {
      console.error(`[payments] amount mismatch for ${known.id}: expected ${known.amount}, got ${result.amount}`);
      return known.status;
    }

    const outcome = await db.transaction(async (tx) => {
      const [locked] = await tx.select().from(payment).where(eq(payment.id, known.id)).for("update");
      if (locked.status === "successful" || locked.status === "expired") return { status: locked.status, credited: false, released: null };
      await tx.update(payment).set({ status: result.status, paidAt: result.status === "successful" ? new Date() : null }).where(eq(payment.id, known.id));
      if (result.status === "successful") await credit(tx, known, known.amount);
      const released = result.status === "expired" ? await releaseUnpaid(tx, known) : null;
      return { status: result.status, credited: result.status === "successful", released };
    });

    // Only the call that made the change gets here with `credited` or `released`.
    const kind = known.orderId ? "order" : "booking";
    const id = (known.orderId ?? known.bookingId)!;
    if (outcome.credited) await Notify.paymentReceived(kind, id, known);
    if (outcome.released) {
      if (outcome.released === "order") expire("catalog");
      await Notify.statusChanged(kind, id, "cancelled");
    }
    return outcome.status;
  },

  /** Webhooks are sent only once, so also check when someone opens the page. */
  async syncAll(target: Payable) {
    const open = await db.query.payment.findMany({ where: targetOf(target) });
    for (const p of open) {
      if (!p.providerRef || p.status === "successful" || p.status === "expired") continue;
      // The gateway allows 6 checks a minute per payment.
      if (Date.now() - (lastCheck.get(p.id) ?? 0) < 12_000) continue;
      lastCheck.set(p.id, Date.now());
      await this.sync(p.providerRef).catch((error) => console.error("[payments] sync failed", error));
    }
  },

  /** The studio marks something as paid by hand. Returns the new total, and the payment if money was added. */
  async manual(tx: Tx, target: Payable, status: "unpaid" | "deposit_paid" | "paid" | "refunded") {
    const amountPaid = status === "paid" ? target.total : status === "deposit_paid" ? target.amountDueNow || target.amountPaid : 0;
    const added = amountPaid - target.amountPaid;
    if (added <= 0) return { amountPaid, received: null };
    const [received] = await tx.insert(payment).values({
      orderId: target.kind === "order" ? target.id : null,
      bookingId: target.kind === "booking" ? target.id : null,
      provider: "manual", amount: added, status: "successful", paidAt: new Date(),
    }).returning();
    return { amountPaid, received };
  },
};
