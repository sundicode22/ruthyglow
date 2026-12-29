"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDuration, formatPrice, slugify } from "@/lib/format";
import { DeleteButton, EditSheet, Thumb } from "@/components/admin/bits";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useAdminServices, useDeleteService, useSaveService } from "../hooks/use-services";
import type { ServiceInput, ServiceItem } from "../types";
import { useWatch } from "react-hook-form";
import { FormField, InputField, NumberField, SwitchField, TextareaField } from "@/components/shared/form-fields";
import { FormPhoto } from "@/features/uploads/components/form-photo";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { serviceBody } from "../schemas";
import { useTable } from "@/hooks/use-table";

const blank: ServiceInput = { slug: "", name: "", group: "Nail art", summary: "", description: "", includes: [], price: 10000, priceFrom: false, durationMinutes: 60, image: "", featured: false, active: true, sortOrder: 0 };
const toDraft = ({ slug, name, group, summary, description, includes, price, priceFrom, durationMinutes, image, featured, active, sortOrder }: ServiceItem): ServiceInput => ({ slug, name, group, summary, description, includes, price, priceFrom, durationMinutes, image, featured, active, sortOrder });

const columns: Column<ServiceItem>[] = [
  { accessorKey: "name", header: "Service", cell: ({ row }) => <span className="flex items-center gap-3"><Thumb src={row.original.image} /><span>{row.original.name}<span className="block text-xs text-muted-foreground">{row.original.group}</span></span></span> },
  { accessorKey: "price", header: "Price", cell: ({ row }) => `${row.original.priceFrom ? "From " : ""}${formatPrice(row.original.price)}` },
  { accessorKey: "durationMinutes", header: "Time", cell: ({ row }) => formatDuration(row.original.durationMinutes) },
  { accessorKey: "active", header: "On site", cell: ({ row }) => <Badge variant={row.original.active ? "default" : "outline"} className="font-normal">{row.original.active ? "Visible" : "Hidden"}</Badge> },
];

const tabs = [{ label: "On site", value: "visible" }, { label: "Hidden", value: "hidden" }];

export function Services() {
  const table = useTable();
  const query = useAdminServices(table.params);
  const [editing, setEditing] = useState<{ id: string | null; draft: ServiceInput } | null>(null);
  return (
    <AdminPage title="Services" text="What clients can book at the studio" action={<Button size="lg" onClick={() => setEditing({ id: null, draft: blank })}><Icon icon={PlusSignIcon} />Add service</Button>}>
      <DataTable query={query} state={table} tabs={tabs} columns={columns} empty="No services yet." onRowClick={(s) => setEditing({ id: s.id, draft: toDraft(s) })} />
      {editing && <ServiceSheet key={editing.id ?? "new"} {...editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function ServiceSheet({ id, draft, onClose }: { id: string | null; draft: ServiceInput; onClose: () => void }) {
  const { control, handleSubmit, getValues, setValue, formState } = useZodForm(serviceBody, draft);
  const title = useWatch({ control, name: "name" });
  const save = useSaveService(id);
  const remove = useDeleteService();
  return (
    <EditSheet open onClose={onClose} title={id ? title || "Service" : "New service"} saving={save.isPending} onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }), showProblem)}
      onDelete={id && <DeleteButton what={title} note="Past bookings keep their details." onDelete={() => remove.mutate(id, { onSuccess: onClose })} />}>
      <FormPhoto control={control} name="image" />
      <InputField control={control} name="name" label="Name" onEdit={(name, before) => { if (!id && getValues("slug") === slugify(before)) setValue("slug", slugify(name), { shouldValidate: formState.isSubmitted }); }} />
      <InputField control={control} name="group" label="Group" hint="For example Extensions, Nail art or Care" />
      <InputField control={control} name="summary" label="Short line" />
      <TextareaField control={control} name="description" label="Description" rows={4} />
      <FormField control={control} name="includes" label="What is included" hint="One per line">
        {(field) => <Textarea {...field} rows={4} value={(field.value as string[]).join("\n")} onChange={(e) => field.onChange(e.target.value.split("\n"))} />}
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <NumberField control={control} name="price" label="Price, FCFA" />
        <NumberField control={control} name="durationMinutes" label="Time, minutes" />
      </div>
      <div className="space-y-4 rounded-2xl bg-muted p-4">
        <SwitchField control={control} name="priceFrom" label="Show “From” before the price" />
        <SwitchField control={control} name="active" label="Show on the site" />
        <SwitchField control={control} name="featured" label="Feature on the home page" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <InputField control={control} name="slug" label="Web address" />
        <NumberField control={control} name="sortOrder" label="Position" hint="Lower comes first" />
      </div>
    </EditSheet>
  );
}
