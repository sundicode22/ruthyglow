import { http } from "@/lib/http";
import type { AdminReview, ReviewInput, ReviewStatus } from "../types";
import type { ReviewList } from "../schemas";
import type { Page } from "@/lib/list";

export const reviewsApi = {
  send: (body: ReviewInput) => http.post<{ id: string }>("/reviews", body),
  adminList: (params: Partial<ReviewList>) => http.get<Page<AdminReview>>("/admin/reviews", { params }),
  setStatus: (id: string, status: ReviewStatus) => http.patch<unknown>(`/admin/reviews/${id}`, { status }),
  remove: (id: string) => http.delete<{ id: string }>(`/admin/reviews/${id}`),
};
