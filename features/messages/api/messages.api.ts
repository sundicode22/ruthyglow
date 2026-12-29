import { http } from "@/lib/http";
import type { ContactMessage, MessageInput, Subscriber } from "../types";
import type { MessageList } from "../schemas";
import type { ListQuery, Page } from "@/lib/list";

export const messagesApi = {
  send: (body: MessageInput) => http.post<{ ok: boolean }>("/messages", body),
  subscribe: (email: string) => http.post<{ ok: boolean }>("/newsletter", { email }),
  adminList: (params: Partial<MessageList>) => http.get<Page<ContactMessage>>("/admin/messages", { params }),
  remove: (id: string) => http.delete<{ id: string }>(`/admin/messages/${id}`),
  setHandled: (id: string, handled: boolean) => http.patch<ContactMessage>(`/admin/messages/${id}`, { handled }),
  subscribers: (params: Partial<ListQuery>) => http.get<Page<Subscriber>>("/admin/subscribers", { params }),
  unsubscribe: (id: string) => http.delete<{ id: string }>(`/admin/subscribers/${id}`),
};
