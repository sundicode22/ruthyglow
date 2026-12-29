"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, humanize } from "@/lib/format";
import { DailyChart, Panel, RangeSelect, RankList, Stat } from "@/components/admin/charts";
import { DataTable, type Column } from "@/components/admin/data-table";
import { AdminPage } from "@/components/admin/page";
import { useVisitedPages, useVisits } from "../hooks/use-analytics";
import { useTable } from "@/hooks/use-table";

type Visited = { id: string; path: string; views: number; visitors: number };
const columns: Column<Visited>[] = [{ accessorKey: "path", header: "Page" }, { accessorKey: "views", header: "Visits" }, { accessorKey: "visitors", header: "Daily visitors" }];

export function Visits() {
  const [days, setDays] = useState(30);
  const query = useVisits(days);
  const table = useTable();
  const pages = useVisitedPages(days, table.params);
  const { data } = query;
  return (
    <AdminPage title="Page visits" text="Counted without cookies. Dashboard pages and known bots are left out." action={<RangeSelect days={days} onChange={setDays} />}>
      {query.error && !data ? <Button size="lg" className="self-start" onClick={() => query.refetch()}>Could not load visits. Try again</Button>
        : !data ? <Skeleton className="h-[60vh] rounded-2xl" />
        : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Page visits" value={formatNumber(data.totals.views)} />
              <Stat label="Daily visitors" value={formatNumber(data.totals.visitors)} note="Someone who comes back on another day counts again" />
              <Stat label="Pages per visitor" value={data.totals.visitors ? (data.totals.views / data.totals.visitors).toFixed(1) : "0"} />
            </div>
            <div className="grid gap-3 xl:grid-cols-2">
              <Panel title="Visits per day"><DailyChart data={data.daily} dataKey="views" label="Visits" kind="area" /></Panel>
              <Panel title="Visitors per day"><DailyChart data={data.daily} dataKey="visitors" label="Visitors" kind="bar" /></Panel>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Panel title="Where they came from"><RankList items={data.referrers.map((r) => ({ label: r.referrer, value: r.views }))} empty="No visits in this period." /></Panel>
              <Panel title="Devices"><RankList items={data.devices.map((d) => ({ label: humanize(d.device), value: d.views }))} empty="No visits in this period." /></Panel>
            </div>
            <DataTable query={pages} state={table} columns={columns} empty="No visits in this period." />
          </>
        )}
    </AdminPage>
  );
}
