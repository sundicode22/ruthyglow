import { Elysia, t } from "elysia";
import { z } from "zod";
import { listQuery } from "@/lib/list";
import { guard } from "@/server/lib/guard";
import { clientIp, rateLimit } from "@/server/lib/rate-limit";
import { AnalyticsService } from "./service";

const range = t.Object({ days: t.Numeric({ minimum: 1, maximum: 365, default: 30 }) });

export const analyticsController = new Elysia()
  .use(guard)
  .post(
    "/track",
    async ({ body, request, headers }) => {
      const ip = clientIp(request);
      await rateLimit(`track:${ip}`, 120, 60_000);
      await AnalyticsService.track(body, headers["user-agent"] ?? "", ip, headers.host ?? "");
      return { ok: true };
    },
    {
      body: t.Object({
        path: t.String({ pattern: "^/", maxLength: 500 }),
        referrer: t.Nullable(t.String({ maxLength: 1000 })),
      }),
    },
  )
  .get("/admin/overview", ({ query }) => AnalyticsService.overview(query.days), { admin: true, query: range })
  .get("/admin/visits", ({ query }) => AnalyticsService.visits(query.days), { admin: true, query: range })
  .get("/admin/visits/pages", ({ query: { days, ...query } }) => AnalyticsService.visitedPages(days, query), { admin: true, query: listQuery.extend({ days: z.coerce.number().int().min(1).max(365).default(30) }) });
