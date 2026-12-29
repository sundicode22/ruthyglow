"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { samePage } from "@/components/shared/transitions";
import { Choice } from "@/components/shared/choice";
import { Spinner } from "@/components/ui/spinner";
import type { getFacets } from "../server/queries";
import { SORTS } from "../shop-address";

type Facets = Awaited<ReturnType<typeof getFacets>>;

/** The filters live in the address, so a filtered list can be shared. The server answers with the matching sets. */
export function ShopFilters({ facets, total }: { facets: Facets; total: number }) {
  const params = useSearchParams();
  const router = useRouter();
  const [loading, startTransition] = useTransition();
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.replace(`?${next}`, { scroll: false, transitionTypes: samePage }));
  };
  return (
    <div className="mb-8 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
      {(Object.keys(facets) as (keyof Facets)[]).map((key) => (
        <Choice key={key} label={`Filter by ${key}`} value={params.get(key)} onChange={(value) => set(key, value)} options={[{ value: "", label: `Any ${key}` }, ...facets[key].map((f) => ({ value: f, label: f }))]} className="w-full sm:w-40" />
      ))}
      <Choice label="Sort by" value={params.get("sort")} onChange={(value) => set("sort", value)} options={Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label }))} className="w-full sm:w-48" />
      <p className="col-span-2 flex items-center gap-2 text-sm text-muted-foreground sm:ml-auto" aria-live="polite">{loading && <Spinner />}{total} set{total === 1 ? "" : "s"}</p>
    </div>
  );
}
