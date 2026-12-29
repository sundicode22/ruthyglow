import "./setup";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { app } from "@/server/app";
import { auth } from "@/server/auth";
import { db, schema } from "@/server/db";

after(() => db.$client.end());
const call = (path: string, init: RequestInit = {}) => app.handle(new Request(`http://localhost/api${path}`, init));
const json = (body: unknown, headers = {}) => ({ method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

async function signUp(email: string, extra = {}) {
  const res = await auth.api.signUpEmail({ body: { name: "Test", email, password: "password123", ...extra } as never, asResponse: true });
  return res;
}
const cookieOf = (res: Response) => res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

test("every admin route refuses guests and customers", async () => {
  const cookie = cookieOf(await signUp(`c${process.pid}@example.com`));
  assert.equal((await call("/orders/mine", { headers: { cookie } })).status, 200);
  const routes = app.routes.filter((r) => r.path.startsWith("/api/admin"));
  assert.ok(routes.length > 25);
  for (const r of routes) {
    const path = r.path.replace("/api", "").replace(/:\w+/g, "2030-01-01");
    const init = (headers: Record<string, string>) => ({ method: r.method, headers: { "content-type": "application/json", ...headers }, ...(r.method === "GET" ? {} : { body: "{}" }) });
    // 422 is also a refusal (bad body), but nothing may ever succeed.
    for (const [who, headers, status] of [["guest", {}, 401], ["customer", { cookie }, 403]] as const) {
      const res = await call(path, init(headers));
      assert.ok(res.status === status || res.status === 422, `${who} ${r.method} ${path}: ${res.status}`);
      if (r.method === "GET") assert.equal(res.status, status, `${who} ${path}`);
    }
  }
});

test("a valid admin body is still refused for a customer", async () => {
  const cookie = cookieOf(await signUp(`d${process.pid}@example.com`));
  const res = await call("/admin/closed-dates", json({ date: "2030-02-02", reason: "" }, { cookie }));
  assert.equal(res.status, 403);
});

test("nobody can make themselves an admin at sign-up", async () => {
  const email = `e${process.pid}@example.com`;
  await signUp(email, { role: "admin" }).catch(() => null);
  const row = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  assert.notEqual(row?.role, "admin");
});

test("form errors are clear and do not leak details", async () => {
  const res = await call("/newsletter", json({ email: "nope" }));
  assert.equal(res.status, 422);
  assert.deepEqual(await res.json(), { message: "Enter a valid email" });
  assert.equal((await call("/uploads/..%2F..%2F.env.local")).status, 422);
});

test("new reviews wait for approval", async () => {
  assert.equal((await call("/reviews", json({ name: "Ada", rating: 5, body: "Lovely nails, thank you", productId: null }))).status, 200);
  const rows = await db.query.review.findMany();
  assert.ok(rows.every((r) => r.status === "pending"));
});

test("page visits: people are counted, bots and dashboard pages are not", async () => {
  const visit = (path: string, ua: string) => call("/track", json({ path, referrer: "https://www.instagram.com/p/1" }, { "user-agent": ua, host: "ruthyglow.test" }));
  await visit("/shop?x=1", "Mozilla/5.0 (iPhone)");
  await visit("/shop", "Googlebot/2.1");
  await visit("/admin/orders", "Mozilla/5.0 (iPhone)");
  const rows = await db.query.pageView.findMany();
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0].path, rows[0].referrer, rows[0].device], ["/shop", "instagram.com", "mobile"]);
});

test("changing one part of an order leaves the other part alone", async () => {
  const email = `admin${process.pid}@example.com`;
  const cookie = cookieOf(await signUp(email));
  await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.email, email));
  const [o] = await db.insert(schema.order).values({ ref: `T-${process.pid}`, token: "t", name: "Ada", phone: "670000000", deliveryMethod: "pickup", subtotal: 20000, total: 20000, amountDueNow: 10000, paymentMethod: "whatsapp" }).returning();
  const patch = async (body: unknown) => {
    const res = await call(`/admin/orders/${o.id}`, { ...json(body, { cookie }), method: "PATCH" });
    return [res.status, res.ok ? await res.json() : null] as const;
  };
  let [status, saved] = await patch({ paymentStatus: "deposit_paid" });
  assert.deepEqual([status, saved.status, saved.paymentStatus, saved.amountPaid], [200, "pending", "deposit_paid", 10000]);
  [status, saved] = await patch({ status: "preparing" });
  assert.deepEqual([status, saved.status, saved.paymentStatus, saved.amountPaid], [200, "preparing", "deposit_paid", 10000]);
  [status, saved] = await patch({ paymentStatus: "paid" });
  assert.deepEqual([status, saved.status, saved.amountPaid], [200, "preparing", 20000]);
  assert.equal((await patch({}))[0], 400);
  assert.equal((await patch({ status: "nonsense" }))[0], 422);
});

test("required choices must be sent, not guessed", async () => {
  const body = { items: [{ variantId: "x", quantity: 1 }], name: "Ada", phone: "670000000", email: null, city: null, address: null, note: null };
  assert.equal((await call("/orders", json({ ...body, paymentMethod: "whatsapp" }))).status, 422);
  assert.equal((await call("/orders", json({ ...body, deliveryMethod: "pickup" }))).status, 422);
});

test("another website cannot change anything with a visitor's session", async () => {
  const cookie = cookieOf(await signUp(`f${process.pid}@example.com`));
  const send = (site: string) => call("/account/password", json({ newPassword: "password456" }, { cookie, "sec-fetch-site": site }));
  assert.equal((await send("cross-site")).status, 403);
  assert.equal((await send("same-site")).status, 403);
  assert.equal((await send("same-origin")).status, 400); // Reached the route: this account already has a password.
});

test("attempts are counted together, also when they arrive at the same time", async () => {
  const headers = { "x-forwarded-for": "203.0.113.7" };
  const answers = await Promise.all(Array.from({ length: 14 }, (_, i) => call("/newsletter", json({ email: `r${i}@example.com` }, headers))));
  assert.equal(answers.filter((r) => r.status === 200).length, 10);
  assert.equal(answers.filter((r) => r.status === 429).length, 4);
  const other = await call("/newsletter", json({ email: "other@example.com" }, { "x-forwarded-for": "203.0.113.8" }));
  assert.equal(other.status, 200);
});
