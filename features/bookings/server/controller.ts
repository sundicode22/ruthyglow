import { Elysia, t } from "elysia";
import { listQuery } from "@/lib/list";
import { bookingList } from "../schemas";
import { guard } from "@/server/lib/guard";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { Notify } from "@/features/notifications/server/service";
import { bookingPayable, PaymentService } from "@/features/payments/server/service";
import { idParams } from "@/features/catalog/server/model";
import { bookingBody, bookingUpdateBody, closedDateBody, dateString, slotsQuery, viewParams, viewQuery } from "./model";
import { BookingService } from "./service";

export const bookingsController = new Elysia()
  .use(guard)
  .get("/bookings/calendar", () => BookingService.calendar())
  .get("/bookings/slots", ({ query }) => BookingService.slots(query.serviceId, query.date), { query: slotsQuery })
  .get("/bookings/mine", ({ user, query }) => BookingService.listForUser(user.id, query), { user: true, query: listQuery })
  .post(
    "/bookings",
    async ({ body, user, request }) => {
      await rateLimit(`booking:${clientIp(request)}`, 10, 10 * 60_000);
      const created = await BookingService.create(body, user?.id ?? null);
      await Notify.bookingPlaced(created.id);
      const paymentLink = created.amountDueNow
        ? await PaymentService.start(bookingPayable(created)).then((p) => p.link).catch((error) => {
            console.error("[bookings] could not start payment", error);
            return null;
          })
        : null;
      return { ref: created.ref, token: created.token, paymentLink };
    },
    { maybeUser: true, body: bookingBody },
  )
  .get(
    "/bookings/view/:ref",
    async ({ params, query, user }) => {
      const { userId: _userId, ...rest } = await BookingService.view(params.ref, query.t, user);
      return rest;
    },
    { maybeUser: true, params: viewParams, query: viewQuery },
  )
  .post(
    "/bookings/view/:ref/cancel",
    async ({ params, query, user }) => {
      const { status } = await BookingService.cancel(params.ref, query.t, user);
      return { status };
    },
    { maybeUser: true, params: viewParams, query: viewQuery },
  )
  .post(
    "/bookings/view/:ref/pay",
    async ({ params, query, user, request }) => {
      await rateLimit(`pay:${clientIp(request)}`, 10, 10 * 60_000);
      return PaymentService.start(bookingPayable(await BookingService.view(params.ref, query.t, user)));
    },
    { maybeUser: true, params: viewParams, query: viewQuery },
  )
  .get("/admin/bookings", ({ query }) => BookingService.listAll(query), { admin: true, query: bookingList })
  .get("/admin/bookings/:id", ({ params }) => BookingService.one(params.id), { admin: true, params: idParams })
  .patch("/admin/bookings/:id", ({ params, body }) => BookingService.update(params.id, body), {
    admin: true,
    params: idParams,
    body: bookingUpdateBody,
  })
  .post("/admin/closed-dates", ({ body }) => BookingService.addClosedDate(body), {
    admin: true,
    body: closedDateBody,
  })
  .delete("/admin/closed-dates/:date", ({ params }) => BookingService.removeClosedDate(params.date), {
    admin: true,
    params: t.Object({ date: dateString }),
  });
