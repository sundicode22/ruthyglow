import { http, type Json } from "@/lib/http";
import type { ListQuery, Page } from "@/lib/list";
import type { Customer as CustomerRecord } from "../server/service";

export type Customer = Json<CustomerRecord>;

export const customersApi = { adminList: (params: Partial<ListQuery>) => http.get<Page<Customer>>("/admin/customers", { params }) };
