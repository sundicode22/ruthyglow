"use client";

import { useMemo } from "react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { DeleteButton } from "@/components/admin/bits";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useAdminReviews, useDeleteReview, useSetReviewStatus } from "../hooks/use-reviews";
import type { AdminReview } from "../types";
import { useTable } from "@/hooks/use-table";
import { Choice } from "@/components/shared/choice";

type Review = AdminReview;
const tabs = [
  { label: "To check", value: "pending" },
  { label: "On site", value: "approved" },
  { label: "Hidden", value: "hidden" },
];

const ratings = [{ value: "", label: "Any rating" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} of 5` }))];

export function Reviews() {
  const table = useTable<{ rating?: string }>();
  const { rating, ...params } = table.params;
  const query = useAdminReviews({ ...params, ...(rating ? { rating: Number(rating) } : {}) });
  const { mutate: setStatus } = useSetReviewStatus();
  const { mutate: remove } = useDeleteReview();
  const columns = useMemo<Column<Review>[]>(() => [
    { accessorKey: "name", header: "From", cell: ({ row: { original: r } }) => <>{r.name}<span className="block text-xs text-muted-foreground">{r.isSample ? "Placeholder" : formatDate(r.createdAt)}</span></> },
    { accessorKey: "rating", header: "Rating", cell: ({ row }) => `${row.original.rating} of 5` },
    { accessorKey: "body", header: "Review", enableSorting: false, cell: ({ row: { original: r } }) => <span className="block max-w-lg min-w-60 whitespace-normal">{r.body}{r.product && <span className="block text-xs text-muted-foreground">About {r.product.name}</span>}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", enableSorting: false, cell: ({ row: { original: r } }) => (
      <span className="flex justify-end gap-2">
        {r.status !== "approved" && <Button size="lg" onClick={() => setStatus({ id: r.id, status: "approved" })}>Approve</Button>}
        {r.status !== "hidden" && <Button size="lg" variant="outline" onClick={() => setStatus({ id: r.id, status: "hidden" })}>Hide</Button>}
        <DeleteButton what="this review" onDelete={() => remove(r.id)} />
      </span>
    ) },
  ], [setStatus, remove]);
  return <AdminPage title="Reviews" text="Nothing appears on the site until you approve it"><DataTable query={query} state={table} filters={<Choice label="Rating" value={table.filters.rating} onChange={(rating) => table.setFilters({ rating })} options={ratings} />} columns={columns} tabs={tabs} empty="No reviews yet." /></AdminPage>;
}
