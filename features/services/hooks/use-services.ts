"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { servicesApi } from "../api/services.api";
import type { ServiceInput } from "../types";
import type { ServiceList } from "../schemas";

/** One page of what the studio offers. Waits while `enabled` is false. */
export const useServices = (params: Partial<ServiceList>, { enabled = true } = {}) =>
  useQuery({ queryKey: [...queryKeys.services, params], queryFn: () => servicesApi.list(params), placeholderData: keepPreviousData, enabled });
export const useAdminServices = (params: Partial<ServiceList>) =>
  useQuery({ queryKey: [...queryKeys.adminServices, params], queryFn: () => servicesApi.adminList(params), placeholderData: keepPreviousData });
/** Without an id, a new service is added. */
export const useSaveService = (id: string | null) => useAction((body: ServiceInput) => servicesApi.save(id, body), [queryKeys.adminServices], "Service saved");
export const useDeleteService = () => useAction(servicesApi.remove, [queryKeys.adminServices], "Service deleted");
