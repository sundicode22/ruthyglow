import "./setup";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { eq, inArray, like } from "drizzle-orm";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { db, schema } from "../server/db";

const id = `l${process.pid}`;
let cookie = "";
type Page = { items: Record<string, never>[]; total: number; page: number; pages: number };
const call = async <T = Page>(method: string, path: string, body?: unknown) => {
  const res = await app.handle(new Request(`http://localhost/api${path}`, { method, headers: { cookie, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined }));
  return { status: res.status, data: (await res.json().catch(() => null)) as T };
};
const list = async (path: string) => { const r = await call("GET", path); assert.equal(r.status, 200, `${path}: ${JSON.stringify(r.data)}`); return r.data; };

before(async () => {
  const email = `${id}@example.com`;
  const res = await auth.api.signUpEmail({ body: { name: "Test", email, password: "password123" }, asResponse: true });
  cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.email, email));
  const rows = Array.from({ length: 23 }, (_, i) => ({ ref: `${id}-${i}`, token: "t", name: `${id} Person ${i}`, phone: `6700${process.pid}${i}`, deliveryMethod: "pickup" as const, subtotal: 1000 * i, total: 1000 * i, amountDueNow: 0, paymentMethod: "whatsapp" as const, status: i < 5 ? ("pending" as const) : ("delivered" as const), createdAt: new Date(Date.UTC(2026, 0, i + 1, 12)) }));
  const saved = await db.insert(schema.order).values(rows).returning();
  await db.insert(schema.orderItem).values({ orderId: saved[7].id, name: `${id} Zebra 100%`, size: "M", quantity: 1, unitPrice: 1000 } as never);
});
after(async () => {
  const ids = (await db.select({ id: schema.order.id }).from(schema.order).where(like(schema.order.ref, `${id}-%`))).map((r) => r.id);
  if (ids.length) await db.delete(schema.order).where(inArray(schema.order.id, ids));
  await db.$client.end();
});

test("pages: right size, no row twice, none missing", async () => {
  const seen: string[] = [];
  for (let page = 1; page <= 3; page++) {
    const r = await list(`/admin/orders?q=${id}&limit=10&page=${page}`);
    assert.deepEqual([r.total, r.pages, r.page, r.items.length], [23, 3, page, page === 3 ? 3 : 10]);
    seen.push(...r.items.map((o) => o.ref));
  }
  assert.equal(new Set(seen).size, 23);
  assert.equal(seen[0], `${id}-22`); // newest first
  assert.equal((await list(`/admin/orders?q=${id}&limit=10&page=99`)).page, 3);
});

test("filters, search and order happen in the database", async () => {
  assert.equal((await list(`/admin/orders?q=${id}&tab=pending`)).total, 5);
  assert.equal((await list(`/admin/orders?q=${id}&from=2026-01-03&to=2026-01-04`)).total, 2);
  assert.equal((await list(`/admin/orders?q=${id} zebra`)).total, 1); // found through its items
  assert.equal((await list(`/admin/orders?q=${id} ${encodeURIComponent("100%")}`)).total, 1);
  assert.equal((await list(`/admin/orders?q=${id} ${encodeURIComponent("%%")}`)).total, 0); // % is a letter, not "anything"
  const up = await list(`/admin/orders?q=${id}&sort=total&dir=asc&limit=3`);
  assert.deepEqual(up.items.map((o) => o.total), [0, 1000, 2000]);
  for (const sort of ["ref", "name", "total", "paymentStatus", "status", "ship", "left", "token", "constructor", "id; drop table"]) await list(`/admin/orders?sort=${encodeURIComponent(sort)}&dir=desc`);
});

test("bad list requests are refused", async () => {
  for (const q of ["limit=1000", "limit=0", "page=0", "page=x", "tab=nonsense", "from=2026-13-01", "dir=up"]) assert.equal((await call("GET", `/admin/orders?${q}`)).status, 422, q);
});

