"use client";

import { cn } from "cn";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type Option = { value: string; label: string };
type Props = Omit<React.ComponentProps<typeof SelectTrigger>, "value" | "onChange" | "children"> & {
  value: string | null | undefined;
  onChange: (value: string) => void;
  options: readonly Option[];
  label?: string;
};
/** The select keeps "" for "nothing chosen", so an option such as "Any shape" needs a value of its own inside. */
const NONE = "__none__";

/** shadcn select for a list of options. An option with an empty value means "none" or "any". */
export function Choice({ value, onChange, options, label, disabled, className, ...props }: Props) {
  const items = options.map((o) => ({ ...o, value: o.value || NONE }));
  return (
    <Select items={items} value={value || NONE} onValueChange={(next) => onChange(!next || next === NONE ? "" : String(next))} disabled={disabled}>
      <SelectTrigger aria-label={label} className={cn("h-8! min-w-32 text-sm", className)} {...props}><SelectValue /></SelectTrigger>
      <SelectContent>{items.map((o) => <SelectItem key={o.value} value={o.value} className="text-sm">{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}
