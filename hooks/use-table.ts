"use client";

import { useState } from "react";
import type { ListQuery } from "@/lib/list";
import { useDebounced } from "./use-debounced";

type Params = Partial<ListQuery>;

/** Page, search, tab, order and filters of a list. `params` is what the server is asked for. */
export function useTable<Filters extends Record<string, string | undefined> = Record<never, never>>({ limit = 15 } = {}) {
  const [page, setPage] = useState(1);
  const [q, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [sort, setSort] = useState<{ id: string; desc: boolean } | null>(null);
  const [filters, setFilters] = useState<Partial<Filters>>({});
  /** Anything that changes which rows match starts again at the first page. */
  const again = <V,>(set: (value: V) => void) => (value: V) => { set(value); setPage(1); };
  const searched = useDebounced(q.trim());
  const chosen = Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) as Partial<Filters>;
  const params: Params & Partial<Filters> & { tab?: never } = { ...chosen, page, limit, ...(searched ? { q: searched } : {}), ...(sort ? { sort: sort.id, dir: sort.desc ? "desc" : "asc" } : {}), ...(tab === "all" ? {} : { tab: tab as never }) };
  return {
    page, setPage,
    search: q, setSearch: again(setSearch),
    tab, setTab: again(setTab),
    sort, setSort: again(setSort),
    filters, setFilters: again((change: Partial<Filters>) => setFilters((old) => ({ ...old, ...change }))),
    /** Whether something is narrowing the list. */
    narrowed: Boolean(q.trim()) || tab !== "all" || Object.keys(chosen).length > 0,
    params,
  };
}
export type TableState = Pick<ReturnType<typeof useTable>, "page" | "setPage" | "search" | "setSearch" | "tab" | "setTab" | "sort" | "setSort" | "narrowed">;
