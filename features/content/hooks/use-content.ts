"use client";

import { useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { contentApi } from "../api/content.api";
import type { ContentKey } from "../registry";

export const useAdminContent = () => useQuery({ queryKey: queryKeys.adminContent, queryFn: contentApi.all });
export const useSaveContent = (key: ContentKey) => useAction((value: Record<string, unknown>) => contentApi.save(key, value), [queryKeys.adminContent], "Saved. The site is up to date");
export const useResetContent = (key: ContentKey) => useAction((_: void) => contentApi.reset(key), [queryKeys.adminContent], "Original text is back");
