"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { formatDate, formatDateTime } from "@/lib/format";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useAdminMessages, useDeleteMessage, useRemoveSubscriber, useSetMessageHandled, useSubscribers } from "../hooks/use-messages";
import type { ContactMessage, Subscriber as SubscriberRow } from "../types";
import { useTable } from "@/hooks/use-table";
import { DateRangeInput } from "@/components/shared/date-input";
import { DeleteButton } from "@/components/admin/bits";

type Message = ContactMessage;
type Subscriber = SubscriberRow;
const tabs = [{ label: "To answer", value: "open" }, { label: "Answered", value: "done" }];

export function Messages() {
  const table = useTable<{ from?: string; to?: string }>();
  const messages = useAdminMessages(table.params);
  const people = useTable();
  const subscribers = useSubscribers(people.params);
  const { mutate: remove } = useDeleteMessage();
  const { mutate: unsubscribe } = useRemoveSubscriber();
  const { mutate } = useSetMessageHandled();
  const columns = useMemo<Column<Message>[]>(() => [
    { accessorKey: "name", header: "From", cell: ({ row: { original: m } }) => <>{m.name}<span className="block text-xs text-muted-foreground">{[m.phone, m.email].filter(Boolean).join(", ")}</span></> },
    { accessorKey: "message", header: "Message", enableSorting: false, cell: ({ row }) => <span className="block max-w-xl min-w-60 whitespace-pre-wrap">{row.original.message}</span> },
    { accessorKey: "createdAt", header: "Sent", cell: ({ row }) => formatDateTime(row.original.createdAt) },
    { id: "done", header: "", enableSorting: false, cell: ({ row: { original: m } }) => <span className="flex justify-end gap-2"><Button size="lg" variant={m.handled ? "outline" : "default"} onClick={() => mutate({ id: m.id, handled: !m.handled })}>{m.handled ? "Reopen" : "Mark answered"}</Button><DeleteButton what="this message" onDelete={() => remove(m.id)} /></span> },
  ], [mutate, remove]);
  const subscriberColumns = useMemo<Column<Subscriber>[]>(() => [
    { accessorKey: "email", header: "Email" },
    { accessorKey: "createdAt", header: "Since", cell: ({ row }) => formatDate(row.original.createdAt) },
    { id: "remove", header: "", enableSorting: false, cell: ({ row: { original: s } }) => <span className="flex justify-end"><DeleteButton what={s.email} note="They will not get news any more." onDelete={() => unsubscribe(s.id)} /></span> },
  ], [unsubscribe]);
  return (
    <AdminPage title="Messages" text="From the contact page">
      <DataTable query={messages} state={table} filters={<DateRangeInput label="Days sent" from={table.filters.from} to={table.filters.to} onChange={table.setFilters} />} columns={columns} tabs={tabs} empty="No messages yet." />
      <h2 className="mt-4 text-xl tracking-tight">Subscribers</h2>
      <DataTable query={subscribers} state={people} columns={subscriberColumns} empty="No subscribers yet." />
    </AdminPage>
  );
}
