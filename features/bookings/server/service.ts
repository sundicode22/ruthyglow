import { and, asc, desc, eq, gt, gte, inArray, lt, ne, notInArray, sql } from "drizzle-orm";
import {
  BOOKING_MAX_DAYS_AHEAD,
  BOOKING_MIN_NOTICE_MINUTES,
  BOOKING_SLOT_STEP_MINUTES,
  UTC_OFFSET,
  type BookingStatus,
  type PaymentStatus,
} from "@/lib/constants";
import type { ListQuery } from "@/lib/list";
import { between, paginate, search } from "@/server/lib/paginate";
import type { BookingList } from "../schemas";
import { db, schema, type Db, type Tx } from "@/server/db";
import { AppError, notFound } from "@/server/lib/errors";
import { makeRef, makeToken, safeEqual } from "@/server/lib/ids";
import { Notify } from "@/features/notifications/server/service";
import { paymentColumns } from "@/features/orders/server/service";
import { enabledMethods } from "@/features/payments/server/providers";
import { bookingPayable, PaymentService } from "@/features/payments/server/service";
import { SettingsService } from "@/features/settings/server/service";
import type { BookingInput } from "./model";

const { booking, closedDate, service } = schema;
const MINUTE = 60_000;
/** The smallest amount Fapshi accepts, in FCFA. */
const MIN_ONLINE = 100;
const DAY = 24 * 60 * MINUTE;

type Interval = { startsAt: Date; endsAt: Date };

/** Highest number of bookings running at once during [start, end). */
export function peakOverlap(start: Date, end: Date, busy: Interval[]) {
  const overlapping = busy.filter((b) => b.startsAt < end && b.endsAt > start);
  const moments = [start, ...overlapping.map((b) => b.startsAt).filter((d) => d > start)];
  return Math.max(0, ...moments.map((m) => overlapping.filter((b) => b.startsAt <= m && b.endsAt > m).length));
}

async function freeSlots(conn: Db | Tx, date: string, durationMinutes: number) {
  const dayStart = new Date(`${date}T00:00:00${UTC_OFFSET}`);
  if (Number.isNaN(dayStart.getTime())) throw new AppError("Invalid date");
  const now = Date.now();
  if (dayStart.getTime() > now + BOOKING_MAX_DAYS_AHEAD * DAY) return [];

  const settings = await SettingsService.get();
  const hours = settings.hours[new Date(`${date}T12:00:00Z`).getUTCDay()];
  if (!hours) return [];
  const [closed] = await conn.select().from(closedDate).where(eq(closedDate.date, date));
  if (closed) return [];

  const open = new Date(`${date}T${hours.open}:00${UTC_OFFSET}`).getTime();
  const close = new Date(`${date}T${hours.close}:00${UTC_OFFSET}`).getTime();
  const busy = await conn
    .select({ startsAt: booking.startsAt, endsAt: booking.endsAt })
    .from(booking)
    .where(
      and(
        notInArray(booking.status, ["cancelled", "no_show"]),
        lt(booking.startsAt, new Date(close)),
        gt(booking.endsAt, new Date(open)),
      ),
    );

  const slots: string[] = [];
  const length = durationMinutes * MINUTE;
  for (let at = open; at + length <= close; at += BOOKING_SLOT_STEP_MINUTES * MINUTE) {
    if (at < now + BOOKING_MIN_NOTICE_MINUTES * MINUTE) continue;
    if (peakOverlap(new Date(at), new Date(at + length), busy) < settings.bookingCapacity) {
      slots.push(new Date(at).toISOString());
    }
  }
  return slots;
}

const activeService = async (id: string) => {
  const found = await db.query.service.findFirst({ where: and(eq(service.id, id), eq(service.active, true)) });
  if (!found) throw notFound("Service");
  return found;
};

const localDate = (at: Date) => new Date(at.getTime() + 60 * MINUTE).toISOString().slice(0, 10);

const loadBookings = (ids: string[]) => db.select().from(booking).where(inArray(booking.id, ids));

