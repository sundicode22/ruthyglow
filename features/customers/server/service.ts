import { sql, type SQL } from "drizzle-orm";
import type { ListQuery, Page } from "@/lib/list";
import { db } from "@/server/db";

export type Customer = {
  phone: string;
  name: string;
  email: string | null;
  orders: number;
  bookings: number;
  spent: number;
  hasAccount: boolean;
  lastSeen: string;
};

const SORTS: Record<string, SQL> = { name: sql`lower(name)`, orders: sql`orders`, bookings: sql`bookings`, spent: sql`spent`, lastSeen: sql`"lastSeen"` };

export const CustomerService = {
  /** Guests and account holders together, matched by phone number. */
  async list(query: ListQuery): Promise<Page<Customer>> {
    const column = query.sort && Object.hasOwn(SORTS, query.sort) ? SORTS[query.sort] : null;
    const order = column ? sql`${column} ${query.dir === "desc" ? sql`desc` : sql`asc`} nulls last` : sql`"lastSeen" desc`;
    const people = sql`
      with activity as (
        select regexp_replace(phone, '[^0-9]', '', 'g') as key, phone, name, email, user_id, created_at,
          1 as orders, 0 as bookings, amount_paid as spent from "order" where status <> 'cancelled'
        union all
        select regexp_replace(phone, '[^0-9]', '', 'g'), phone, name, email, user_id, created_at,
          0, 1, case when status = 'completed' then price else 0 end from booking where status <> 'cancelled'),
      people as (
        select key, (array_agg(phone order by created_at desc))[1] as phone,
          (array_agg(name order by created_at desc))[1] as name,
          (array_agg(email order by created_at desc) filter (where email is not null))[1] as email,
          sum(orders)::int as orders, sum(bookings)::int as bookings, sum(spent)::int as spent,
          bool_or(user_id is not null) as "hasAccount", max(created_at) as "lastSeen"
        from activity group by key)`;
    const digits = query.q.replace(/\D/g, "");
    const found = query.q.split(/\s+/).filter(Boolean).slice(0, 8).map((word) => { const like = `%${word.replace(/[\\%_]/g, "\\$&")}%`; return sql`(name ilike ${like} or email ilike ${like} or phone ilike ${like})`; });
    const where = found.length ? sql`where (${sql.join(found, sql` and `)})${digits.length >= 4 ? sql` or key like ${`%${digits}%`}` : sql``}` : sql``;
    const [{ total }] = (await db.execute<{ total: number }>(sql`${people} select count(*)::int as total from people ${where}`)).rows;
    const pages = Math.max(1, Math.ceil(total / query.limit));
    const page = Math.min(query.page, pages);
    const { rows } = await db.execute<Customer>(sql`${people} select phone, name, email, orders, bookings, spent, "hasAccount", "lastSeen" from people ${where} order by ${order}, key limit ${query.limit} offset ${(page - 1) * query.limit}`);
    return { items: rows, total, page, pages };
  },
};
