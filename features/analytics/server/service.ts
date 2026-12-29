import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { TIMEZONE } from "@/lib/constants";
import type { ListQuery, Page } from "@/lib/list";
import { db, schema } from "@/server/db";
import { BookingService } from "@/features/bookings/server/service";

const { pageView } = schema;
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp/i;
const today = () => new Date().toISOString().slice(0, 10);

const deviceOf = (ua: string) =>
  /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";

const rows = async <T extends Record<string, unknown>>(query: ReturnType<typeof sql>) =>
  (await db.execute<T>(query)).rows;

/** Start of the day `days - 1` days ago, studio time. */
const since = (days: number) =>
  sql`((date_trunc('day', now() at time zone ${TIMEZONE}) - make_interval(days => ${days - 1})) at time zone ${TIMEZONE})`;

export const AnalyticsService = {
  async track(input: { path: string; referrer: string | null }, ua: string, ip: string, ownHost: string) {
    if (!ua || BOTS.test(ua) || /^\/(admin|api)(\/|$)/.test(input.path)) return;
    let referrer: string | null = null;
    try {
      const host = input.referrer ? new URL(input.referrer).hostname.replace(/^www\./, "") : null;
      if (host && host !== ownHost.split(":")[0].replace(/^www\./, "")) referrer = host.slice(0, 120);
    } catch {
      // Not a URL: leave it out.
    }
    await db.insert(pageView).values({
      path: input.path.split(/[?#]/)[0].slice(0, 200),
      referrer,
      device: deviceOf(ua),
      visitor: createHash("sha256")
        .update(`${today()}|${ip}|${ua}|${process.env.BETTER_AUTH_SECRET}`)
        .digest("hex")
        .slice(0, 24),
    });
  },

  async visits(days: number) {
    const from = since(days);
    const [daily, referrers, devices, totals] = await Promise.all([
      rows<{ day: string; views: number; visitors: number }>(sql`
        with days as (
          select generate_series(
            date_trunc('day', now() at time zone ${TIMEZONE}) - make_interval(days => ${days - 1}),
            date_trunc('day', now() at time zone ${TIMEZONE}), interval '1 day') as d)
        select to_char(d, 'YYYY-MM-DD') as day, count(v.id)::int as views, count(distinct v.visitor)::int as visitors
        from days left join page_view v
          on v.created_at >= (d at time zone ${TIMEZONE}) and v.created_at < ((d + interval '1 day') at time zone ${TIMEZONE})
        group by d order by d`),
      rows<{ referrer: string; views: number }>(sql`
        select coalesce(referrer, 'Direct') as referrer, count(*)::int as views
        from page_view where created_at >= ${from} group by 1 order by views desc limit 10`),
      rows<{ device: string; views: number }>(sql`
        select device, count(*)::int as views from page_view where created_at >= ${from} group by 1 order by views desc`),
      rows<{ views: number; visitors: number }>(sql`
        select count(*)::int as views, count(distinct visitor)::int as visitors from page_view where created_at >= ${from}`),
    ]);
    return { days, daily, referrers, devices, totals: totals[0] };
  },

  /** Visits per page, one page of the list at a time. */
  async visitedPages(days: number, query: ListQuery): Promise<Page<{ path: string; views: number; visitors: number }>> {
    const order = { path: sql`path`, views: sql`views`, visitors: sql`visitors` }[query.sort ?? ""];
    const from = sql`(select path, count(*)::int as views, count(distinct visitor)::int as visitors from page_view
      where created_at >= ${since(days)} and path ilike ${`%${query.q.replace(/[\\%_]/g, "\\$&")}%`} group by path) p`;
    const [{ total }] = await rows<{ total: number }>(sql`select count(*)::int as total from ${from}`);
    const pages = Math.max(1, Math.ceil(total / query.limit));
    const page = Math.min(query.page, pages);
    const items = await rows<{ path: string; views: number; visitors: number }>(sql`
      select path, views, visitors from ${from} order by ${order ? sql`${order} ${query.dir === "desc" ? sql`desc` : sql`asc`}` : sql`views desc`}, path
      limit ${query.limit} offset ${(page - 1) * query.limit}`);
    return { items, total, page, pages };
  },

  async overview(days: number) {
    const from = since(days);
    const [sales, today, daily, lowStock, visits, upcoming] = await Promise.all([
      rows<{ orders: number; ordered: number; collected: number; pending: number; preorders: number }>(sql`
        select count(*)::int as orders, coalesce(sum(total), 0)::int as ordered,
          coalesce(sum(amount_paid), 0)::int as collected,
          (count(*) filter (where status = 'pending'))::int as pending,
          (count(*) filter (where has_preorder))::int as preorders
        from "order" where status <> 'cancelled' and created_at >= ${from}`),
      rows<{ toConfirm: number; bookings: number }>(sql`
        select (count(*) filter (where status = 'pending' and starts_at >= now()))::int as "toConfirm",
          (count(*) filter (where status <> 'cancelled' and created_at >= ${from}))::int as bookings
        from booking`),
      rows<{ day: string; orders: number; ordered: number }>(sql`
        with days as (
          select generate_series(
            date_trunc('day', now() at time zone ${TIMEZONE}) - make_interval(days => ${days - 1}),
            date_trunc('day', now() at time zone ${TIMEZONE}), interval '1 day') as d)
        select to_char(d, 'YYYY-MM-DD') as day, count(o.id)::int as orders, coalesce(sum(o.total), 0)::int as ordered
        from days left join "order" o
          on o.status <> 'cancelled' and o.created_at >= (d at time zone ${TIMEZONE})
          and o.created_at < ((d + interval '1 day') at time zone ${TIMEZONE})
        group by d order by d`),
      rows<{ id: string; name: string; size: string; stock: number }>(sql`
        select v.id, p.name, v.size, v.stock from product_variant v join product p on p.id = v.product_id
        where p.active and v.stock <= 2 order by v.stock, p.name limit 8`),
      this.visits(days),
      BookingService.upcoming(),
    ]);
    return {
      sales: sales[0],
      bookings: today[0],
      daily: daily.map((d, i) => ({ ...d, views: visits.daily[i]?.views ?? 0 })),
      visits: visits.totals,
      lowStock,
      upcoming,
    };
  },
};
