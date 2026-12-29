import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { AppError } from "@/server/lib/errors";
import type { ListQuery } from "@/lib/list";
import { between, paginate, search } from "@/server/lib/paginate";
import type { MessageList } from "../schemas";
import { one } from "@/server/lib/one";
import type { MessageInput } from "../types";

const { contactMessage, subscriber } = schema;

export const MessageService = {
  async subscribe(email: string) {
    // Same answer either way, so the form does not reveal who is subscribed.
    await db.insert(subscriber).values({ email: email.toLowerCase() }).onConflictDoNothing();
    return { ok: true };
  },
  subscribers: (query: ListQuery) =>
    paginate({ table: subscriber, query, where: search(query.q, subscriber.email), sorts: { email: subscriber.email, createdAt: subscriber.createdAt }, usual: [desc(subscriber.createdAt)], load: (ids) => db.select().from(subscriber).where(inArray(subscriber.id, ids)) }),
  unsubscribe: async (id: string) => one(await db.delete(subscriber).where(eq(subscriber.id, id)).returning({ id: subscriber.id }), "Subscriber"),

  async add(values: MessageInput) {
    if (!values.email && !values.phone) throw new AppError("Leave an email or phone number so we can reply");
    await db.insert(contactMessage).values(values);
    return { ok: true };
  },
  list: (query: MessageList) =>
    paginate({
      table: contactMessage,
      query,
      where: and(
        query.tab && eq(contactMessage.handled, query.tab === "done"),
        between(contactMessage.createdAt, query.from, query.to),
        search(query.q, contactMessage.name, contactMessage.email, contactMessage.phone, contactMessage.message),
      ),
      sorts: { name: contactMessage.name, createdAt: contactMessage.createdAt },
      usual: [desc(contactMessage.createdAt)],
      load: (ids) => db.select().from(contactMessage).where(inArray(contactMessage.id, ids)),
    }),
  remove: async (id: string) => one(await db.delete(contactMessage).where(eq(contactMessage.id, id)).returning({ id: contactMessage.id }), "Message"),
  setHandled: async (id: string, handled: boolean) =>
    one(await db.update(contactMessage).set({ handled }).where(eq(contactMessage.id, id)).returning(), "Message"),
};
