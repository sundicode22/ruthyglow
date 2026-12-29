"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/format";
import { DeleteButton, EditSheet, Thumb } from "@/components/admin/bits";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useAdminCategories, useDeleteCategory, useSaveCategory } from "../hooks/use-categories";
import type { CategoryInput, CategoryItem } from "../types";
import { useWatch } from "react-hook-form";
import { InputField, NumberField, TextareaField } from "@/components/shared/form-fields";
import { FormPhoto } from "@/features/uploads/components/form-photo";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { categoryBody } from "../schemas";
import { useTable } from "@/hooks/use-table";

const columns: Column<CategoryItem>[] = [
  { accessorKey: "name", header: "Collection", cell: ({ row }) => <span className="flex items-center gap-3"><Thumb src={row.original.image} />{row.original.name}</span> },
  { accessorKey: "description", header: "Description", enableSorting: false, cell: ({ row }) => <span className="line-clamp-2 max-w-md whitespace-normal text-muted-foreground">{row.original.description}</span> },
  { accessorKey: "products", header: "Products" },
  { accessorKey: "sortOrder", header: "Position" },
];

export function Categories() {
  const table = useTable();
  const query = useAdminCategories(table.params);
  const [editing, setEditing] = useState<{ id: string | null; draft: CategoryInput } | null>(null);
  return (
    <AdminPage title="Collections" text="Groups of products in the shop" action={<Button size="lg" onClick={() => setEditing({ id: null, draft: { slug: "", name: "", description: "", image: null, sortOrder: query.data?.total ?? 0 } })}><Icon icon={PlusSignIcon} />Add collection</Button>}>
      <DataTable query={query} state={table} columns={columns} empty="No collections yet." onRowClick={({ id, slug, name, description, image, sortOrder }) => setEditing({ id, draft: { slug, name, description, image, sortOrder } })} />
      {editing && <CategorySheet key={editing.id ?? "new"} {...editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function CategorySheet({ id, draft, onClose }: { id: string | null; draft: CategoryInput; onClose: () => void }) {
  const { control, handleSubmit, getValues, setValue, formState } = useZodForm(categoryBody, draft);
  const title = useWatch({ control, name: "name" });
  const save = useSaveCategory(id);
  const remove = useDeleteCategory();
  return (
    <EditSheet open onClose={onClose} title={id ? title || "Collection" : "New collection"} saving={save.isPending} onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }), showProblem)}
      onDelete={id && <DeleteButton what={title} note="Its products stay in the shop, without a collection." onDelete={() => remove.mutate(id, { onSuccess: onClose })} />}>
      <FormPhoto control={control} name="image" optional />
      <InputField control={control} name="name" label="Name" onEdit={(name, before) => { if (!id && getValues("slug") === slugify(before)) setValue("slug", slugify(name), { shouldValidate: formState.isSubmitted }); }} />
      <TextareaField control={control} name="description" label="Description" rows={3} />
      <InputField control={control} name="slug" label="Web address" />
      <NumberField control={control} name="sortOrder" label="Position" hint="Lower comes first" />
    </EditSheet>
  );
}
