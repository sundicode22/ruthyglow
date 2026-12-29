"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { analyticsApi, type VisitedPage } from "../api/analytics.api";
import type { ListQuery, Page } from "@/lib/list";

export const useTrackVisit = () => useMutation({ mutationFn: analyticsApi.track });
export const useOverview = (days: number) => useQuery({ queryKey: [...queryKeys.overview, days], queryFn: () => analyticsApi.overview(days), placeholderData: keepPreviousData });
export const useVisits = (days: number) => useQuery({ queryKey: [...queryKeys.visits, days], queryFn: () => analyticsApi.visits(days), placeholderData: keepPreviousData });

const withId = (page: Page<VisitedPage>) => ({ ...page, items: page.items.map((p) => ({ ...p, id: p.path })) });
export const useVisitedPages = (days: number, params: Partial<ListQuery>) =>
  useQuery({ queryKey: [...queryKeys.visits, "pages", days, params], queryFn: () => analyticsApi.pages(days, params), select: withId, placeholderData: keepPreviousData });