test("every list answers with a page, and sorts by each of its columns", async () => {
  const lists: Record<string, string[]> = {
    "/admin/orders": ["name"], "/admin/bookings": ["startsAt", "name", "serviceName", "price", "paymentStatus", "status"], "/admin/products": ["name", "price", "stock", "isPreorder", "active"],
    "/admin/categories": ["name", "products", "sortOrder"], "/admin/services": ["name", "price", "durationMinutes", "active"], "/admin/gallery": [], "/admin/customers": ["name", "orders", "bookings", "spent", "lastSeen"],
    "/admin/reviews": ["name", "rating", "status"], "/admin/messages": ["name", "createdAt"], "/admin/subscribers": ["email", "createdAt"], "/admin/visits/pages": ["path", "views", "visitors"], "/products": [], "/services": [], "/orders/mine": [], "/bookings/mine": [],
  };
  for (const [path, sorts] of Object.entries(lists)) for (const sort of ["", ...sorts]) {
    const r = await list(`${path}?limit=2&q=a&dir=desc${sort && `&sort=${sort}`}`);
    assert.ok(Array.isArray(r.items) && r.items.length <= 2 && r.page === 1 && r.pages >= 1, path);
  }
  for (const q of ["/admin/bookings?tab=upcoming&payment=paid&from=2026-01-01&to=2026-02-01", "/admin/products?tab=out", "/admin/products?tab=hidden&category=x", "/admin/messages?tab=open", "/admin/reviews?tab=pending&rating=5", "/admin/gallery?tab=visible&tag=x", "/products?shape=Almond&length=Medium&finish=Glitter"]) await list(q);
  assert.equal((await list(`/admin/customers?q=${id}&limit=5`)).total, 23);
});

test("dashboard: everything can be added, changed, found and deleted", async () => {
  type Row = { id: string } & Record<string, unknown>;
  const variants = [{ size: "M", stock: 2 }];
  const things: [string, Record<string, unknown>, string][] = [
    ["categories", { slug: `${id}-c`, name: `${id} collection`, description: "", image: null, sortOrder: 9 }, "name"],
    ["services", { slug: `${id}-s`, name: `${id} service`, group: "Care", summary: "", description: "", includes: ["One", " "], price: 5000, priceFrom: false, durationMinutes: 45, image: "/images/lilac.jpg", featured: false, active: true, sortOrder: 9 }, "name"],
    ["gallery", { title: `${id} photo`, caption: "", image: "/images/lilac.jpg", tag: `${id}`, sortOrder: 9, active: true }, "title"],
    ["products", { slug: `${id}-p`, name: `${id} product`, tagline: "", description: "", price: 9000, compareAtPrice: null, images: ["/images/lilac.jpg"], categoryId: null, shape: null, length: null, finish: null, isPreorder: false, preorderShipDate: null, depositPercent: 50, featured: false, active: true, seoTitle: null, seoDescription: null, variants }, "name"],
  ];
  for (const [path, body, title] of things) {
    const made = await call<Row>("POST", `/admin/${path}`, body);
    assert.equal(made.status, 200, `${path}: ${JSON.stringify(made.data)}`);
    const found = await list(`/admin/${path}?q=${id}`);
    assert.equal(found.total, 1, path);
    const changed = await call<Row>("PUT", `/admin/${path}/${made.data.id}`, { ...body, [title]: `${id} renamed` });
    assert.equal(changed.status, 200, `${path}: ${JSON.stringify(changed.data)}`);
    assert.equal((await list(`/admin/${path}?q=${id} renamed`)).items[0]?.[title], `${id} renamed`);
    if (body.slug) assert.equal((await call("POST", `/admin/${path}`, body)).status, 409, `${path}: the same web address twice`);
    assert.equal((await call("DELETE", `/admin/${path}/${made.data.id}`)).status, 200, path);
    assert.equal((await call("DELETE", `/admin/${path}/${made.data.id}`)).status, 404, path);
    assert.equal((await call("PUT", `/admin/${path}/${made.data.id}`, body)).status, 404, path);
    assert.equal((await list(`/admin/${path}?q=${id}`)).total, 0, path);
  }
  // Messages and subscribers
  await call("POST", "/messages", { name: `${id} writer`, phone: "670000000", email: null, message: "Hello there" });
  await call("POST", "/newsletter", { email: `${id}-news@example.com` });
  const [message] = (await list(`/admin/messages?q=${id}`)).items as unknown as Row[];
  assert.equal((await call<Row>("PATCH", `/admin/messages/${message.id}`, { handled: true })).data.handled, true);
  assert.equal((await list(`/admin/messages?q=${id}&tab=open`)).total, 0);
  assert.equal((await call("DELETE", `/admin/messages/${message.id}`)).status, 200);
  const [person] = (await list(`/admin/subscribers?q=${id}`)).items as unknown as Row[];
  assert.equal((await call("DELETE", `/admin/subscribers/${person.id}`)).status, 200);
  assert.equal((await list(`/admin/subscribers?q=${id}`)).total, 0);
});

test("the cart gets only the products it asks for", async () => {
  const [p] = await db.insert(schema.product).values({ slug: `${id}-cart`, name: "Set", price: 10000, images: ["/images/lilac.jpg"] }).returning();
  const [v] = await db.insert(schema.productVariant).values({ productId: p.id, size: "M", stock: 1 }).returning();
  const r = await call<{ id: string }[]>("GET", `/products/in-cart?sizes=${v.id},nope`);
  assert.deepEqual(r.data.map((x) => x.id), [p.id]);
});
