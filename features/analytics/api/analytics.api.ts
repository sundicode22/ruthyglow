import type { AnalyticsService } from "../server/service";
import { type Answer, http } from "@/lib/http";
import type { ListQuery, Page } from "@/lib/list";

export type Overview = Answer<typeof AnalyticsService.overview>;
export type Visits = Answer<typeof AnalyticsService.visits>;

export type VisitedPage = { path: string; views: number; visitors: number };

export const analyticsApi = {
  // keepalive lets the visit be recorded even when the person leaves right away. Only axios' fetch adapter can do that.
  track: (visit: { path: string; referrer: string | null }) => http.post<{ ok: boolean }>("/track", visit, { adapter: "fetch", fetchOptions: { keepalive: true } }),
  overview: (days: number) => http.get<Overview>("/admin/overview", { params: { days } }),
  pages: (days: number, params: Partial<ListQuery>) => http.get<Page<VisitedPage>>("/admin/visits/pages", { params: { ...params, days } }),
  visits: (days: number) => http.get<Visits>("/admin/visits", { params: { days } }),
};
