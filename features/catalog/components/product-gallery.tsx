"use client";

import { cn } from "cn";
import { Photo } from "@/components/shared/photo";
import { SharedPhoto } from "@/components/shared/transitions";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ProductGallery({ images, name, slug }: { images: string[]; name: string; slug: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="space-y-3 md:sticky md:top-20 md:self-start">
      <SharedPhoto name={`product-${slug}`}>
      <div className="relative aspect-[5/6] overflow-hidden rounded-2xl bg-muted">
        <Photo src={images[active]} alt={`${name} press-on nails, photo ${active + 1}`} fill preload sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
      </SharedPhoto>
      {images.length > 1 && (
        <div className="flex gap-2">
          {images.map((src, i) => (
            <Button key={src} type="button" variant="ghost" onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`} aria-pressed={i === active} className={cn("relative size-20 overflow-hidden rounded-xl p-0 ring-offset-2", i === active ? "ring-2 ring-foreground" : "opacity-70 hover:opacity-100")}>
              <Photo src={src} alt="" fill sizes="80px" className="object-cover" />
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
