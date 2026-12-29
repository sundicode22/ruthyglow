import { Elysia } from "elysia";
import { listQuery } from "@/lib/list";
import { orderList } from "../schemas";
import { expire } from "@/server/lib/cache";
import { AppError } from "@/server/lib/errors";
import { guard } from "@/server/lib/guard";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { viewParams, viewQuery } from "@/features/bookings/server/model";
import { idParams } from "@/features/catalog/server/model";
import { Notify } from "@/features/notifications/server/service";
import { orderPayable, PaymentService } from "@/features/payments/server/service";
import { orderBody, orderUpdateBody } from "./model";
import { OrderService } from "./service";

export const ordersController = new Elysia()
  .use(guard)
  .get("/orders/mine", ({ user, query }) => OrderService.listForUser(user.id, query), { user: true, query: listQuery })
  .post(
    "/orders",
    async ({ body, user, request }) => {
      await rateLimit(`order:${clientIp(request)}`, 10, 10 * 60_000);
      const created = await OrderService.create(body, user?.id ?? null);
      expire("catalog"); // stock changed
      await Notify.orderPlaced(created.id);
      let paymentLink: string | null = null;
      if (body.paymentMethod !== "whatsapp") {
        // The order is already saved. If the gateway fails, the customer can retry from the order page.
        paymentLink = await PaymentService.start(orderPayable(created), body.paymentMethod)
          .then((p) => p.link)
          .catch((error) => {
            console.error("[orders] could not start payment", error);
            return null;
          });
      }
      return { ref: created.ref, token: created.token, paymentLink };
    },
    { maybeUser: true, body: orderBody },
  )
  .get(
    "/orders/view/:ref",
    async ({ params, query, user }) => {
      const { userId: _userId, ...rest } = await OrderService.view(params.ref, query.t, user);
      return rest;
    },
    { maybeUser: true, params: viewParams, query: viewQuery },
  )
  .post(
    "/orders/view/:ref/pay",
    async ({ params, query, user, request }) => {
      await rateLimit(`pay:${clientIp(request)}`, 10, 10 * 60_000);
      return PaymentService.start(orderPayable(await OrderService.view(params.ref, query.t, user)));
    },
    { maybeUser: true, params: viewParams, query: viewQuery },
  )
  .get("/admin/orders", ({ query }) => OrderService.listAll(query), { admin: true, query: orderList })
  .get("/admin/orders/:id", ({ params }) => OrderService.one(params.id), { admin: true, params: idParams })
  .patch(
    "/admin/orders/:id",
    async ({ params, body }) => {
      if (!body.status && !body.paymentStatus) throw new AppError("Nothing to change");
      const saved = await OrderService.update(params.id, body);
      if (body.status === "cancelled") expire("catalog");
      return saved;
    },
    { admin: true, params: idParams, body: orderUpdateBody },
  );

