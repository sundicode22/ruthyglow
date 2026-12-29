"use client";

import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUp01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { FlexRender, rowSortingFeature, tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import { cn } from "cn";
import { Icon } from "@/components/shared/icon";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TableState } from "@/hooks/use-table";
import type { Page } from "@/lib/list";

const features = tableFeatures({ rowSortingFeature });
export type Column<T extends object> = ColumnDef<typeof features, T>;

type Props<T extends { id: string }> = {
  query: { data: Page<T> | undefined; isPending: boolean; isPlaceholderData: boolean; error: Error | null; refetch: () => unknown };
  /** From `useTable`. Its `params` go into the query. */
  state: TableState;
  /** The id, or `accessorKey`, is what the server is asked to sort by. */
  columns: Column<T>[];
  tabs?: { label: string; value: string }[];
  /** Extra filters, next to the search box. */
  filters?: React.ReactNode;
  empty: string;
  onRowClick?: (row: T) => void;
};
const NO_ROWS: never[] = [];

/** The dashboard-01 table. The server searches, filters, sorts and cuts the list into pages; this shows one page. */
export function DataTable<T extends { id: string }>({ query, state, columns, tabs, filters, empty, onRowClick }: Props<T>) {
  const { items = NO_ROWS, total = 0, page = 1, pages = 1 } = query.data ?? {};
  const table = useTable({
    features, columns,
    data: items,
    state: { sorting: state.sort ? [state.sort] : [] },
    getRowId: (row) => row.id,
    manualSorting: true,
    onSortingChange: (change) => {
      const next = typeof change === "function" ? change(state.sort ? [state.sort] : []) : change;
      state.setSort(next[0] ?? null);
    },
  });

  if (query.error && !query.data) {
    return <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border p-6 text-sm"><p>{query.error.message}</p><Button size="lg" onClick={() => query.refetch()}>Try again</Button></div>;
  }
  const rows = table.getRowModel().rows;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {tabs && (
          <Tabs value={state.tab} onValueChange={(v) => state.setTab(String(v))} className="max-w-full overflow-x-auto">
            <TabsList>{[{ label: "All", value: "all" }, ...tabs].map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}</TabsList>
          </Tabs>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">{filters}
        <InputGroup className="h-8 w-full sm:w-64">
          <InputGroupAddon><Icon icon={Search01Icon} /></InputGroupAddon>
          <InputGroupInput type="search" aria-label="Search" placeholder="Search" value={state.search} onChange={(e) => state.setSearch(e.target.value)} />
        </InputGroup>
        </div>
      </div>
      <div aria-busy={query.isPlaceholderData} className={cn("overflow-hidden rounded-2xl border transition-opacity", query.isPlaceholderData && "opacity-60")}>
        <Table className="text-sm">
          <TableHeader className="bg-muted">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead key={header.id} className="h-10 px-4" aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}>
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <Button type="button" variant="ghost" onClick={header.column.getToggleSortingHandler()} className="-ml-2 text-sm">
                          <FlexRender header={header} />{sorted && <Icon icon={sorted === "asc" ? ArrowUp01Icon : ArrowDown01Icon} className="size-3.5" />}
                        </Button>
                      ) : <FlexRender header={header} />}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {query.isPending ? Array.from({ length: 6 }, (_, i) => <TableRow key={i}><TableCell colSpan={columns.length} className="px-4 py-3"><Skeleton className="h-5" /></TableCell></TableRow>)
              : rows.length === 0 ? <TableRow><TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">{state.narrowed ? "Nothing matches your search." : empty}</TableCell></TableRow>
              : rows.map((row) => (
                <TableRow key={row.id} className={onRowClick && "cursor-pointer"} onClick={(e) => { if (!(e.target as HTMLElement).closest("button,a,input,select,[role=menuitem]")) onRowClick?.(row.original); }}>
                  {row.getAllCells().map((cell) => <TableCell key={cell.id} className="px-4 py-2.5"><FlexRender cell={cell} /></TableCell>)}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p aria-live="polite">{total} {total === 1 ? "row" : "rows"}</p>
        <div className="flex items-center gap-2">
          <span>Page {page} of {pages}</span>
          <Button variant="outline" size="icon-lg" aria-label="Previous page" disabled={page <= 1} onClick={() => state.setPage(page - 1)}><Icon icon={ArrowLeft01Icon} /></Button>
          <Button variant="outline" size="icon-lg" aria-label="Next page" disabled={page >= pages} onClick={() => state.setPage(page + 1)}><Icon icon={ArrowRight01Icon} /></Button>
        </div>
      </div>
    </div>
  );
}
