import { and, asc, count, desc, eq, inArray, isNotNull, notInArray, sql } from "drizzle-orm";
import { db, schema } from "@/server/db";
import { AppError, isUniqueViolation, notFound } from "@/server/lib/errors";
import type { ListQuery } from "@/lib/list";
import { paginate, search } from "@/server/lib/paginate";
import type { ProductList } from "../schemas";
import type { CategoryInput, ProductInput } from "./model";

const { product, productVariant, category } = schema;
const withDetails = {
  category: true,
  variants: { orderBy: asc(productVariant.sortOrder) },
} as const;

const slugTaken = (error: unknown): never => {
  if (isUniqueViolation(error)) throw new AppError("That web address is already used. Choose another one.", 409);
  throw error;
};

const stockOf = sql<number>`(select coalesce(sum(v.stock), 0) from product_variant v where v.product_id = ${product.id})`;
const productsIn = sql<number>`(select count(*)::int from product p where p.category_id = ${category.id} and p.active)`;

export const CatalogService = {
  listProducts: (options: { includeHidden?: boolean } = {}) =>
    db.query.product.findMany({
      where: options.includeHidden ? undefined : eq(product.active, true),
      with: withDetails,
      orderBy: [desc(product.featured), desc(product.createdAt), asc(product.name)],
    }),

  /** One page of products, for the shop or, with hidden ones, for the dashboard. */
  products: (query: ProductList, { includeHidden = false } = {}) =>
    paginate({
      table: product,
      query,
      where: and(
        includeHidden ? undefined : eq(product.active, true),
        query.tab === "hidden" ? eq(product.active, false) : undefined,
        query.tab === "ready" ? eq(product.isPreorder, false) : undefined,
        query.tab === "preorder" ? eq(product.isPreorder, true) : undefined,
        query.tab === "out" ? eq(stockOf, 0) : undefined,
        query.category ? eq(product.categoryId, query.category) : undefined,
        query.shape ? eq(product.shape, query.shape) : undefined,
        query.length ? eq(product.length, query.length) : undefined,
        query.finish ? eq(product.finish, query.finish) : undefined,
        search(query.q, product.name, product.tagline, product.description, product.shape, product.length, product.finish,
          (like) => sql`exists (select 1 from category c where c.id = ${product.categoryId} and c.name ilike ${like})`,
          (like) => sql`(${product.isPreorder} and 'pre-order preorder' ilike ${like})`),
      ),
      sorts: { name: product.name, price: product.price, stock: stockOf, isPreorder: product.isPreorder, active: product.active },
      usual: [desc(product.featured), desc(product.createdAt), asc(product.name)],
      load: (ids) => db.query.product.findMany({ where: inArray(product.id, ids), with: withDetails }),
    }),

  /** The products behind some sizes, for the cart. */
  byVariants: async (variantIds: string[]) => {
    const rows = await db.selectDistinct({ id: productVariant.productId }).from(productVariant).where(inArray(productVariant.id, variantIds));
    if (!rows.length) return [];
    return db.query.product.findMany({ where: and(eq(product.active, true), inArray(product.id, rows.map((r) => r.id))), with: withDetails });
  },

  /** The choices for the shop's filters. */
  async facets() {
    const pick = async (column: typeof product.shape | typeof product.length | typeof product.finish) =>
      (await db.selectDistinct({ value: column }).from(product).where(and(eq(product.active, true), isNotNull(column))).orderBy(asc(column)).limit(50)).flatMap((r) => r.value ?? []);
    const [shape, length, finish] = await Promise.all([pick(product.shape), pick(product.length), pick(product.finish)]);
    return { shape, length, finish };
  },

  getBySlug: (slug: string) =>
    db.query.product.findFirst({
      where: and(eq(product.slug, slug), eq(product.active, true)),
      with: withDetails,
    }),

  async saveProduct(id: string | null, { variants, ...values }: ProductInput) {
    if (values.isPreorder && !values.preorderShipDate) {
      throw new AppError("Add the expected ship date for a pre-order product");
    }
    if (new Set(variants.map((v) => v.size)).size !== variants.length) {
      throw new AppError("Each size can only be listed once");
    }
    if (!values.isPreorder) Object.assign(values, { preorderShipDate: null, depositPercent: 100 });

    return db
      .transaction(async (tx) => {
        const [saved] = id
          ? await tx.update(product).set(values).where(eq(product.id, id)).returning()
          : await tx.insert(product).values(values).returning();
        if (!saved) throw notFound("Product");

        await tx.delete(productVariant).where(
          and(
            eq(productVariant.productId, saved.id),
            notInArray(
              productVariant.size,
              variants.map((v) => v.size),
            ),
          ),
        );
        for (const [sortOrder, v] of variants.entries()) {
          await tx
            .insert(productVariant)
            .values({ ...v, sortOrder, productId: saved.id })
            .onConflictDoUpdate({
              target: [productVariant.productId, productVariant.size],
              set: { stock: v.stock, sortOrder },
            });
        }
        return saved;
      })
      .catch(slugTaken);
  },

  async deleteProduct(id: string) {
    const [row] = await db.delete(product).where(eq(product.id, id)).returning({ id: product.id });
    if (!row) throw notFound("Product");
    return row;
  },

  categories: (query: ListQuery) =>
    paginate({
      table: category,
      query,
      where: search(query.q, category.name, category.description),
      sorts: { name: category.name, products: productsIn, sortOrder: category.sortOrder },
      usual: [asc(category.sortOrder), asc(category.name)],
      load: (ids) => db.select({ id: category.id, slug: category.slug, name: category.name, description: category.description, image: category.image, sortOrder: category.sortOrder, products: productsIn }).from(category).where(inArray(category.id, ids)),
    }),

  /** All of them, for menus and choices. */
  listCategories: () =>
    db
      .select({
        id: category.id,
        slug: category.slug,
        name: category.name,
        description: category.description,
        image: category.image,
        sortOrder: category.sortOrder,
        products: count(product.id),
      })
      .from(category)
      .leftJoin(product, and(eq(product.categoryId, category.id), eq(product.active, true)))
      .groupBy(category.id)
      .orderBy(asc(category.sortOrder)),

  async saveCategory(id: string | null, values: CategoryInput) {
    const rows = await (
      id
        ? db.update(category).set(values).where(eq(category.id, id)).returning()
        : db.insert(category).values(values).returning()
    ).catch(slugTaken);
    if (!rows[0]) throw notFound("Category");
    return rows[0];
  },

  async deleteCategory(id: string) {
    const [row] = await db.delete(category).where(eq(category.id, id)).returning({ id: category.id });
    if (!row) throw notFound("Category");
    return row;
  },
};
