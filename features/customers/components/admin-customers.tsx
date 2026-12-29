"use client";

import { WhatsappIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/shared/icon";
import { buttonVariants } from "@/components/ui/button";
import { formatDate, formatPrice } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { type CustomerRow, useAdminCustomers } from "../hooks/use-customers";
import { useTable } from "@/hooks/use-table";

type Customer = CustomerRow;
const columns: Column<Customer>[] = [
  { accessorKey: "name", header: "Name", cell: ({ row: { original: c } }) => <>{c.name}<span className="block text-xs text-muted-foreground">{c.hasAccount ? "Has an account" : "Guest"}</span></> },
  { accessorKey: "phone", header: "Contact", enableSorting: false, cell: ({ row: { original: c } }) => <>{c.phone}{c.email && <span className="block text-xs text-muted-foreground">{c.email}</span>}</> },
  { accessorKey: "orders", header: "Orders" },
  { accessorKey: "bookings", header: "Bookings" },
  { accessorKey: "spent", header: "Spent", cell: ({ row }) => formatPrice(row.original.spent) },
  { accessorKey: "lastSeen", header: "Last activity", cell: ({ row }) => formatDate(row.original.lastSeen) },
  { id: "chat", header: "", enableSorting: false, cell: ({ row: { original: c } }) => <a href={whatsappLink(c.phone, `Hello ${c.name}, this is RuthyGlow.`)} target="_blank" rel="noreferrer" aria-label={`Message ${c.name}`} className={buttonVariants({ variant: "outline", size: "icon-lg" })}><Icon icon={WhatsappIcon} /></a> },
];

export function Customers() {
  const table = useTable();
  const query = useAdminCustomers(table.params);
  return <AdminPage title="Customers" text="Everyone who ordered or booked, matched by phone number"><DataTable query={query} state={table} columns={columns} empty="No customers yet." /></AdminPage>;
}
