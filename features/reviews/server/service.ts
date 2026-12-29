import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { notFound } from "@/server/lib/errors";
import { paginate, search } from "@/server/lib/paginate";
import type { ReviewList } from "../schemas";
import { one } from "@/server/lib/one";
import type { ReviewInput, ReviewStatus } from "../types";

const { product, review } = schema;

export const ReviewService = {
  /** For the public pages: the newest ones, of one product when asked. */
  approved: ({ productId, limit }: { productId?: string; limit: number }) =>
    db.query.review.findMany({
      where: and(eq(review.status, "approved"), productId ? eq(review.productId, productId) : undefined),
      orderBy: [asc(review.isSample), desc(review.createdAt)],
      limit,
    }),
  listAll: (query: ReviewList) =>
    paginate({
      table: review,
      query,
      where: and(
        query.tab && eq(review.status, query.tab),
        query.rating ? eq(review.rating, query.rating) : undefined,
        search(query.q, review.name, review.body, (like) => sql`exists (select 1 from product p where p.id = ${review.productId} and p.name ilike ${like})`),
      ),
      sorts: { name: review.name, rating: review.rating, status: review.status },
      usual: [desc(review.createdAt)],
      load: (ids) => db.query.review.findMany({ where: inArray(review.id, ids), with: { product: { columns: { name: true } } } }),
    }),
  async add(values: ReviewInput) {
    if (values.productId) {
      const exists = await db.query.product.findFirst({ where: eq(product.id, values.productId) });
      if (!exists) throw notFound("Product");
    }
    // Always starts as "pending": an admin approves it first.
    const [row] = await db.insert(review).values(values).returning({ id: review.id });
    return row;
  },
  setStatus: async (id: string, status: ReviewStatus) =>
    one(await db.update(review).set({ status }).where(eq(review.id, id)).returning(), "Review"),
  remove: async (id: string) =>
    one(await db.delete(review).where(eq(review.id, id)).returning({ id: review.id }), "Review"),
};