export const BookingService = {
  async slots(serviceId: string, date: string) {
    const { durationMinutes } = await activeService(serviceId);
    return freeSlots(db, date, durationMinutes);
  },

  /** What the date picker should grey out. */
  async calendar() {
    const [settings, closed] = await Promise.all([
      SettingsService.get(),
      db.select().from(closedDate).orderBy(asc(closedDate.date)),
    ]);
    return {
      closedWeekdays: settings.hours.flatMap((h, i) => (h ? [] : [i])),
      closedDates: closed,
      maxDaysAhead: BOOKING_MAX_DAYS_AHEAD,
    };
  },

  async create(input: BookingInput, userId: string | null) {
    const chosen = await activeService(input.serviceId);
    const startsAt = new Date(input.startsAt);
    const settings = await SettingsService.get();
    // A deposit is only asked for when it can be paid online.
    const deposit = enabledMethods(settings).includes("fapshi") ? Math.ceil((chosen.price * settings.bookingDepositPercent) / 100) : 0;
    return db.transaction(async (tx) => {
      // One booking is written at a time, so two people cannot take the same slot.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('ruthyglow.booking'))`);
      const free = await freeSlots(tx, localDate(startsAt), chosen.durationMinutes);
      if (!free.includes(startsAt.toISOString())) {
        throw new AppError("That time was just taken. Please choose another one.", 409);
      }
      const [created] = await tx
        .insert(booking)
        .values({
          ref: makeRef("BK"),
          token: makeToken(),
          userId,
          serviceId: chosen.id,
          serviceName: chosen.name,
          price: chosen.price,
          amountDueNow: deposit < MIN_ONLINE ? 0 : deposit,
          name: input.name.trim(),
          phone: input.phone.trim(),
          email: input.email,
          note: input.note,
          startsAt,
          endsAt: new Date(startsAt.getTime() + chosen.durationMinutes * MINUTE),
        })
        .returning();
      return created;
    });
  },

  /** Needs the secret from the link, the owner's session, or an admin. */
  async view(ref: string, token: string | undefined, viewer: { id: string; role?: string | null } | null) {
    const find = () => db.query.booking.findFirst({ where: eq(booking.ref, ref), with: { payments: { columns: paymentColumns } } });
    const found = await find();
    const allowed =
      found &&
      ((token && safeEqual(token, found.token)) ||
        (viewer && (viewer.role === "admin" || viewer.id === found.userId)));
    if (!found || !allowed) throw notFound("Booking");
    if (found.payments.some((p) => p.status === "pending" || p.status === "failed")) {
      await PaymentService.syncAll(bookingPayable(found));
      return (await find())!;
    }
    return found;
  },

  /** Customers can cancel up to 24 hours before. */
  async cancel(ref: string, token: string | undefined, viewer: { id: string; role?: string | null } | null) {
    const found = await this.view(ref, token, viewer);
    if (found.status !== "pending" && found.status !== "confirmed") {
      throw new AppError("This booking can no longer be cancelled");
    }
    if (found.startsAt.getTime() - Date.now() < DAY) {
      throw new AppError("It is less than 24 hours away. Please contact the studio on WhatsApp.");
    }
    return this.update(found.id, { status: "cancelled" });
  },

  listForUser: (userId: string, query: ListQuery) =>
    paginate({ table: booking, query, where: eq(booking.userId, userId), usual: [desc(booking.startsAt)], load: loadBookings }),

  listAll: (query: BookingList) =>
    paginate({
      table: booking,
      query,
      where: and(
        query.tab === "pending" ? eq(booking.status, "pending") : undefined,
        query.tab === "upcoming" ? and(eq(booking.status, "confirmed"), gte(booking.startsAt, new Date())) : undefined,
        query.tab === "completed" ? eq(booking.status, "completed") : undefined,
        query.tab === "cancelled" ? inArray(booking.status, ["cancelled", "no_show"]) : undefined,
        query.payment && eq(booking.paymentStatus, query.payment),
        between(booking.startsAt, query.from, query.to),
        search(query.q, booking.ref, booking.name, booking.phone, booking.email, booking.serviceName),
      ),
      sorts: { startsAt: booking.startsAt, name: booking.name, serviceName: booking.serviceName, price: booking.price, paymentStatus: booking.paymentStatus, status: booking.status },
      // What comes next is on top, the past follows with the latest visit first.
      usual: [sql`${booking.startsAt} < now()`, sql`abs(extract(epoch from ${booking.startsAt} - now()))`],
      load: loadBookings,
    }),

  async one(id: string) {
    const [row] = await loadBookings([id]);
    if (!row) throw notFound("Booking");
    return row;
  },

  async update(id: string, change: { status?: BookingStatus; paymentStatus?: PaymentStatus }) {
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('ruthyglow.booking'))`);
      const [current] = await tx.select().from(booking).where(eq(booking.id, id)).for("update");
      if (!current) throw notFound("Booking");
      const status = change.status ?? current.status;
      const wasReleased = current.status === "cancelled" || current.status === "no_show";
      if (wasReleased && status !== "cancelled" && status !== "no_show") {
        // The slot was given back, so make sure nobody else has it before reopening.
        const busy = await tx
          .select({ startsAt: booking.startsAt, endsAt: booking.endsAt })
          .from(booking)
          .where(
            and(
              ne(booking.id, id),
              notInArray(booking.status, ["cancelled", "no_show"]),
              lt(booking.startsAt, current.endsAt),
              gt(booking.endsAt, current.startsAt),
            ),
          );
        const { bookingCapacity } = await SettingsService.get();
        if (peakOverlap(current.startsAt, current.endsAt, busy) >= bookingCapacity) {
          throw new AppError("Someone else has this time now, so the booking cannot be reopened.", 409);
        }
      }
      const paid = change.paymentStatus
        ? await PaymentService.manual(tx, bookingPayable(current), change.paymentStatus)
        : { amountPaid: current.amountPaid, received: null };
      const [saved] = await tx.update(booking).set({ ...change, amountPaid: paid.amountPaid }).where(eq(booking.id, id)).returning();
      return { saved, received: paid.received, statusChanged: status !== current.status };
    });
    if (result.received) await Notify.paymentReceived("booking", id, result.received);
    if (result.statusChanged) await Notify.statusChanged("booking", id, result.saved.status);
    return result.saved;
  },

  upcoming: (limit = 6) =>
    db.query.booking.findMany({
      where: and(gte(booking.startsAt, new Date()), notInArray(booking.status, ["cancelled", "no_show"])),
      orderBy: asc(booking.startsAt),
      limit,
    }),

  async addClosedDate(value: { date: string; reason: string }) {
    await db
      .insert(closedDate)
      .values(value)
      .onConflictDoUpdate({ target: closedDate.date, set: { reason: value.reason } });
    return value;
  },
  async removeClosedDate(date: string) {
    await db.delete(closedDate).where(eq(closedDate.date, date));
    return { date };
  },
};
