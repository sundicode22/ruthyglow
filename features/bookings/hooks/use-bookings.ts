"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAction } from "@/hooks/use-action";
import { queryKeys } from "@/lib/query-keys";
import { bookingsApi } from "../api/bookings.api";
import type { AdminBooking, BookingUpdate } from "../types";
import type { BookingList } from "../schemas";
import type { ListQuery } from "@/lib/list";

export const useBookingCalendar = () => useQuery({ queryKey: queryKeys.bookingCalendar, queryFn: bookingsApi.calendar });
/** Free times on a day. Waits until a service and a day are chosen, and is always read fresh. */
export const useSlots = (serviceId: string, date: string | undefined) =>
  useQuery({ queryKey: [...queryKeys.slots, serviceId, date], queryFn: () => bookingsApi.slots(serviceId, date!), enabled: Boolean(serviceId && date), staleTime: 0 });

export function usePlaceBooking() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: bookingsApi.place,
    // Usually the time was just taken: show fresh times.
    onError: () => client.invalidateQueries({ queryKey: queryKeys.slots }),
  });
}

export const useBooking = (ref: string, token?: string) =>
  useQuery({
    queryKey: queryKeys.booking(ref, token),
    queryFn: () => bookingsApi.get(ref, token),
    // Keep checking while a mobile money payment is being confirmed.
    refetchInterval: (q) => (q.state.data?.payments.some((p) => p.status === "pending") ? 13_000 : false),
  });
export const usePayBooking = (ref: string, token?: string) => useMutation({ mutationFn: () => bookingsApi.pay(ref, token), onSuccess: ({ link }) => window.location.assign(link) });
export function useCancelBooking(ref: string, token?: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: () => bookingsApi.cancel(ref, token), onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.booking(ref, token) }) });
}

export const useMyBookings = (params: Partial<ListQuery>) => useQuery({ queryKey: [...queryKeys.myBookings, params], queryFn: () => bookingsApi.mine(params), placeholderData: keepPreviousData });

export const useAdminBookings = (params: Partial<BookingList>) =>
  useQuery({ queryKey: [...queryKeys.adminBookings, params], queryFn: () => bookingsApi.adminList(params), placeholderData: keepPreviousData, refetchInterval: 60_000 });
/** One booking. It starts with what the list already knows. */
export const useAdminBooking = (row: AdminBooking) => useQuery({ queryKey: [...queryKeys.adminBookings, "one", row.id], queryFn: () => bookingsApi.adminGet(row.id), placeholderData: row });
export const useUpdateBooking = () =>
  useAction(({ id, ...change }: BookingUpdate & { id: string }) => bookingsApi.update(id, change), [queryKeys.adminBookings, queryKeys.overview], "Booking updated");
export const useCloseDay = () => useAction(bookingsApi.closeDay, [queryKeys.bookingCalendar], "Day closed");
export const useOpenDay = () => useAction(bookingsApi.openDay, [queryKeys.bookingCalendar], "Day open again");
