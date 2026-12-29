import "./setup";
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { eq } from "drizzle-orm";
import { app } from "@/server/app";
import { db, schema } from "@/server/db";
import { BookingService } from "@/features/bookings/server/service";
import { ContentService } from "@/features/content/server/service";
import { OrderService } from "@/features/orders/server/service";
import { bookingPayable, orderPayable, PaymentService } from "@/features/payments/server/service";
import { hasBookingReceipt, hasOrderReceipt, receiptNumber } from "@/features/payments/receipt";

// Stands in for Fapshi and Resend. Nothing leaves this computer.
const gateway = { status: "CREATED", amount: 0 };
let emails: { to: string; subject: string; html: string; key: string | null }[] = [];
let mailWorks = true;
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : input);
  const body = init?.body ? JSON.parse(String(init.body)) : null;
  if (url.hostname === "api.resend.com") {
    if (!mailWorks) throw new Error("network down");
    emails.push({ to: String(body.to), subject: body.subject, html: body.html, key: new Headers(init?.headers).get("idempotency-key") });
    return Response.json({ id: "mail" });
  }
  if (url.pathname === "/initiate-pay") {
    gateway.amount = body.amount;
    return Response.json({ link: "https://pay.test/x", transId: `P${crypto.randomUUID()}` });
  }
  return Response.json({ status: gateway.status, amount: gateway.amount });
}) as typeof fetch;

let service: typeof schema.service.$inferSelect;
let hour = 8;
const day = (() => {
  let d = new Date(Date.now() + 35 * 86_400_000);
  while (d.getUTCDay() !== 3) d = new Date(d.getTime() + 86_400_000);
  return d.toISOString().slice(0, 10);
})();
before(async () => {
  Object.assign(process.env, { RESEND_API_KEY: "re_test", MAIL_FROM: "RuthyGlow <test@example.com>" });
  [service] = await db.insert(schema.service).values({ slug: `pay-${process.pid}`, name: "Nail art", group: "Art", price: 15000, durationMinutes: 60, image: "/images/lilac.jpg" }).returning();
});
beforeEach(() => {
  Object.assign(gateway, { status: "CREATED" });
  emails = [];
  mailWorks = true;
});
after(() => db.$client.end());

const book = () => BookingService.create({ serviceId: service.id, startsAt: `${day}T${String(hour++).padStart(2, "0")}:00:00.000Z`, name: "Ada Test", phone: "670000000", email: "ada@example.com", note: null }, null);
const bookingRow = async (id: string) => (await db.query.booking.findFirst({ where: eq(schema.booking.id, id), with: { payments: true } }))!;
async function order(extra = {}) {
  const [p] = await db.insert(schema.product).values({ slug: `x-${crypto.randomUUID()}`, name: "<b>Set</b>", price: 10000, images: ["/images/lilac.jpg"] }).returning();
  const [v] = await db.insert(schema.productVariant).values({ productId: p.id, size: "M", stock: 5 }).returning();
  const o = await OrderService.create({ items: [{ variantId: v.id, quantity: 2 }], name: "Ada Test", phone: "670000000", email: "ada@example.com", deliveryMethod: "pickup", city: null, address: null, note: null, paymentMethod: "fapshi", ...extra }, null);
  return { o, v };
}
const orderRow = async (id: string) => (await db.query.order.findFirst({ where: eq(schema.order.id, id), with: { payments: true } }))!;
const stock = async (id: string) => (await db.query.productVariant.findFirst({ where: eq(schema.productVariant.id, id) }))!.stock;

test("a booking asks for the deposit, and paying it confirms the visit", async () => {
  const b = await book();
  assert.equal(b.amountDueNow, 4500); // 30% of 15,000
  assert.equal(hasBookingReceipt(b), false);
  await PaymentService.start(bookingPayable(b));
  assert.equal(gateway.amount, 4500);
  const { providerRef } = (await bookingRow(b.id)).payments[0];

  gateway.status = "SUCCESSFUL";
  await Promise.all([1, 2, 3].map(() => PaymentService.sync(providerRef!)));
  const paid = await bookingRow(b.id);
  assert.deepEqual([paid.amountPaid, paid.paymentStatus, paid.status], [4500, "deposit_paid", "confirmed"]);
  assert.ok(paid.payments[0].paidAt);
  assert.equal(hasBookingReceipt(paid), true);

  const mine = emails.filter((e) => e.to === "ada@example.com");
  assert.equal(mine.length, 1, "one receipt, even when Fapshi reports it three times");
  assert.equal(mine[0].subject, `Your receipt for ${b.ref}`);
  assert.ok(mine[0].html.includes(receiptNumber(b.ref)) && mine[0].html.includes("10,500 FCFA"), "shows what is left");
  assert.ok(mine[0].key);

  gateway.status = "CREATED";
  await PaymentService.start(bookingPayable(paid));
  assert.equal(gateway.amount, 10500, "the rest can be paid online too");
});

