"use client";

import { Photo } from "@/components/shared/photo";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { GalleryItem } from "@/features/gallery/server/queries";

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [open, setOpen] = useState<GalleryItem | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 lg:grid-cols-3">
        {items.map((item, i) => (
          <li key={item.id}>
            <Button type="button" variant="ghost" onClick={() => setOpen(item)} className="group block h-auto w-full rounded-2xl p-0 text-left text-base font-normal whitespace-normal hover:bg-transparent">
              <span className="relative block aspect-[6/7] overflow-hidden rounded-2xl bg-muted">
                <Photo src={item.image} alt={`${item.title}. ${item.caption}`} fill preload={i < 3} sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
              </span>
              <span className="mt-3 block text-lg leading-tight">{item.title}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{item.caption}</span>
            </Button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-2xl! gap-3 p-3">
          {open && (
            <>
              <div className="relative h-[70vh] overflow-hidden rounded-lg bg-muted"><Photo src={open.image} alt={open.title} fill sizes="672px" className="object-contain" /></div>
              <div className="px-1 pb-1"><DialogTitle className="text-lg">{open.title}</DialogTitle><DialogDescription className="text-sm">{open.caption}</DialogDescription></div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
