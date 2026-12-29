import "./setup";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { app } from "@/server/app";
import { db, schema } from "@/server/db";
import { OrderService } from "@/features/orders/server/service";
import { orderPayable, PaymentService } from "@/features/payments/server/service";

after(() => db.$client.end());

let n = 0;
async function makeProduct(values: Partial<typeof schema.product.$inferInsert> = {}, stock = 5) {
  const [p] = await db.insert(schema.product).values({ slug: `p-${process.pid}-${n++}`, name: "Set", price: 10000, images: ["/images/lilac.jpg"], ...values }).returning();
  const [v] = await db.insert(schema.productVariant).values({ productId: p.id, size: "M", stock }).returning();
  return { p, v };
}
const input = (items: { variantId: string; quantity: number }[], extra = {}) => ({
  items, name: "Ada Test", phone: "+237 670000000", email: null, deliveryMethod: "delivery" as const,
  city: "Douala", address: "Akwa", note: null, paymentMethod: "whatsapp" as const, ...extra,
});
const stockOf = async (id: string) => (await db.query.productVariant.findFirst({ where: eq(schema.productVariant.id, id) }))!.stock;

/** Stands in for Fapshi. */
function fakeFapshi(state: { status: string; amount?: number }) {
  const calls: { path: string; body: Record<string, unknown> | null }[] = [];
  let id = 0;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push({ path, body: init.body ? JSON.parse(String(init.body)) : null });
    if (path === "/initiate-pay") return Response.json({ link: "https://pay.test/x", transId: `T${process.pid}${Date.now()}${id++}` });
    return Response.json({ status: state.status, amount: state.amount ?? calls.find((c) => c.body)?.body?.amount });
  }) as typeof fetch;
  return calls;
}
const paymentOf = async (orderId: string) => (await db.query.payment.findFirst({ where: eq(schema.payment.orderId, orderId) }))!;
const webhook = (transId: string, secret: string) =>
  app.handle(new Request("http://localhost/api/payments/fapshi/webhook", { method: "POST", headers: { "content-type": "application/json", "x-wh-secret": secret }, body: JSON.stringify({ transId, status: "SUCCESSFUL" }) }));

test("totals come from the database, with delivery added", async () => {
  const { v } = await makeProduct();
  const o = await OrderService.create(input([{ variantId: v.id, quantity: 2 }]), null);
  assert.deepEqual([o.subtotal, o.deliveryFee, o.total, o.amountDueNow], [20000, 2000, 22000, 22000]);
  assert.equal(await stockOf(v.id), 3);
});

test("delivery is free above the limit, and pick-up is free", async () => {
  const { v } = await makeProduct({ price: 50000 });
  assert.equal((await OrderService.create(input([{ variantId: v.id, quantity: 1 }]), null)).deliveryFee, 0);
  const small = await makeProduct();
  assert.equal((await OrderService.create(input([{ variantId: small.v.id, quantity: 1 }], { deliveryMethod: "pickup" }), null)).total, 10000);
});

test("a pre-order asks for the deposit only, a ready set for the full price", async () => {
  const pre = await makeProduct({ isPreorder: true, depositPercent: 50, preorderShipDate: "2030-01-01", price: 20001 });
  const ready = await makeProduct();
  const o = await OrderService.create(input([{ variantId: pre.v.id, quantity: 1 }, { variantId: ready.v.id, quantity: 1 }], { deliveryMethod: "pickup" }), null);
  assert.equal(o.hasPreorder, true);
  assert.equal(o.total, 30001);
  assert.equal(o.amountDueNow, 10001 + 10000);
});

