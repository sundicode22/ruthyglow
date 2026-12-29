"use client";

import { WhatsappIcon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { StatusBadge } from "@/components/shared/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ORDER_STATUSES, PAYMENT_STATUSES, type OrderStatus, type PaymentStatus } from "@/lib/constants";
import { formatDate, formatDateTime, formatPrice, humanize } from "@/lib/format";
import { hasOrderReceipt } from "@/features/payments/receipt";
import { whatsappLink } from "@/lib/whatsapp";
import { StatusSelect, Thumb } from "@/components/admin/bits";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useAdminOrder, useAdminOrders, useUpdateOrder } from "../hooks/use-orders";
import type { AdminOrder } from "../types";
import { useTable } from "@/hooks/use-table";
import { Choice } from "@/components/shared/choice";
import { DateRangeInput } from "@/components/shared/date-input";

const columns: Column<AdminOrder>[] = [
  { accessorKey: "ref", header: "Order", cell: ({ row }) => <><span className="block">{row.original.ref}</span><span className="text-xs text-muted-foreground">{formatDateTime(row.original.createdAt)}</span></> },
  { accessorKey: "name", header: "Customer", cell: ({ row }) => <><span className="block">{row.original.name}</span><span className="text-xs text-muted-foreground">{row.original.phone}</span></> },
  { id: "items", header: "Items", enableSorting: false, cell: ({ row }) => <span className="line-clamp-1 max-w-56 whitespace-normal">{row.original.items.map((i) => `${i.quantity} × ${i.name} (${i.size})`).join(", ")}</span> },
  { accessorKey: "total", header: "Total", cell: ({ row }) => formatPrice(row.original.total) },
  { accessorKey: "paymentStatus", header: "Payment", cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} /> },
  { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
];
const preorderColumns: Column<AdminOrder>[] = [
  ...columns.slice(0, 3),
  { id: "ship", header: "Ships", accessorFn: (o) => shipDate(o) ?? "", cell: ({ row }) => { const d = shipDate(row.original); return d ? formatDate(d) : "Not set"; } },
  { id: "left", header: "Left to pay", accessorFn: (o) => o.total - o.amountPaid, cell: ({ row }) => formatPrice(row.original.total - row.original.amountPaid) },
  ...columns.slice(4),
];
const shipDate = (o: AdminOrder) => o.items.flatMap((i) => (i.shipDate ? [i.shipDate] : [])).sort().at(-1);
const tabs = [
  { label: "To confirm", value: "pending" },
  { label: "In progress", value: "progress" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
];

const paymentChoices = [{ value: "", label: "Any payment" }, ...PAYMENT_STATUSES.map((p) => ({ value: p, label: humanize(p) }))];

export function Orders({ preorders = false }: { preorders?: boolean }) {
  const [open, setOpen] = useState<AdminOrder | null>(null);
  const table = useTable<{ payment?: PaymentStatus; from?: string; to?: string }>();
  const query = useAdminOrders({ ...table.params, ...(preorders ? { preorders } : {}) });
  return (
    <AdminPage title={preorders ? "Pre-orders" : "Orders"} text={preorders ? "Orders with sets that are still being made" : "Select an order to see it and change its status"}>
      <DataTable query={query} state={table} columns={preorders ? preorderColumns : columns} tabs={tabs} onRowClick={setOpen}
        empty={preorders ? "No pre-orders yet." : "No orders yet. They appear here as soon as someone checks out."}
        filters={<>
          <Choice label="Payment" value={table.filters.payment} onChange={(payment) => table.setFilters({ payment: payment as PaymentStatus })} options={paymentChoices} />
          <DateRangeInput label="Days ordered" from={table.filters.from} to={table.filters.to} onChange={table.setFilters} />
        </>} />
      <Sheet open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full! overflow-y-auto sm:max-w-lg!">{open && <OrderDetail row={open} />}</SheetContent>
      </Sheet>
    </AdminPage>
  );
}

function OrderDetail({ row }: { row: AdminOrder }) {
  const { data: o = row } = useAdminOrder(row);
  const update = useUpdateOrder(o.id);
  return (
    <>
      <SheetHeader><SheetTitle className="text-xl tracking-tight">Order {o.ref}</SheetTitle><SheetDescription>{formatDateTime(o.createdAt)}, by {o.paymentMethod === "fapshi" ? "Mobile Money" : "WhatsApp"}</SheetDescription></SheetHeader>
      <div className="space-y-6 px-6 pb-8 text-sm">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5"><p className="text-muted-foreground">Status</p><StatusSelect label="Order status" value={o.status} options={ORDER_STATUSES} disabled={update.isPending || o.status === "cancelled"} onChange={(status) => update.mutate({ status: status as OrderStatus })} /></div>
          <div className="space-y-1.5"><p className="text-muted-foreground">Payment</p><StatusSelect label="Payment status" value={o.paymentStatus} options={PAYMENT_STATUSES} disabled={update.isPending} onChange={(paymentStatus) => update.mutate({ paymentStatus: paymentStatus as PaymentStatus })} /></div>
        </div>
        <p className="text-muted-foreground">Cancelling puts the items back in stock and cannot be reversed.</p>
        <ul className="divide-y border-y">
          {o.items.map((i) => (
            <li key={i.id} className="flex items-center gap-3 py-3"><Thumb src={i.image} /><span className="flex-1">{i.name}<span className="block text-muted-foreground">{i.quantity} × size {i.size}{i.isPreorder && `, pre-order${i.shipDate ? ` for ${formatDate(i.shipDate)}` : ""}`}</span></span>{formatPrice(i.unitPrice * i.quantity)}</li>
          ))}
        </ul>
        <dl className="space-y-1.5">
          {([["Delivery", formatPrice(o.deliveryFee)], ["Total", formatPrice(o.total)], ["Due now", formatPrice(o.amountDueNow)], ["Received", formatPrice(o.amountPaid)]] as const).map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <div className="space-y-1 rounded-2xl bg-muted p-4">
          <p>{o.name}</p><p>{o.phone}</p>{o.email && <p>{o.email}</p>}
          <p>{o.deliveryMethod === "pickup" ? "Picks up at the studio" : `${humanize(o.deliveryMethod)}: ${[o.address, o.city].filter(Boolean).join(", ")}`}</p>
          {o.note && <p className="pt-2 whitespace-pre-wrap">{o.note}</p>}
        </div>
        <div className="flex gap-2">
          <a href={whatsappLink(o.phone, `Hello ${o.name}, this is RuthyGlow about your order ${o.ref}.`)} target="_blank" rel="noreferrer" className={buttonVariants({ size: "lg" })}><Icon icon={WhatsappIcon} />Message customer</a>
          <Link href={`/order/${o.ref}`} className={buttonVariants({ size: "lg", variant: "outline" })}>Customer page</Link>
          {hasOrderReceipt(o) && <Link href={`/receipt/order/${o.ref}`} className={buttonVariants({ size: "lg", variant: "outline" })}>Receipt</Link>}
        </div>
      </div>
    </>
  );
}
