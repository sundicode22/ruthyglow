"use client";

import { cn } from "cn";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import { Choice } from "@/components/shared/choice";

export const DAYS = [7, 30, 90];
export const RangeSelect = ({ days, onChange }: { days: number; onChange: (d: number) => void }) => (
  <Choice label="Period" value={String(days)} onChange={(d) => onChange(Number(d))} options={DAYS.map((d) => ({ value: String(d), label: `Last ${d} days` }))} />
);

const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const day = (value: unknown) => short.format(new Date(`${String(value)}T00:00:00Z`));
const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

type Point = { day: string } & Record<string, number | string>;

/** One measure, one axis. */
export function DailyChart({ data, dataKey, label, kind }: { data: Point[]; dataKey: string; label: string; kind: "area" | "bar" }) {
  const Chart = kind === "area" ? AreaChart : BarChart;
  return (
    <ChartContainer config={{ [dataKey]: { label, color: "var(--chart-1)" } }} className="aspect-auto h-60 w-full">
      <Chart data={data} margin={{ left: 0, right: 12, top: 8 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={36} tickFormatter={day} />
        <YAxis width={40} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={(v: number) => compact.format(v)} />
        <ChartTooltip cursor={kind === "area" ? undefined : { fill: "var(--muted)" }} content={<ChartTooltipContent labelFormatter={(_, p) => day(p?.[0]?.payload?.day)} />} />
        {kind === "area"
          ? <Area dataKey={dataKey} type="linear" stroke="var(--chart-1)" strokeWidth={2} fill="var(--chart-1)" fillOpacity={0.1} isAnimationActive={false} activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }} />
          : <Bar dataKey={dataKey} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />}
      </Chart>
    </ChartContainer>
  );
}

/** Ranked list with a bar behind each value. Also readable as plain text. */
export function RankList({ items, empty }: { items: { label: string; value: number }[]; empty: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="py-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3 text-sm">
      {items.map((i) => (
        <li key={i.label}>
          <Progress value={(i.value / max) * 100} className="[&_[data-slot=progress-indicator]]:bg-chart-1">
            <ProgressLabel className="min-w-0 truncate text-sm font-normal" title={i.label}>{i.label}</ProgressLabel>
            <span className="ml-auto text-sm tabular-nums">{i.value.toLocaleString("en-US")}</span>
          </Progress>
        </li>
      ))}
    </ul>
  );
}
export const Panel = ({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <Card className={cn("min-w-0 rounded-2xl text-sm", className)}>
    <CardHeader><CardTitle className="text-base font-normal"><h2>{title}</h2></CardTitle>{action && <CardAction>{action}</CardAction>}</CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);
export const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <Card className="gap-1 rounded-2xl bg-primary px-5 text-sm ring-0">
    <CardDescription className="text-sm text-foreground/70">{label}</CardDescription>
    <CardTitle className="text-3xl font-normal tracking-tight">{value}</CardTitle>
    {note && <CardDescription className="text-sm text-foreground/70">{note}</CardDescription>}
  </Card>
);
