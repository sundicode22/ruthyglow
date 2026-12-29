import "./setup";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { app } from "../server/app";
import { auth } from "../server/auth";
import { db, schema } from "../server/db";

Object.assign(process.env, { RESEND_API_KEY: "re_test", MAIL_FROM: "RuthyGlow <test@example.com>" });
let codes: string[] = [];
let mailWorks = true;
globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
  if (!mailWorks) return Response.json({ name: "error", message: "no" }, { status: 500 });
  codes.push(JSON.parse(String(init?.body)).subject.slice(0, 6));
  return Response.json({ id: "m" });
}) as typeof fetch;
after(() => db.$client.end());

const json = (body: unknown, headers = {}) => ({ method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3000", ...headers }, body: JSON.stringify(body) });
const ours = (path: string, init: RequestInit) => app.handle(new Request(`http://localhost:3000/api${path}`, init));
const theirs = (path: string, body: unknown) => auth.handler(new Request(`http://localhost:3000/api/auth${path}`, json(body)));

test("an email is enough to open an account, and details and a password can follow", async () => {
  const email = `code${process.pid}@example.com`;
  assert.equal((await ours("/account/code", json({ email }))).status, 200);
  const otp = codes.at(-1)!;
  assert.match(otp, /^\d{6}$/);
  assert.notEqual((await theirs("/sign-in/email-otp", { email, otp: otp === "000000" ? "111111" : "000000" })).status, 200);
  const res = await theirs("/sign-in/email-otp", { email, otp });
  assert.equal(res.status, 200);
  assert.notEqual((await theirs("/sign-in/email-otp", { email, otp })).status, 200); // works once
  const user = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  assert.deepEqual([user?.name, user?.emailVerified, user?.role], ["", true, "customer"]);

  const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  assert.equal((await ours("/account/password", json({ newPassword: "short" }, { cookie }))).status, 422);
  assert.equal((await ours("/account/password", json({ newPassword: "password123" }))).status, 401);
  assert.equal((await ours("/account/password", json({ newPassword: "password123" }, { cookie }))).status, 200);
  assert.equal((await ours("/account/password", json({ newPassword: "another-one" }, { cookie }))).status, 400);
  assert.equal((await theirs("/sign-in/email", { email, password: "password123" })).status, 200);
});

test("nobody can open an account with a password on an email they have not proven", async () => {
  const email = `pre${process.pid}@example.com`;
  assert.equal((await theirs("/sign-up/email", { name: "X", email, password: "password123" })).status, 403);
  assert.equal(await db.query.user.findFirst({ where: eq(schema.user.email, email) }), undefined);
});

test("people hear about it when the email cannot be sent, and codes are limited", async () => {
  mailWorks = false;
  assert.equal((await ours("/account/code", json({ email: `fail${process.pid}@example.com` }))).status, 502);
  mailWorks = true;
  const email = `many${process.pid}@example.com`;
  const answers: number[] = [];
  for (let i = 0; i < 6; i++) answers.push((await ours("/account/code", json({ email }))).status);
  assert.deepEqual(answers, [200, 200, 200, 200, 200, 429]);
});

test("the sign-in page learns which ways are set up", async () => {
  codes = [];
  assert.deepEqual(await (await ours("/account/options", {})).json(), { google: false, code: true });
});
