import { http } from "@/lib/http";
import type { ContentKey, ContentMap } from "../registry";

export const contentApi = {
  all: () => http.get<ContentMap>("/admin/content"),
  save: (key: ContentKey, value: Record<string, unknown>) => http.put<Record<string, unknown>>(`/admin/content/${key}`, { value }),
  reset: (key: ContentKey) => http.delete<{ key: string }>(`/admin/content/${key}`),
};
