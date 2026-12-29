import { http } from "@/lib/http";
import type { SavedService, ServiceInput, ServiceItem } from "../types";
import type { ServiceList } from "../schemas";
import type { Page } from "@/lib/list";

export const servicesApi = {
  list: (params: Partial<ServiceList>) => http.get<Page<ServiceItem>>("/services", { params }),
  adminList: (params: Partial<ServiceList>) => http.get<Page<ServiceItem>>("/admin/services", { params }),
  save: (id: string | null, body: ServiceInput) => (id ? http.put<SavedService>(`/admin/services/${id}`, body) : http.post<SavedService>("/admin/services", body)),
  remove: (id: string) => http.delete<{ id: string }>(`/admin/services/${id}`),
};
