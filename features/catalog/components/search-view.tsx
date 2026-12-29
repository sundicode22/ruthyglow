"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Pager } from "@/components/shared/pager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ServiceRow } from "@/features/services/components/service-tile";
import { useServices } from "@/features/services/hooks/use-services";
import { useDebounced } from "@/hooks/use-debounced";
import { useProducts } from "../hooks/use-products";
import { ProductGrid } from "./product-card";

export function SearchView() {
  const [value, setValue] = useState(useSearchParams().get("q") ?? "");
  const [page, setPage] = useState(1);
  const typed = value.trim();
  const q = useDebounced(typed);
  const enabled = q.length > 0;
  // The address follows once typing pauses. Changing it on every letter re-renders the page and can lose letters on slow phones.
  useEffect(() => {
    const address = q ? `/search?q=${encodeURIComponent(q)}` : "/search";
    if (window.location.pathname === "/search" && window.location.pathname + window.location.search !== address) window.history.replaceState(null, "", address);
  }, [q]);
  const products = useProducts({ q, page, limit: 12 }, { enabled });
  const services = useServices({ q, limit: 8 }, { enabled });
  const waiting = typed !== "" && (typed !== q || products.isPending || services.isPending);
  const error = products.error ?? services.error;
  const nothing = !waiting && enabled && !products.data?.total && !services.data?.total;
  return (
    <>
      <Input type="search" autoFocus aria-label="Search" placeholder="Try almond, French or pedicure" value={value} onChange={(e) => { setValue(e.target.value); setPage(1); }} className="max-w-xl" />
      <div className="mt-10 space-y-12" aria-live="polite" aria-busy={waiting}>
        {typed && error ? <Button size="pill" onClick={() => { void products.refetch(); void services.refetch(); }}>Could not search. Try again</Button>
          : waiting && !products.data ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[5/6] rounded-2xl" />)}</div>
          : typed && !nothing && <>
            {products.data && products.data.total > 0 && <div><h2 className="mb-4 text-2xl tracking-tight">Nails</h2><ProductGrid products={products.data.items} /><Pager page={products.data.page} pages={products.data.pages} onChange={setPage} /></div>}
            {services.data && services.data.total > 0 && <div><h2 className="mb-4 text-2xl tracking-tight">Services</h2><div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{services.data.items.map((s) => <ServiceRow key={s.id} service={s} />)}</div></div>}
          </>}
        {nothing && <p className="text-muted-foreground">Nothing found for “{q}”. Try a colour, a shape or a service.</p>}
      </div>
    </>
  );
}
