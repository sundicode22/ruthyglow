"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import type { ListQuery } from "@/lib/list";
import { queryKeys } from "@/lib/query-keys";
import { catalogApi } from "../api/catalog.api";
import type { CategoryInput } from "../types";

const touched = [queryKeys.categories, queryKeys.adminProducts, queryKeys.products];

/** All of them, for choices. */
export const useCategories = () => useQuery({ queryKey: queryKeys.categories, queryFn: catalogApi.categories });
export const useAdminCategories = (params: Partial<ListQuery>) =>
  useQuery({ queryKey: [...queryKeys.categories, "list", params], queryFn: () => catalogApi.adminCategories(params), placeholderData: keepPreviousData });
/** Without an id, a new collection is added. */
export const useSaveCategory = (id: string | null) => useAction((body: CategoryInput) => catalogApi.saveCategory(id, body), touched, "Collection saved");
export const useDeleteCategory = () => useAction(catalogApi.deleteCategory, touched, "Collection deleted");
