import { http } from "@/lib/http";
import type { AdminOrder, MyOrder, OrderDetail, OrderInput, OrderUpdate, PlacedOrder, UpdatedOrder } from "../types";
import type { OrderList } from "../schemas";
import type { ListQuery, Page } from "@/lib/list";

const view = (ref: string) => `/orders/view/${encodeURIComponent(ref)}`;

export const ordersApi = {
  place: (body: OrderInput) => http.post<PlacedOrder>("/orders", body),
  get: (ref: string, token?: string) => http.get<OrderDetail>(view(ref), { params: { t: token } }),
  pay: (ref: string, token?: string) => http.post<{ link: string }>(`${view(ref)}/pay`, {}, { params: { t: token } }),
  mine: (params: Partial<ListQuery>) => http.get<Page<MyOrder>>("/orders/mine", { params }),
  adminList: (params: Partial<OrderList>) => http.get<Page<AdminOrder>>("/admin/orders", { params }),
  adminGet: (id: string) => http.get<AdminOrder>(`/admin/orders/${id}`),
  update: (id: string, change: OrderUpdate) => http.patch<UpdatedOrder>(`/admin/orders/${id}`, change),
};
