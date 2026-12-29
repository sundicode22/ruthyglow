import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { AppError, isUniqueViolation, notFound } from "@/server/lib/errors";
import { paginate, search } from "@/server/lib/paginate";
import type { ServiceInput, ServiceList } from "../schemas";

const { service } = schema;

export const StudioService = {
  list: (options: { includeHidden?: boolean } = {}) =>
    db.query.service.findMany({
      where: options.includeHidden ? undefined : eq(service.active, true),
      orderBy: [asc(service.sortOrder), asc(service.name)],
    }),

  page: (query: ServiceList, { includeHidden = false } = {}) =>
    paginate({
      table: service,
      query,
      where: and(
        includeHidden ? undefined : eq(service.active, true),
        query.tab && eq(service.active, query.tab === "visible"),
        search(query.q, service.name, service.group, service.summary, service.description),
      ),
      sorts: { name: service.name, price: service.price, durationMinutes: service.durationMinutes, active: service.active },
      usual: [asc(service.sortOrder), asc(service.name)],
      load: (ids) => db.select().from(service).where(inArray(service.id, ids)),
    }),

  getBySlug: (slug: string) =>
    db.query.service.findFirst({ where: and(eq(service.slug, slug), eq(service.active, true)) }),

  async save(id: string | null, values: ServiceInput) {
    const rows = await (
      id
        ? db.update(service).set(values).where(eq(service.id, id)).returning()
        : db.insert(service).values(values).returning()
    ).catch((error) => {
      if (isUniqueViolation(error)) throw new AppError("That web address is already used. Choose another one.", 409);
      throw error;
    });
    if (!rows[0]) throw notFound("Service");
    return rows[0];
  },

  async remove(id: string) {
    const [row] = await db.delete(service).where(eq(service.id, id)).returning({ id: service.id });
    if (!row) throw notFound("Service");
    return row;
  },
};
