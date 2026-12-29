"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { NAIL_SIZES } from "@/lib/constants";
import { formatPrice, slugify } from "@/lib/format";
import { DeleteButton, EditSheet, Thumb } from "@/components/admin/bits";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useAdminProducts, useDeleteProduct, useSaveProduct } from "../hooks/use-products";
import { useCategories } from "../hooks/use-categories";
import type { ProductInput, ProductItem } from "../types";
import { useFieldArray, useWatch } from "react-hook-form";
import { DateField, FormField, InputField, NumberField, SwitchField, TextareaField } from "@/components/shared/form-fields";
import { FormPhotos } from "@/features/uploads/components/form-photo";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { productBody } from "../schemas";
import { useTable } from "@/hooks/use-table";
import { Choice } from "@/components/shared/choice";


const blank: ProductInput = {
  slug: "", name: "", tagline: "", description: "", price: 10000, compareAtPrice: null, images: [], categoryId: null,
  shape: null, length: null, finish: null, isPreorder: false, preorderShipDate: null, depositPercent: 50, featured: false,
  active: true, seoTitle: null, seoDescription: null, variants: ["XS", "S", "M", "L"].map((size) => ({ size, stock: 0 })),
};
const toDraft = (p: ProductItem): ProductInput => ({
  slug: p.slug, name: p.name, tagline: p.tagline, description: p.description, price: p.price, compareAtPrice: p.compareAtPrice,
  images: p.images, categoryId: p.categoryId, shape: p.shape, length: p.length, finish: p.finish, isPreorder: p.isPreorder,
  preorderShipDate: p.preorderShipDate, depositPercent: p.depositPercent, featured: p.featured, active: p.active,
  seoTitle: p.seoTitle, seoDescription: p.seoDescription, variants: p.variants.map(({ size, stock }) => ({ size, stock })),
});
const stockOf = (p: ProductItem) => p.variants.reduce((n, v) => n + v.stock, 0);

const columns: Column<ProductItem>[] = [
  { accessorKey: "name", header: "Product", cell: ({ row }) => <span className="flex items-center gap-3"><Thumb src={row.original.images[0]} /><span>{row.original.name}<span className="block text-xs text-muted-foreground">{row.original.category?.name ?? "No collection"}</span></span></span> },
  { accessorKey: "price", header: "Price", cell: ({ row }) => formatPrice(row.original.price) },
  { id: "stock", header: "Stock", accessorFn: stockOf, cell: ({ row }) => `${stockOf(row.original)} ${row.original.isPreorder ? "places" : "left"}` },
  { accessorKey: "isPreorder", header: "Type", cell: ({ row }) => (row.original.isPreorder ? "Pre-order" : "Ready-made") },
  { accessorKey: "active", header: "On site", cell: ({ row }) => <Badge variant={row.original.active ? "default" : "outline"} className="font-normal">{row.original.active ? "Visible" : "Hidden"}</Badge> },
];
const tabs = [
  { label: "Ready-made", value: "ready" },
  { label: "Pre-order", value: "preorder" },
  { label: "Sold out", value: "out" },
  { label: "Hidden", value: "hidden" },
];

