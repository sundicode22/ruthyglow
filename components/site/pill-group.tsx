"use client";

import { cn } from "cn";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Option = { value: string; label: string; disabled?: boolean };

/** shadcn toggle group as a row of pills, where exactly one can be chosen. */
export function PillGroup({ options, value, onChange, label, className, tone = "ink" }: { options: Option[]; value: string | null; onChange: (value: string) => void; label: string; className?: string; tone?: "ink" | "soft" }) {
  return (
    <ToggleGroup aria-label={label} value={value === null ? [] : [value]} onValueChange={(next) => { if (next[0] !== undefined) onChange(String(next[0])); }} spacing={2} className={cn("flex w-full flex-wrap", className)}>
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} disabled={o.disabled} variant={tone === "ink" ? "outline" : "default"}
          className={cn("h-11 min-w-14 rounded-full! px-4 text-sm font-normal tabular-nums disabled:line-through", tone === "ink" ? "aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background" : "h-9 bg-muted aria-pressed:bg-primary")}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
