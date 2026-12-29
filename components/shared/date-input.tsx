"use client";

import { Calendar03Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { format } from "date-fns";
import { useState } from "react";
import type { Matcher } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatDate } from "@/lib/format";
import { Choice } from "./choice";
import { Icon } from "./icon";

/** Days travel as "2027-01-20". The calendar works with dates on this device. */
const toDate = (day: string | null | undefined) => (day ? new Date(`${day}T00:00:00`) : undefined);
const toDay = (date: Date | undefined) => (date ? format(date, "yyyy-MM-dd") : "");
const show = (day: string) => formatDate(`${day}T12:00:00Z`);

type Trigger = Omit<React.ComponentProps<typeof Button>, "value" | "onChange">;
const trigger = "h-10 justify-start gap-2 bg-input/20 px-3 text-sm font-normal data-[empty=true]:text-muted-foreground aria-invalid:border-destructive";

/** shadcn date picker: a button that opens a calendar. */
export function DateInput({ value, onChange, disabledDays, className, ...props }: Trigger & { value: string | null | undefined; onChange: (day: string) => void; disabledDays?: Matcher | Matcher[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button type="button" variant="outline" data-empty={!value} className={cn(trigger, "w-full", className)} {...props} />}>
        <Icon icon={Calendar03Icon} />{value ? show(value) : "Choose a day"}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <Calendar mode="single" autoFocus selected={toDate(value)} defaultMonth={toDate(value)} disabled={disabledDays} onSelect={(date) => { onChange(toDay(date)); setOpen(false); }} />
      </PopoverContent>
    </Popover>
  );
}

/** A first and a last day. Either can be empty. */
export function DateRangeInput({ from, to, onChange, label }: { from?: string; to?: string; onChange: (range: { from?: string; to?: string }) => void; label: string }) {
  const chosen = from || to;
  return (
    <span className="flex">
      <Popover>
        <PopoverTrigger render={<Button type="button" variant="outline" aria-label={label} data-empty={!chosen} className={cn(trigger, chosen && "rounded-r-none")} />}>
          <Icon icon={Calendar03Icon} />{!chosen ? "Any day" : from && to && from !== to ? `${show(from)} to ${show(to)}` : show((from || to)!)}
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-2">
          <Calendar mode="range" autoFocus selected={{ from: toDate(from), to: toDate(to) }} defaultMonth={toDate(from)} onSelect={(range) => onChange({ from: toDay(range?.from) || undefined, to: toDay(range?.to ?? range?.from) || undefined })} />
        </PopoverContent>
      </Popover>
      {chosen && <Button type="button" variant="outline" size="icon-lg" aria-label="Any day" className="size-10 rounded-l-none border-l-0" onClick={() => onChange({ from: undefined, to: undefined })}><Icon icon={Cancel01Icon} /></Button>}
    </span>
  );
}

const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

/** Times in half hours. A time that was saved earlier and falls in between stays in the list. */
export function TimeInput({ value, ...props }: Omit<React.ComponentProps<typeof Choice>, "options" | "value"> & { value: string }) {
  const times = HALF_HOURS.includes(value) || !value ? HALF_HOURS : [...HALF_HOURS, value].sort();
  return <Choice value={value} options={times.map((t) => ({ value: t, label: t }))} {...props} />;
}
