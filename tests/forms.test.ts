import "./setup";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { z } from "zod";
import { codeSchema, passwordSchema } from "../features/auth/schemas";
import { bookingBody } from "../features/bookings/schemas";
import { productBody } from "../features/catalog/schemas";
import { messageBody } from "../features/messages/schemas";
import { checkoutSchema, orderBody } from "../features/orders/schemas";
import { settingsBody } from "../features/settings/schemas";
import { defaultSettings } from "../features/settings/server/service";

/** Field -> message, as the form shows them. */
const problems = (schema: z.ZodType, input: unknown) => Object.fromEntries((schema.safeParse(input).error?.issues ?? []).map((i) => [i.path.join("."), i.message]));

const checkout = { name: " Ada ", phone: "670 00 00 00", email: "", deliveryMethod: "delivery", city: "Douala", address: "Akwa", note: "" };

test("checkout: empty optional boxes become nothing, and the server accepts what the form sends", () => {
  const values = checkoutSchema.parse(checkout);
  assert.deepEqual([values.name, values.email, values.note], ["Ada", null, null]);
  assert.ok(orderBody.safeParse({ ...values, paymentMethod: "whatsapp", items: [{ variantId: "x", quantity: 1 }] }).success);
});

test("checkout: an address is needed for delivery only", () => {
  assert.deepEqual(problems(checkoutSchema, { ...checkout, city: " ", address: "" }), { city: "Enter your city", address: "Enter your area and a landmark" });
  assert.deepEqual(problems(checkoutSchema, { ...checkout, city: "", address: "", deliveryMethod: "pickup" }), {});
});

test("booking: service, time and contact are required", () => {
  assert.deepEqual(problems(bookingBody, { serviceId: "", startsAt: "", name: "A", phone: "12", email: "x@", note: "" }), {
    serviceId: "Choose a service", startsAt: "Choose a day and a time", name: "Enter your name", phone: "Enter a valid phone number, for example 6 70 00 00 00", email: "Enter a valid email",
  });
});

test("contact form: a phone number or an email is enough", () => {
  const message = { name: "Ada", phone: "", email: "", message: "Hello there" };
  assert.deepEqual(Object.keys(problems(messageBody, message)), ["phone"]);
  assert.deepEqual(problems(messageBody, { ...message, email: "ada@example.com" }), {});
});

test("accounts: code and password rules", () => {
  assert.deepEqual(problems(codeSchema, { code: "12a" }), { code: "Enter the 6 numbers from the email" });
  assert.deepEqual(problems(passwordSchema, { currentPassword: "x", newPassword: "short" }), { newPassword: "Use at least 8 characters" });
  assert.ok(problems(passwordSchema, { currentPassword: "password1", newPassword: "password1" }).newPassword);
});

test("product: price, old price and ship date make sense together", () => {
  const product = { slug: "a-set", name: "A set", tagline: "", description: "", price: 10000, compareAtPrice: null, images: ["/images/lilac.jpg"], categoryId: "", shape: "", length: null, finish: null, isPreorder: false, preorderShipDate: null, depositPercent: 50, featured: false, active: true, seoTitle: "", seoDescription: "", variants: [{ size: "M", stock: 1 }] };
  assert.equal(productBody.parse(product).categoryId, null);
  assert.deepEqual(Object.keys(problems(productBody, { ...product, isPreorder: true, compareAtPrice: 9000 })), ["preorderShipDate", "compareAtPrice"]);
  assert.deepEqual(problems(productBody, { ...product, price: Number.NaN }), { price: "Enter a number" });
  assert.ok(problems(productBody, { ...product, images: ["https://evil.test/a.jpg"] })["images.0"]);
});

test("settings: the defaults are valid, and a day cannot close before it opens", () => {
  assert.deepEqual(problems(settingsBody, defaultSettings), {});
  const hours = [...defaultSettings.hours];
  hours[1] = { open: "10:00", close: "09:00" };
  assert.deepEqual(problems(settingsBody, { ...defaultSettings, hours }), { "hours.1.close": "Closing time must be after opening time" });
  assert.ok(problems(settingsBody, { ...defaultSettings, instagram: "javascript:alert(1)" }).instagram);
});
