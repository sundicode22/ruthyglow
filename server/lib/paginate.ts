import { and, asc, desc, ilike, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { UTC_OFFSET } from "@/lib/constants";
import type { ListQuery, Page } from "@/lib/list";
import { db } from "@/server/db";

type Sortable = AnyPgColumn | SQL;

/** `%` and `_` mean "anything" in a search, so typed ones are escaped. */
const pattern = (word: string) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;

/** Every word has to appear in at least one of the places. A function can look in another table. */
export function search(q: string, ...places: (AnyPgColumn | ((like: string) => SQL))[]) {
  const words = q.split(/\s+/).filter(Boolean).slice(0, 8);
  return and(...words.map((word) => or(...places.map((place) => (typeof place === "function" ? place(pattern(word)) : ilike(place, pattern(word)))))));
}

/** Days are studio days. `to` is included. */
export const between = (column: AnyPgColumn, from?: string, to?: string) =>
  and(
    from ? sql`${column} >= ${`${from}T00:00:00${UTC_OFFSET}`}::timestamptz` : undefined,
    to ? sql`${column} < ${`${to}T00:00:00${UTC_OFFSET}`}::timestamptz + interval '1 day'` : undefined,
  );

type Options<Row> = {
  table: PgTable & { id: AnyPgColumn };
  query: ListQuery;
  where?: SQL;
  /** The columns people may sort by. Anything else falls back to the usual order. */
  sorts?: Record<string, Sortable>;
  usual: SQL[];
  load: (ids: string[]) => Promise<Row[]>;
};

/** Finds the ids of one page in the database, then loads only those rows. */
export async function paginate<Row extends { id: string }>({ table, query, where, sorts = {}, usual, load }: Options<Row>): Promise<Page<Row>> {
  const total = await db.$count(table, where);
  const pages = Math.max(1, Math.ceil(total / query.limit));
  const page = Math.min(query.page, pages);
  if (!total) return { items: [], total, page, pages };
  const chosen = query.sort && Object.hasOwn(sorts, query.sort) ? sorts[query.sort] : undefined;
  const order = chosen ? [query.dir === "desc" ? sql`${desc(chosen)} nulls last` : sql`${asc(chosen)} nulls last`] : usual;
  // The id comes last, so rows that are equal never move between pages.
  const ids = (await db.select({ id: table.id }).from(table).where(where).orderBy(...order, asc(table.id)).limit(query.limit).offset((page - 1) * query.limit)).map((r) => String(r.id));
  const rows = new Map((await load(ids)).map((row) => [row.id, row]));
  return { items: ids.flatMap((id) => rows.get(id) ?? []), total, page, pages };
}
