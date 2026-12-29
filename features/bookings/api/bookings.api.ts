import { http } from "@/lib/http";
import type { AdminBooking, BookingCalendar, BookingDetail, BookingInput, BookingUpdate, ClosedDateInput, MyBooking, PlacedBooking, Slots, UpdatedBooking } from "../types";
import type { BookingList } from "../schemas";
import type { ListQuery, Page } from "@/lib/list";

const view = (ref: string) => `/bookings/view/${encodeURIComponent(ref)}`;

export const bookingsApi = {
  calendar: () => http.get<BookingCalendar>("/bookings/calendar"),
  slots: (serviceId: string, date: string) => http.get<Slots>("/bookings/slots", { params: { serviceId, date } }),
  place: (body: BookingInput) => http.post<PlacedBooking>("/bookings", body),
  get: (ref: string, token?: string) => http.get<BookingDetail>(view(ref), { params: { t: token } }),
  cancel: (ref: string, token?: string) => http.post<Pick<BookingDetail, "status">>(`${view(ref)}/cancel`, {}, { params: { t: token } }),
  pay: (ref: string, token?: string) => http.post<{ link: string }>(`${view(ref)}/pay`, {}, { params: { t: token } }),
  mine: (params: Partial<ListQuery>) => http.get<Page<MyBooking>>("/bookings/mine", { params }),
  adminList: (params: Partial<BookingList>) => http.get<Page<AdminBooking>>("/admin/bookings", { params }),
  adminGet: (id: string) => http.get<AdminBooking>(`/admin/bookings/${id}`),
  update: (id: string, change: BookingUpdate) => http.patch<UpdatedBooking>(`/admin/bookings/${id}`, change),
  closeDay: (body: ClosedDateInput) => http.post<unknown>("/admin/closed-dates", body),
  openDay: (date: string) => http.delete<unknown>(`/admin/closed-dates/${date}`),
};
