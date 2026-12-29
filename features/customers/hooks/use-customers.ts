"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListQuery, Page } from "@/lib/list";
import { queryKeys } from "@/lib/query-keys";
import { type Customer, customersApi } from "../api/customers.api";

export type CustomerRow = Customer & { id: string };
// The table needs an id, and people are told apart by phone number.
const withId = (page: Page<Customer>): Page<CustomerRow> => ({ ...page, items: page.items.map((c) => ({ ...c, id: c.phone })) });

export const useAdminCustomers = (params: Partial<ListQuery>) =>
  useQuery({ queryKey: [...queryKeys.adminCustomers, params], queryFn: () => customersApi.adminList(params), select: withId, placeholderData: keepPreviousData });
