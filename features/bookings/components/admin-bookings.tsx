"use client";

import { WhatsappIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { BOOKING_STATUSES, PAYMENT_STATUSES, type BookingStatus, type PaymentStatus } from "@/lib/constants";
import { formatDate, formatDateTime, formatLongDate, formatPrice, formatTime, humanize } from "@/lib/format";
import { hasBookingReceipt } from "@/features/payments/receipt";
import { whatsappLink } from "@/lib/whatsapp";
import { StatusSelect } from "@/components/admin/bits";
import { DataTable, type Column } from "@/components/admin/data-table";
import { Panel } from "@/components/admin/charts";
import { AdminPage } from "@/components/admin/page";
import { useAdminBooking, useAdminBookings, useBookingCalendar, useCloseDay, useOpenDay, useUpdateBooking } from "../hooks/use-bookings";
import type { AdminBooking } from "../types";
import { DateField, InputField } from "@/components/shared/form-fields";
import { useZodForm } from "@/hooks/use-zod-form";
import { closedDateBody } from "../schemas";
import { useTable } from "@/hooks/use-table";
import { Choice } from "@/components/shared/choice";
import { DateRangeInput } from "@/components/shared/date-input";

const columns: Column<AdminBooking>[] = [
  { accessorKey: "startsAt", header: "When", cell: ({ row }) => formatDateTime(row.original.startsAt) },
  { accessorKey: "name", header: "Client", cell: ({ row }) => <><span className="block">{row.original.name}</span><span className="text-xs text-muted-foreground">{row.original.phone}</span></> },
  { accessorKey: "serviceName", header: "Service" },
  { accessorKey: "price", header: "Price", cell: ({ row }) => formatPrice(row.original.price) },
  { accessorKey: "paymentStatus", header: "Payment", cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} /> },
  { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
];
const tabs = [
  { label: "To confirm", value: "pending" },
  { label: "Coming up", value: "upcoming" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

const paymentChoices = [{ value: "", label: "Any payment" }, ...PAYMENT_STATUSES.map((p) => ({ value: p, label: humanize(p) }))];

export function Bookings() {
  const [open, setOpen] = useState<AdminBooking | null>(null);
  const table = useTable<{ payment?: PaymentStatus; from?: string; to?: string }>();
  const query = useAdminBookings(table.params);
  return (
    <AdminPage title="Bookings" text="Select a booking to confirm it or change its status">
      <DataTable query={query} state={table} columns={columns} tabs={tabs} empty="No bookings yet." onRowClick={setOpen}
        filters={<>
          <Choice label="Payment" value={table.filters.payment} onChange={(payment) => table.setFilters({ payment: payment as PaymentStatus })} options={paymentChoices} />
          <DateRangeInput label="Days of the visit" from={table.filters.from} to={table.filters.to} onChange={table.setFilters} />
        </>} />
      <ClosedDays />
      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full! sm:max-w-md!">
          {open && <BookingDetail row={open} />}
        </SheetContent>
      </Sheet>
    </AdminPage>
  );
}

function BookingDetail({ row }: { row: AdminBooking }) {
  const { data: b = row } = useAdminBooking(row);
  const update = useUpdateBooking();
  return (
    <>
      <SheetHeader><SheetTitle className="text-xl tracking-tight">{b.serviceName}</SheetTitle><SheetDescription>{b.ref}</SheetDescription></SheetHeader>
      <div className="space-y-5 px-6 text-sm">
        <p className="text-lg leading-snug tracking-tight">{formatLongDate(b.startsAt)}<br />{formatTime(b.startsAt)} to {formatTime(b.endsAt)}</p>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5"><p className="text-muted-foreground">Status</p><StatusSelect label="Booking status" value={b.status} options={BOOKING_STATUSES} disabled={update.isPending} onChange={(status) => update.mutate({ id: b.id, status: status as BookingStatus })} /></div>
          <div className="space-y-1.5"><p className="text-muted-foreground">Payment</p><StatusSelect label="Payment status" value={b.paymentStatus} options={b.amountDueNow || b.paymentStatus === "deposit_paid" ? PAYMENT_STATUSES : PAYMENT_STATUSES.filter((p) => p !== "deposit_paid")} disabled={update.isPending} onChange={(paymentStatus) => update.mutate({ id: b.id, paymentStatus: paymentStatus as PaymentStatus })} /></div>
        </div>
        <div className="space-y-1 rounded-2xl bg-muted p-4"><p>{b.name}</p><p>{b.phone}</p>{b.email && <p>{b.email}</p>}<p>{formatPrice(b.price)}, {formatPrice(b.amountPaid)} received</p>{b.note && <p className="pt-2 whitespace-pre-wrap">{b.note}</p>}</div>
        <a href={whatsappLink(b.phone, `Hello ${b.name}, this is RuthyGlow. Your booking for ${b.serviceName} on ${formatLongDate(b.startsAt)} at ${formatTime(b.startsAt)} is confirmed.`)} target="_blank" rel="noreferrer" className={buttonVariants({ size: "lg" })}><Icon icon={WhatsappIcon} />Send confirmation</a>
        {hasBookingReceipt(b) && <Link href={`/receipt/booking/${b.ref}`} className={buttonVariants({ size: "lg", variant: "outline", className: "ml-2" })}>Receipt</Link>}
      </div>
    </>
  );
}

function ClosedDays() {
  const { control, handleSubmit, reset } = useZodForm(closedDateBody, { date: "", reason: "" });
  const calendar = useBookingCalendar();
  const add = useCloseDay();
  const remove = useOpenDay();
  return (
    <Panel title="Days off">
      <form noValidate className="mb-4 flex flex-wrap items-start gap-2" onSubmit={handleSubmit((values) => add.mutate(values, { onSuccess: () => reset() }))}>
        <DateField control={control} name="date" label="Date" className="w-44" disabledDays={{ before: new Date() }} />
        <InputField control={control} name="reason" label="Reason (optional)" className="w-56" />
        <Button type="submit" size="lg" className="mt-6" disabled={add.isPending}>Close this day</Button>
      </form>
      {calendar.data?.closedDates.length ? (
        <ul className="flex flex-wrap gap-2 text-sm">{calendar.data.closedDates.map((c) => <li key={c.date} className="flex items-center gap-2 rounded-full bg-muted py-1 pr-1 pl-3">{formatDate(c.date)}{c.reason && `, ${c.reason}`}<Button size="sm" variant="outline" className="rounded-full" onClick={() => remove.mutate(c.date)}>Open</Button></li>)}</ul>
      ) : <p className="text-sm text-muted-foreground">No extra days off. Weekly hours are in settings.</p>}
    </Panel>
  );
}