export function Products() {
  const table = useTable<{ category?: string }>();
  const categories = useCategories();
  const query = useAdminProducts(table.params);
  const [editing, setEditing] = useState<{ id: string | null; draft: ProductInput } | null>(null);
  return (
    <AdminPage title="Products" text="Ready-made and pre-order nails" action={<Button size="lg" onClick={() => setEditing({ id: null, draft: blank })}><Icon icon={PlusSignIcon} />Add product</Button>}>
      <DataTable query={query} state={table} filters={<Choice label="Collection" value={table.filters.category} onChange={(category) => table.setFilters({ category })} options={[{ value: "", label: "Any collection" }, ...(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />} columns={columns} tabs={tabs} empty="No products yet. Add your first set." onRowClick={(p) => setEditing({ id: p.id, draft: toDraft(p) })} />
      {editing && <ProductSheet key={editing.id ?? "new"} {...editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function ProductSheet({ id, draft, onClose }: { id: string | null; draft: ProductInput; onClose: () => void }) {
  const { control, handleSubmit, getValues, setValue, formState } = useZodForm(productBody, draft);
  const sizes = useFieldArray({ control, name: "variants" });
  const [title, isPreorder, slug] = useWatch({ control, name: ["name", "isPreorder", "slug"] });
  const categories = useCategories();
  const save = useSaveProduct(id);
  const remove = useDeleteProduct();
  const unusedSizes = NAIL_SIZES.filter((s) => !sizes.fields.some((v) => v.size === s));

  return (
    <EditSheet open onClose={onClose} title={id ? title || "Product" : "New product"} saving={save.isPending} onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }), showProblem)}
      onDelete={id && <DeleteButton what={title} note="Past orders keep their details. To take it off the site for a while, hide it instead." onDelete={() => remove.mutate(id, { onSuccess: onClose })} />}>
      <FormPhotos control={control} name="images" max={8} />
      <InputField control={control} name="name" label="Name" onEdit={(name, before) => { if (!id && getValues("slug") === slugify(before)) setValue("slug", slugify(name), { shouldValidate: formState.isSubmitted }); }} />
      <InputField control={control} name="tagline" label="Short line" />
      <TextareaField control={control} name="description" label="Description" rows={4} />
      <div className="grid grid-cols-2 gap-4">
        <NumberField control={control} name="price" label="Price, FCFA" />
        <NumberField control={control} name="compareAtPrice" label="Old price (optional)" optional />
      </div>
      <FormField control={control} name="categoryId" label="Collection">
        {(field) => (
          <Choice {...field} className="w-full" options={[{ value: "", label: "None" }, ...(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
        )}
      </FormField>
      <div className="grid grid-cols-3 gap-4">
        <InputField control={control} name="shape" label="Shape" />
        <InputField control={control} name="length" label="Length" />
        <InputField control={control} name="finish" label="Finish" />
      </div>
      <div className="space-y-4 rounded-2xl bg-muted p-4">
        <SwitchField control={control} name="isPreorder" label="This is a pre-order" />
        {isPreorder && (
          <div className="grid grid-cols-2 gap-4">
            <DateField control={control} name="preorderShipDate" label="Expected ship date" disabledDays={{ before: new Date() }} />
            <NumberField control={control} name="depositPercent" label="Deposit, %" hint="100 means full payment" />
          </div>
        )}
      </div>
      <FieldSet className="gap-2">
        <FieldLegend className="mb-1 text-sm font-normal">{isPreorder ? "Places per size" : "Stock per size"}</FieldLegend>
        {sizes.fields.map((v, i) => (
          <div key={v.id} className="flex items-start gap-3 text-sm">
            <span className="w-16 leading-10">{v.size}</span>
            <NumberField control={control} name={`variants.${i}.stock`} label={`Stock for ${v.size}`} className="w-28 *:data-[slot=field-label]:sr-only" />
            <Button type="button" variant="ghost" size="lg" className="h-10" disabled={sizes.fields.length === 1} onClick={() => sizes.remove(i)}>Remove</Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">{unusedSizes.map((s) => <Button key={s} type="button" variant="outline" size="lg" onClick={() => sizes.append({ size: s, stock: 0 })}>Add {s}</Button>)}</div>
      </FieldSet>
      <div className="space-y-4 rounded-2xl bg-muted p-4">
        <SwitchField control={control} name="active" label="Show on the site" />
        <SwitchField control={control} name="featured" label="Feature on the home page" />
      </div>
      <InputField control={control} name="slug" label="Web address" hint={`/shop/${slug || "name-of-the-set"}`} />
      <InputField control={control} name="seoTitle" label="Search title (optional)" hint="What Google shows as the title. Up to 70 characters." />
      <TextareaField control={control} name="seoDescription" label="Search description (optional)" rows={2} />
    </EditSheet>
  );
}
