import "./setup";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { isPhotoUrl, sharePhoto } from "@/lib/image";
import { app } from "@/server/app";
import { auth } from "@/server/auth";
import { db, schema } from "@/server/db";
import { cloudinaryConfig, signParams } from "@/features/uploads/server/cloudinary";

after(() => db.$client.end());
const cloud = "cloudinary://123456:s3cret_Key-x@demo-cloud";

let saved = "";
async function adminCookie() {
  if (saved) return saved;
  const email = `up${process.pid}@example.com`;
  const res = await auth.api.signUpEmail({ body: { name: "Test", email, password: "password123" }, asResponse: true });
  await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.email, email));
  return (saved = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "));
}

test("signatures match the example in the Cloudinary docs", () => {
  assert.equal(signParams({ timestamp: "1315060510" }, "abcd"), "a21ad0f63beb4de2e5575204b79ab90bffb02c10");
});

test("only a complete CLOUDINARY_URL turns Cloudinary on", () => {
  for (const value of ["", "cloudinary://", "cloudinary://<your_api_key>:<your_api_secret>@demo", "https://x"]) {
    process.env.CLOUDINARY_URL = value;
    assert.equal(cloudinaryConfig(), null, value);
  }
  process.env.CLOUDINARY_URL = cloud;
  assert.deepEqual(cloudinaryConfig(), { apiKey: "123456", apiSecret: "s3cret_Key-x", cloudName: "demo-cloud" });
  process.env.CLOUDINARY_URL = "";
});

test("photo addresses: ours and Cloudinary's only", () => {
  const good = "https://res.cloudinary.com/demo-cloud/image/upload/v17/ruthyglow/ab-1.jpg";
  assert.ok(isPhotoUrl(good) && isPhotoUrl("/images/lilac.jpg") && isPhotoUrl("/api/uploads/a.webp"));
  for (const bad of ["", "https://evil.test/a.jpg", "http://res.cloudinary.com/d/image/upload/a.jpg", "https://res.cloudinary.com.evil.test/d/image/upload/a.jpg", `${good}?x=1`, `${good}"onload=x`, "javascript:alert(1)"]) assert.ok(!isPhotoUrl(bad), bad);
  assert.equal(sharePhoto("/images/lilac.jpg"), "/images/lilac.jpg");
  assert.match(sharePhoto(good), /\/image\/upload\/[^/]*w_1200[^/]*\/v17\/ruthyglow\/ab-1\.jpg$/);
});

test("a ticket is signed for admins and never holds the secret", async () => {
  const cookie = await adminCookie();
  const ticket = (headers = {}) => app.handle(new Request("http://localhost/api/admin/uploads/ticket", { method: "POST", headers }));
  assert.equal((await ticket()).status, 401);

  process.env.CLOUDINARY_URL = cloud;
  const text = await (await ticket({ cookie })).text();
  process.env.CLOUDINARY_URL = "";
  assert.ok(!text.includes("s3cret"));
  const { url, fields } = JSON.parse(text);
  assert.equal(url, "https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
  const { signature, api_key, ...signed } = fields;
  assert.equal(api_key, "123456");
  assert.equal(signature, signParams(signed, "s3cret_Key-x"));

  assert.deepEqual(await (await ticket({ cookie })).json(), { url: "/api/admin/uploads", fields: {} });
});

test("files that are not photos are refused without Cloudinary too", async () => {
  const cookie = await adminCookie();
  const body = new FormData();
  body.append("file", new File(["<script>"], "a.png", { type: "image/png" }));
  const res = await app.handle(new Request("http://localhost/api/admin/uploads", { method: "POST", headers: { cookie }, body }));
  assert.ok([400, 422].includes(res.status), String(res.status));
});
