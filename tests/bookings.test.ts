import "./setup";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { db, schema } from "@/server/db";
import { BookingService, peakOverlap } from "@/features/bookings/server/service";
import { defaultSettings, SettingsService } from "@/features/settings/server/service";

let serviceId: string;
const DAY = 86_400_000;
/** The next date, at least `min` days away, that falls on a weekday number. */
function dateOn(weekday: number, min = 7) {
  let d = new Date(Date.now() + min * DAY);
  while (d.getUTCDay() !== weekday) d = new Date(d.getTime() + DAY);
  return d.toISOString().slice(0, 10);
}
before(async () => {
  const [s] = await db.insert(schema.service).values({ slug: `s-${process.pid}`, name: "Gel", group: "Care", price: 8000, durationMinutes: 60, image: "/images/lilac.jpg" }).returning();
  serviceId = s.id;
});
after(() => db.$client.end());
const input = (startsAt: string) => ({ serviceId, startsAt, name: "Ada", phone: "670000000", email: null, note: null });

test("slots follow opening hours, in Cameroon time", async () => {
  const date = dateOn(1);
  const slots = await BookingService.slots(serviceId, date);
  assert.equal(slots[0], `${date}T08:00:00.000Z`); // 09:00 in Douala
  assert.equal(slots.at(-1), `${date}T16:00:00.000Z`); // ends at 18:00
  assert.deepEqual(await BookingService.slots(serviceId, dateOn(0)), [], "closed on Sunday");
});

test("ten people asking for one slot: one gets it", async () => {
  const [slot] = await BookingService.slots(serviceId, dateOn(2));
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => BookingService.create(input(slot), null)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
});

test("a booking blocks overlapping times, and cancelling frees them", async () => {
  const date = dateOn(3);
  const at = (h: string) => `${date}T${h}:00.000Z`;
  const b = await BookingService.create(input(at("10:00")), null);
  const taken = await BookingService.slots(serviceId, date);
  for (const t of ["09:30", "10:00", "10:30"]) assert.ok(!taken.includes(at(t)), t);
  for (const t of ["09:00", "11:00"]) assert.ok(taken.includes(at(t)), t);
  await BookingService.cancel(b.ref, b.token, null);
  assert.ok((await BookingService.slots(serviceId, date)).includes(at("10:00")));
  await BookingService.create(input(at("10:00")), null);
  await assert.rejects(BookingService.update(b.id, { status: "confirmed" }), /cannot be reopened/);
});

test("times outside the offered slots are refused", async () => {
  const date = dateOn(4);
  for (const t of ["02:00", "08:07", "17:30"]) await assert.rejects(BookingService.create(input(`${date}T${t}:00.000Z`), null), /just taken/);
  await assert.rejects(BookingService.create(input(new Date(Date.now() - DAY).toISOString()), null));
  await assert.rejects(BookingService.create(input(`${dateOn(4, 90)}T10:00:00.000Z`), null));
});

test("days off have no slots", async () => {
  const date = dateOn(5);
  await BookingService.addClosedDate({ date, reason: "Holiday" });
  assert.deepEqual(await BookingService.slots(serviceId, date), []);
});

test("capacity counts people served at the same moment", async () => {
  const t = (m: number) => new Date(m * 60_000);
  const busy = [{ startsAt: t(0), endsAt: t(30) }, { startsAt: t(30), endsAt: t(60) }];
  assert.equal(peakOverlap(t(0), t(60), busy), 1);
  await SettingsService.save({ ...defaultSettings, bookingCapacity: 2 });
  const slot = (await BookingService.slots(serviceId, dateOn(1, 21)))[0];
  const results = await Promise.allSettled(Array.from({ length: 5 }, () => BookingService.create(input(slot), null)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 2);
});
