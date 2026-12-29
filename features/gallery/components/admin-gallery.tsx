"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { Photo } from "@/components/shared/photo";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DeleteButton, EditSheet } from "@/components/admin/bits";
import { AdminPage } from "@/components/admin/page";
import { useAdminGallery, useGalleryTags, useDeletePhoto, useSavePhoto } from "../hooks/use-gallery";
import type { GalleryInput } from "../types";
import { InputField, NumberField, SwitchField } from "@/components/shared/form-fields";
import { FormPhoto } from "@/features/uploads/components/form-photo";
import { showProblem, useZodForm } from "@/hooks/use-zod-form";
import { galleryBody } from "../schemas";
import { Choice } from "@/components/shared/choice";
import { useTable } from "@/hooks/use-table";
import { Pager } from "@/components/shared/pager";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function Gallery() {
  const table = useTable<{ tag?: string }>({ limit: 18 });
  const query = useAdminGallery(table.params);
  const tags = useGalleryTags().data ?? [];
  const [editing, setEditing] = useState<{ id: string | null; draft: GalleryInput } | null>(null);
  return (
    <AdminPage title="Gallery" text="Photos of your work" action={<Button size="lg" onClick={() => setEditing({ id: null, draft: { title: "", caption: "", image: "", tag: "Nail art", sortOrder: 0, active: true } })}><Icon icon={PlusSignIcon} />Add photo</Button>}>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={table.tab} onValueChange={(v) => table.setTab(String(v))}><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="visible">On site</TabsTrigger><TabsTrigger value="hidden">Hidden</TabsTrigger></TabsList></Tabs>
        <Choice label="Group" className="sm:ml-auto" value={table.filters.tag} onChange={(tag) => table.setFilters({ tag })} options={[{ value: "", label: "Any group" }, ...tags.map((t) => ({ value: t, label: t }))]} />
        <Input type="search" aria-label="Search" placeholder="Search" className="h-8 w-full sm:w-64" value={table.search} onChange={(e) => table.setSearch(e.target.value)} />
      </div>
      {query.isPending ? <Skeleton className="h-96 rounded-2xl" />
        : query.error ? <Button size="lg" className="self-start" onClick={() => query.refetch()}>Could not load photos. Try again</Button>
        : query.data.items.length === 0 ? <p className="text-sm text-muted-foreground">{table.narrowed ? "Nothing matches your search." : "No photos yet."}</p>
        : (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            {query.data.items.map(({ id, title, caption, image, tag, sortOrder, active }) => (
              <li key={id}>
                <Button type="button" variant="ghost" className="block h-auto w-full rounded-2xl p-0 text-left text-sm font-normal whitespace-normal" onClick={() => setEditing({ id, draft: { title, caption, image, tag, sortOrder, active } })}>
                  <span className="relative block aspect-square overflow-hidden rounded-2xl bg-muted"><Photo src={image} alt={title} fill sizes="200px" className={active ? "object-cover" : "object-cover opacity-40"} /></span>
                  <span className="mt-2 block">{title}</span><span className="text-muted-foreground">{active ? tag : "Hidden"}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      {query.data && <Pager page={query.data.page} pages={query.data.pages} onChange={table.setPage} />}
      {editing && <GallerySheet key={editing.id ?? "new"} {...editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function GallerySheet({ id, draft, onClose }: { id: string | null; draft: GalleryInput; onClose: () => void }) {
  const { control, handleSubmit } = useZodForm(galleryBody, draft);
  const save = useSavePhoto(id);
  const remove = useDeletePhoto();
  return (
    <EditSheet open onClose={onClose} title={id ? "Edit photo" : "New photo"} saving={save.isPending} onSubmit={handleSubmit((values) => save.mutate(values, { onSuccess: onClose }), showProblem)} onDelete={id && <DeleteButton what="this photo" onDelete={() => remove.mutate(id, { onSuccess: onClose })} />}>
      <FormPhoto control={control} name="image" />
      <InputField control={control} name="title" label="Title" />
      <InputField control={control} name="caption" label="Caption" hint="Also describes the photo to search engines and screen readers" />
      <InputField control={control} name="tag" label="Group" />
      <NumberField control={control} name="sortOrder" label="Position" hint="Lower comes first" />
      <SwitchField control={control} name="active" label="Show on the site" />
    </EditSheet>
  );
}