test("two people cannot buy the last set", async () => {
  const { v } = await makeProduct({}, 1);
  const results = await Promise.allSettled(Array.from({ length: 6 }, () => OrderService.create(input([{ variantId: v.id, quantity: 1 }]), null)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await stockOf(v.id), 0);
});

test("a failed order gives back everything it reserved", async () => {
  const a = await makeProduct({}, 5);
  const b = await makeProduct({}, 0);
  await assert.rejects(OrderService.create(input([{ variantId: a.v.id, quantity: 2 }, { variantId: b.v.id, quantity: 1 }]), null), /Not enough left/);
  assert.equal(await stockOf(a.v.id), 5);
});

test("hidden products cannot be ordered", async () => {
  const { v } = await makeProduct({ active: false });
  await assert.rejects(OrderService.create(input([{ variantId: v.id, quantity: 1 }]), null), /no longer available/);
});

test("cancelling returns stock once and cannot be undone", async () => {
  const { v } = await makeProduct({}, 5);
  const o = await OrderService.create(input([{ variantId: v.id, quantity: 2 }]), null);
  await OrderService.update(o.id, { status: "cancelled" });
  await OrderService.update(o.id, { status: "cancelled" });
  assert.equal(await stockOf(v.id), 5);
  await assert.rejects(OrderService.update(o.id, { status: "confirmed" }), /cannot be reopened/);
});

test("an order opens only with its secret, its owner or an admin", async () => {
  const { v } = await makeProduct();
  const o = await OrderService.create(input([{ variantId: v.id, quantity: 1 }]), null);
  await assert.rejects(OrderService.view(o.ref, undefined, null), /not found/);
  await assert.rejects(OrderService.view(o.ref, "wrong", null), /not found/);
  await assert.rejects(OrderService.view(o.ref, undefined, { id: "someone", role: "customer" }), /not found/);
  assert.equal((await OrderService.view(o.ref, o.token, null)).id, o.id);
  assert.equal((await OrderService.view(o.ref, undefined, { id: "x", role: "admin" })).id, o.id);
});

test("payment: deposit, then balance, each counted once", async () => {
  const state = { status: "CREATED" };
  const { v } = await makeProduct({ isPreorder: true, depositPercent: 50, preorderShipDate: "2030-01-01" });
  const o = await OrderService.create(input([{ variantId: v.id, quantity: 1 }], { deliveryMethod: "pickup", paymentMethod: "fapshi" }), null);
  const calls = fakeFapshi(state);
  await PaymentService.start(orderPayable(o));
  await PaymentService.start(orderPayable(o));
  assert.equal(calls.filter((c) => c.path === "/initiate-pay").length, 1, "an open link is reused");
  assert.equal(calls[0].body?.amount, 5000);

  const { providerRef } = await paymentOf(o.id);
  assert.equal((await webhook(providerRef!, "wrong")).status, 401);
  assert.equal((await webhook(providerRef!, "hook-secret")).status, 200);
  assert.equal((await db.query.order.findFirst({ where: eq(schema.order.id, o.id) }))!.amountPaid, 0, "the webhook body alone is not trusted");

  state.status = "SUCCESSFUL";
  await Promise.all([webhook(providerRef!, "hook-secret"), webhook(providerRef!, "hook-secret"), webhook(providerRef!, "hook-secret")]);
  const paid = (await db.query.order.findFirst({ where: eq(schema.order.id, o.id) }))!;
  assert.deepEqual([paid.amountPaid, paid.paymentStatus, paid.status], [5000, "deposit_paid", "confirmed"]);

  state.status = "CREATED";
  await PaymentService.start(orderPayable(paid));
  assert.equal(calls.filter((c) => c.path === "/initiate-pay").at(-1)?.body?.amount, 5000, "the balance is what is left");
  const second = (await db.query.payment.findMany({ where: eq(schema.payment.orderId, o.id) })).find((p) => p.providerRef !== providerRef)!;
  state.status = "SUCCESSFUL";
  await PaymentService.sync(second.providerRef!);
  const done = (await db.query.order.findFirst({ where: eq(schema.order.id, o.id) }))!;
  assert.deepEqual([done.amountPaid, done.paymentStatus], [10000, "paid"]);
  await assert.rejects(PaymentService.start(orderPayable(done)), /already paid/);
});

test("a payment with the wrong amount is not accepted, and a failed one can still succeed", async () => {
  const state: { status: string; amount?: number } = { status: "FAILED" };
  const { v } = await makeProduct();
  const o = await OrderService.create(input([{ variantId: v.id, quantity: 1 }], { deliveryMethod: "pickup" }), null);
  fakeFapshi(state);
  await PaymentService.start(orderPayable(o));
  const { providerRef } = await paymentOf(o.id);
  assert.equal(await PaymentService.sync(providerRef!), "failed");
  Object.assign(state, { status: "SUCCESSFUL", amount: 100 });
  assert.equal(await PaymentService.sync(providerRef!), "failed");
  state.amount = 10000;
  assert.equal(await PaymentService.sync(providerRef!), "successful");
});
