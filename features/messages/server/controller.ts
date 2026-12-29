import { Elysia, t } from "elysia";
import { idParams } from "@/features/catalog/server/model";
import { Notify } from "@/features/notifications/server/service";
import { guard } from "@/server/lib/guard";
import { limitForm } from "@/server/lib/rate-limit";
import { listQuery } from "@/lib/list";
import { messageBody, messageList, subscribeBody } from "../schemas";
import { MessageService } from "./service";

export const messagesController = new Elysia()
  .use(guard)
  .post(
    "/newsletter",
    async ({ body, request }) => {
      await limitForm(request);
      return MessageService.subscribe(body.email);
    },
    { body: subscribeBody },
  )
  .post(
    "/messages",
    async ({ body, request }) => {
      await limitForm(request);
      const saved = await MessageService.add(body);
      await Notify.contactMessage(body);
      return saved;
    },
    { body: messageBody },
  )
  .get("/admin/subscribers", ({ query }) => MessageService.subscribers(query), { admin: true, query: listQuery })
  .get("/admin/messages", ({ query }) => MessageService.list(query), { admin: true, query: messageList })
  .delete("/admin/subscribers/:id", ({ params }) => MessageService.unsubscribe(params.id), { admin: true, params: idParams })
  .delete("/admin/messages/:id", ({ params }) => MessageService.remove(params.id), { admin: true, params: idParams })
  .patch("/admin/messages/:id", ({ params, body }) => MessageService.setHandled(params.id, body.handled), {
    admin: true,
    params: idParams,
    body: t.Object({ handled: t.Boolean() }),
  });
