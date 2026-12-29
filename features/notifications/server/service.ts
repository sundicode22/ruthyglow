import { eq } from "drizzle-orm";
import { formatDate, formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { fillTokens, providerName, receiptNumber } from "@/features/payments/receipt";
import { siteUrl } from "@/lib/site";
import { db, schema } from "@/server/db";
import { sendMail } from "@/server/lib/mail";
import { ContentService } from "@/features/content/server/service";
import { SettingsService } from "@/features/settings/server/service";
import { renderEmail, type EmailContent } from "./template";

type Kind = "order" | "booking";
type Texts = Awaited<ReturnType<typeof texts>>;
const texts = () => ContentService.section("emails");

const loadOrder = (id: string) => db.query.order.findFirst({ where: eq(schema.order.id, id), with: { items: true } });
const loadBooking = (id: string) => db.query.booking.findFirst({ where: eq(schema.booking.id, id) });
type Order = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;
type Booking = NonNullable<Awaited<ReturnType<typeof loadBooking>>>;

const pageUrl = (kind: Kind, row: { ref: string; token: string }) => `${siteUrl}/${kind}/${row.ref}?t=${row.token}`;
export const receiptUrl = (kind: Kind, row: { ref: string; token: string }) => `${siteUrl}/receipt/${kind}/${row.ref}?t=${row.token}`;

const orderRows = (o: Order): [string, string][] => [
  ...o.items.map((i): [string, string] => [`${i.quantity} × ${i.name}, size ${i.size}${i.isPreorder && i.shipDate ? ` (ships ${formatDate(i.shipDate)})` : ""}`, formatPrice(i.unitPrice * i.quantity)]),
  [o.deliveryMethod === "pickup" ? "Pick up at the studio" : "Delivery", o.deliveryFee ? formatPrice(o.deliveryFee) : "Free"],
];
const bookingRows = (b: Booking): [string, string][] => [
  ["Service", b.serviceName],
  ["When", `${formatLongDate(b.startsAt)}, ${formatTime(b.startsAt)}`],
];

async function toCustomer(row: { ref: string; email: string | null }, event: string, subject: string, body: EmailContent) {
  if (!row.email) return;
  const { email: replyTo } = await SettingsService.get();
  const fill = (s: string) => fillTokens(s, { ref: row.ref });
  await sendMail({ to: row.email, subject: fill(subject), ...renderEmail({ ...body, title: fill(body.title), text: fill(body.text) }), replyTo: replyTo || undefined, key: `${row.ref}/${event}` });
}

async function toStudio(event: string, subject: string, body: EmailContent) {
  const { email } = await SettingsService.get();
  if (email) await sendMail({ to: email, subject, ...renderEmail(body), key: event });
}

/** A failure here is logged and stops here. */
const safely = <A extends unknown[]>(fn: (...args: A) => Promise<void>) => async (...args: A) => {
  try {
    await fn(...args);
  } catch (error) {
    console.error("[notifications]", error);
  }
};
const strip = (subject: string) => subject.replace(/[,\s]*\{ref\}/, "");

export const Notify = {
  orderPlaced: safely(async (id: string) => {
    const o = await loadOrder(id);
    if (!o) return;
    const c = await texts();
    await Promise.all([
      toCustomer(o, "placed", c.orderSubject, { title: strip(c.orderSubject), text: c.orderText, rows: orderRows(o), total: ["Total", formatPrice(o.total)], button: { label: "See my order", href: pageUrl("order", o) } }),
      toStudio(`${o.ref}/studio-placed`, `New order ${o.ref}: ${formatPrice(o.total)}`, { title: `New order from ${o.name}`, text: `Phone: ${o.phone}`, rows: orderRows(o), total: ["Total", formatPrice(o.total)], button: { label: "Open orders", href: `${siteUrl}/admin/orders` } }),
    ]);
  }),

  bookingPlaced: safely(async (id: string) => {
    const b = await loadBooking(id);
    if (!b) return;
    const c = await texts();
    await Promise.all([
      toCustomer(b, "placed", c.bookingSubject, { title: strip(c.bookingSubject), text: c.bookingText, rows: bookingRows(b), total: ["Price", formatPrice(b.price)], button: { label: "See my booking", href: pageUrl("booking", b) } }),
      toStudio(`${b.ref}/studio-placed`, `New booking ${b.ref}: ${formatLongDate(b.startsAt)}, ${formatTime(b.startsAt)}`, { title: `New booking from ${b.name}`, text: `Phone: ${b.phone}`, rows: bookingRows(b), button: { label: "Open bookings", href: `${siteUrl}/admin/bookings` } }),
    ]);
  }),

  /** After a payment is confirmed. `paymentId` makes sure each payment is announced once. */
  paymentReceived: safely(async (kind: Kind, id: string, paid: { id: string; amount: number; provider: string }) => {
    const [row, c, extra] = await Promise.all([kind === "order" ? loadOrder(id) : loadBooking(id), texts(), ContentService.section("receipt")]);
    if (!row) return;
    const total = "total" in row ? row.total : row.price;
    const rows: [string, string][] = [
      ["Receipt", receiptNumber(row.ref)],
      ...("items" in row ? orderRows(row) : bookingRows(row)),
      ["Total", formatPrice(total)],
      [`Paid now, ${providerName(paid.provider)}`, formatPrice(paid.amount)],
      ...(row.amountPaid < total ? [["Left to pay", formatPrice(total - row.amountPaid)] as [string, string]] : []),
    ];
    await Promise.all([
      toCustomer(row, `paid-${paid.id}`, c.receiptSubject, { title: strip(c.receiptSubject).replace(/ for$/, ""), text: c.receiptText, rows, total: ["Paid so far", formatPrice(row.amountPaid)], button: { label: "View receipt", href: receiptUrl(kind, row) }, footer: `${extra.thanks} ${extra.note}` }),
      toStudio(`${row.ref}/studio-paid-${paid.id}`, `Payment received for ${row.ref}: ${formatPrice(paid.amount)}`, { title: `${row.name} paid ${formatPrice(paid.amount)}`, text: `${providerName(paid.provider)}, for ${row.ref}.`, button: { label: "Open dashboard", href: `${siteUrl}/admin/${kind}s` } }),
    ]);
  }),

  statusChanged: safely(async (kind: Kind, id: string, status: string) => {
    const pick = (c: Texts) => (status === "cancelled" ? [c.cancelledSubject, c.cancelledText] : kind === "booking" && status === "confirmed" ? [c.bookingConfirmedSubject, c.bookingConfirmedText] : kind === "order" && status === "shipped" ? [c.shippedSubject, c.shippedText] : null);
    const picked = pick(await texts());
    if (!picked) return;
    const row = kind === "order" ? await loadOrder(id) : await loadBooking(id);
    if (!row) return;
    const confirmed = status === "confirmed";
    await toCustomer(row, `status-${status}-${row.updatedAt.getTime()}`, picked[0], {
      title: status === "cancelled" ? "This was cancelled" : strip(picked[0]), text: picked[1], rows: "items" in row ? orderRows(row) : bookingRows(row),
      button: { label: confirmed ? "View receipt" : "See details", href: confirmed ? receiptUrl(kind, row) : pageUrl(kind, row) },
    });
  }),

  contactMessage: safely(async (m: { name: string; email: string | null; phone: string | null; message: string }) => {
    await toStudio(`message/${crypto.randomUUID()}`, `Message from ${m.name}`, { title: `Message from ${m.name}`, text: m.message, rows: [["Phone", m.phone ?? "Not given"], ["Email", m.email ?? "Not given"]], button: { label: "Open messages", href: `${siteUrl}/admin/messages` } });
  }),

  /** Tells whether the email went out, because someone is waiting for it. */
  signInCode: (to: string, code: string) =>
    sendMail({ to, subject: `${code} is your RuthyGlow code`, ...renderEmail({ title: code, text: "Type this code on the site to sign in. It works for 10 minutes.", footer: "If you did not ask for this, you can ignore this email." }) }),

  async resetPassword(to: string, name: string, url: string) {
    await sendMail({ to, subject: "Reset your RuthyGlow password", ...renderEmail({ title: "Choose a new password", text: `Hello ${name}, use the button below. The link works for one hour.`, button: { label: "Choose a new password", href: url }, footer: "If you did not ask for this, you can ignore this email." }) });
  },
};
