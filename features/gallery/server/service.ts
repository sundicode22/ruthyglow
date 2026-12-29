import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { paginate, search } from "@/server/lib/paginate";
import type { GalleryList } from "../schemas";
import { one } from "@/server/lib/one";
import type { GalleryInput } from "../types";

const { galleryItem } = schema;

export const GalleryService = {
  /** One page of photos, for the gallery or, with hidden ones, for the dashboard. */
  page: (query: GalleryList, { includeHidden = false } = {}) =>
    paginate({
      table: galleryItem,
      query,
      where: and(
        includeHidden ? undefined : eq(galleryItem.active, true),
        query.tab && eq(galleryItem.active, query.tab === "visible"),
        query.tag ? eq(galleryItem.tag, query.tag) : undefined,
        search(query.q, galleryItem.title, galleryItem.caption, galleryItem.tag),
      ),
      usual: [asc(galleryItem.sortOrder), desc(galleryItem.createdAt)],
      load: (ids) => db.select().from(galleryItem).where(inArray(galleryItem.id, ids)),
    }),
  async tags({ includeHidden = false } = {}) {
    const rows = await db.selectDistinct({ tag: galleryItem.tag }).from(galleryItem).where(includeHidden ? undefined : eq(galleryItem.active, true)).orderBy(asc(galleryItem.tag)).limit(50);
    return rows.map((r) => r.tag);
  },
  async save(id: string | null, values: GalleryInput) {
    return one(
      id
        ? await db.update(galleryItem).set(values).where(eq(galleryItem.id, id)).returning()
        : await db.insert(galleryItem).values(values).returning(),
      "Photo",
    );
  },
  remove: async (id: string) =>
    one(await db.delete(galleryItem).where(eq(galleryItem.id, id)).returning({ id: galleryItem.id }), "Photo"),
};
