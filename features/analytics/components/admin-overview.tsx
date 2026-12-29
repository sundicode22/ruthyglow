"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/shared/icon";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { formatDateTime, formatNumber, formatPrice } from "@/lib/format";
import { DailyChart, Panel, RangeSelect, Stat } from "@/components/admin/charts";
import { AdminPage } from "@/components/admin/page";
import { useOverview } from "../hooks/use-analytics";

export function Overview() {
  const [days, setDays] = useState(30);
  const settings = useSettings();
  const { data, error, refetch } = useOverview(days);
  return (
    <AdminPage title="Overview" text="Sales, bookings and visits" action={<RangeSelect days={days} onChange={setDays} />}>
      {settings.data && !settings.data.whatsapp && (
        <Alert className="flex flex-wrap items-center gap-3 rounded-2xl border-0 bg-amber-50 p-4 text-sm text-amber-950">
          <Icon icon={Alert02Icon} className="size-5" />
          <p className="flex-1">Add your WhatsApp number. Until then, customers have to pick the contact themselves when they order.</p>
          <Link href="/admin/settings" className={buttonVariants({ variant: "outline", size: "lg" })}>Add number</Link>
        </Alert>
      )}
      {error && !data ? <div className="space-y-3 text-sm"><p>{error.message}</p><Button size="lg" onClick={() => refetch()}>Try again</Button></div>
        : !data ? <Skeleton className="h-[60vh] rounded-2xl" />
        : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Ordered" value={formatPrice(data.sales.ordered)} note={`${formatPrice(data.sales.collected)} received`} />
              <Stat label="Orders" value={formatNumber(data.sales.orders)} note={`${data.sales.pending} to confirm, ${data.sales.preorders} with pre-orders`} />
              <Stat label="Bookings" value={formatNumber(data.bookings.bookings)} note={`${data.bookings.toConfirm} to confirm`} />
              <Stat label="Page visits" value={formatNumber(data.visits.views)} note={`${formatNumber(data.visits.visitors)} daily visitors`} />
            </div>
            <div className="grid gap-3 xl:grid-cols-2">
              <Panel title="Ordered per day, FCFA"><DailyChart data={data.daily} dataKey="ordered" label="Ordered" kind="bar" /></Panel>
              <Panel title="Page visits per day"><DailyChart data={data.daily} dataKey="views" label="Visits" kind="area" /></Panel>
            </div>
            <div className="grid gap-3 xl:grid-cols-2">
              <Panel title="Next bookings" action={<Link href="/admin/bookings" className="text-sm underline underline-offset-4">All bookings</Link>}>
                {data.upcoming.length ? (
                  <ul className="divide-y text-sm">{data.upcoming.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-2.5"><span><span className="block">{b.name}, {b.serviceName}</span><span className="text-muted-foreground">{formatDateTime(b.startsAt)}</span></span><StatusBadge status={b.status} /></li>)}</ul>
                ) : <p className="py-4 text-sm text-muted-foreground">No bookings ahead.</p>}
              </Panel>
              <Panel title="Low stock" action={<Link href="/admin/products" className="text-sm underline underline-offset-4">All products</Link>}>
                {data.lowStock.length ? (
                  <ul className="divide-y text-sm">{data.lowStock.map((v) => <li key={v.id} className="flex justify-between gap-3 py-2.5"><span>{v.name}, size {v.size}</span><span>{v.stock ? `${v.stock} left` : "Sold out"}</span></li>)}</ul>
                ) : <p className="py-4 text-sm text-muted-foreground">Every size has more than two left.</p>}
              </Panel>
            </div>
          </>
        )}
    </AdminPage>
  );
}
