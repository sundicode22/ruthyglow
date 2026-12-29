"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { reviewsApi } from "../api/reviews.api";
import type { ReviewStatus } from "../types";
import type { ReviewList } from "../schemas";

export const useSendReview = () => useMutation({ mutationFn: reviewsApi.send });
export const useAdminReviews = (params: Partial<ReviewList>) =>
  useQuery({ queryKey: [...queryKeys.adminReviews, params], queryFn: () => reviewsApi.adminList(params), placeholderData: keepPreviousData });
export const useSetReviewStatus = () => useAction(({ id, status }: { id: string; status: ReviewStatus }) => reviewsApi.setStatus(id, status), [queryKeys.adminReviews], "Review updated");
export const useDeleteReview = () => useAction(reviewsApi.remove, [queryKeys.adminReviews], "Review deleted");
