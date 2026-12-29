"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { ordersApi } from "../api/orders.api";
import type { AdminOrder, OrderUpdate } from "../types";
import type { OrderList } from "../schemas";
import type { ListQuery } from "@/lib/list";

export function usePlaceOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.place,
    // Usually something just sold out: show fresh stock.
    onError: () => client.invalidateQueries({ queryKey: queryKeys.products }),
  });
}

export const useOrder = (ref: string, token?: string) =>
  useQuery({
    queryKey: queryKeys.order(ref, token),
    queryFn: () => ordersApi.get(ref, token),
    // Keep checking while a mobile money payment is being confirmed.
    refetchInterval: (q) => (q.state.data?.payments.some((p) => p.status === "pending") ? 13_000 : false),
  });
export const usePayOrder = (ref: string, token?: string) => useMutation({ mutationFn: () => ordersApi.pay(ref, token), onSuccess: ({ link }) => window.location.assign(link) });

export const useMyOrders = (params: Partial<ListQuery>) => useQuery({ queryKey: [...queryKeys.myOrders, params], queryFn: () => ordersApi.mine(params), placeholderData: keepPreviousData });

export const useAdminOrders = (params: Partial<OrderList>) =>
  useQuery({ queryKey: [...queryKeys.adminOrders, params], queryFn: () => ordersApi.adminList(params), placeholderData: keepPreviousData, refetchInterval: 60_000 });
/** One order. It starts with what the list already knows. */
export const useAdminOrder = (row: AdminOrder) => useQuery({ queryKey: [...queryKeys.adminOrders, "one", row.id], queryFn: () => ordersApi.adminGet(row.id), placeholderData: row });
export const useUpdateOrder = (id: string) =>
  useAction((change: OrderUpdate) => ordersApi.update(id, change), [queryKeys.adminOrders, queryKeys.overview, queryKeys.adminProducts], "Order updated");