test("an unpaid order gives its items back when the link expires", async () => {
  const { o, v } = await order();
  await PaymentService.start(orderPayable(o));
  assert.equal(await stock(v.id), 3);
  gateway.status = "EXPIRED";
  const ref = (await orderRow(o.id)).payments[0].providerRef!;
  await Promise.all([PaymentService.sync(ref), PaymentService.sync(ref)]);
  assert.equal((await orderRow(o.id)).status, "cancelled");
  assert.equal(await stock(v.id), 5, "given back once");
});

test("an expired link does not cancel an order that is confirmed or paid", async () => {
  const { o } = await order();
  await PaymentService.start(orderPayable(o));
  await OrderService.update(o.id, { paymentStatus: "paid" });
  gateway.status = "EXPIRED";
  const row = await orderRow(o.id);
  await PaymentService.sync(row.payments.find((p) => p.providerRef)!.providerRef!);
  const after = await orderRow(o.id);
  assert.notEqual(after.status, "cancelled");
  assert.equal(after.amountPaid, 20000);
});

test("an expired deposit link frees the time", async () => {
  const b = await book();
  await PaymentService.start(bookingPayable(b));
  gateway.status = "EXPIRED";
  await PaymentService.sync((await bookingRow(b.id)).payments[0].providerRef!);
  assert.equal((await bookingRow(b.id)).status, "cancelled");
  assert.ok((await BookingService.slots(service.id, day)).includes(b.startsAt.toISOString()));
});

test("marking as paid by hand makes a receipt line and one email", async () => {
  const { o } = await order();
  assert.equal(hasOrderReceipt(o), false);
  await OrderService.update(o.id, { paymentStatus: "paid" });
  await OrderService.update(o.id, { paymentStatus: "paid" });
  const row = await orderRow(o.id);
  assert.deepEqual(row.payments.map((p) => [p.provider, p.amount, p.status]), [["manual", 20000, "successful"]]);
  assert.equal(emails.filter((e) => e.to === "ada@example.com").length, 1);
  assert.ok(emails[0].html.includes("&#60;b&#62;Set") && !emails[0].html.includes("<b>Set"), "names are escaped");
});

test("confirming a booking sends one email with the receipt link", async () => {
  const b = await book();
  await BookingService.update(b.id, { status: "confirmed" });
  await BookingService.update(b.id, { status: "confirmed" });
  assert.deepEqual(emails.map((e) => e.subject), [`Your visit is confirmed, ${b.ref}`]);
  assert.ok(emails[0].html.includes(`/receipt/booking/${b.ref}`));
});

test("an email problem does not undo the payment", async () => {
  const { o } = await order();
  await PaymentService.start(orderPayable(o));
  mailWorks = false;
  gateway.status = "SUCCESSFUL";
  await PaymentService.sync((await orderRow(o.id)).payments[0].providerRef!);
  assert.equal((await orderRow(o.id)).paymentStatus, "paid");
});

test("the gateway reference is never sent to the customer", async () => {
  const { o } = await order();
  await PaymentService.start(orderPayable(o));
  const text = await (await app.handle(new Request(`http://localhost/api/orders/view/${o.ref}?t=${o.token}`))).text();
  assert.ok(text.includes('"payments"') && !text.includes("providerRef") && !text.includes("pay.test"));
});

test("page text: saved, checked, and reset", async () => {
  const original = await ContentService.section("hero");
  await ContentService.saveSection("hero", { ...original, line1: "New title", hacker: "x" });
  const saved = await ContentService.section("hero");
  assert.equal(saved.line1, "New title");
  assert.ok(!("hacker" in saved));
  await assert.rejects(ContentService.saveSection("hero", { ...original, line1: " " }), /cannot be empty/);
  await assert.rejects(ContentService.saveSection("hero", { ...original, primaryHref: "javascript:alert(1)" }), /must start with/);
  await assert.rejects(ContentService.saveSection("hero", { ...original, primaryHref: "//evil.test" }), /must start with/);
  await assert.rejects(ContentService.saveSection("hero", { ...original, image: "https://evil.test/x.png" }), /upload a photo/);
  await assert.rejects(ContentService.saveSection("__proto__", {}), /not found/);
  await ContentService.resetSection("hero");
  assert.deepEqual(await ContentService.section("hero"), original);
});

test("the built-in text passes its own checks", async () => {
  for (const [key, value] of Object.entries(await ContentService.sections())) await ContentService.saveSection(key, value);
});
