"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { catalogApi } from "../api/catalog.api";
import type { ProductList } from "../schemas";
import type { ProductInput } from "../types";

const touched = [queryKeys.adminProducts, queryKeys.products, queryKeys.categories, queryKeys.overview];

/** One page of the shop. Waits while `enabled` is false. */
export const useProducts = (params: Partial<ProductList>, { enabled = true } = {}) =>
  useQuery({ queryKey: [...queryKeys.products, params], queryFn: () => catalogApi.products(params), placeholderData: keepPreviousData, enabled });
export const useCartProducts = (sizes: string[]) =>
  useQuery({ queryKey: [...queryKeys.products, "in-cart", sizes], queryFn: () => catalogApi.inCart(sizes), placeholderData: keepPreviousData, enabled: sizes.length > 0 });
export const useAdminProducts = (params: Partial<ProductList>) =>
  useQuery({ queryKey: [...queryKeys.adminProducts, params], queryFn: () => catalogApi.adminProducts(params), placeholderData: keepPreviousData });
/** Without an id, a new product is added. */
export const useSaveProduct = (id: string | null) => useAction((body: ProductInput) => catalogApi.saveProduct(id, body), touched, "Product saved");
export const useDeleteProduct = () => useAction(catalogApi.deleteProduct, touched, "Product deleted");
