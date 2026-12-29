import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/shared/icon";
import { Button } from "@/components/ui/button";

export function Quantity({ value, max, onChange, label }: { value: number; max: number; onChange: (value: number) => void; label: string }) {
  return (
    <div role="group" aria-label={`Quantity of ${label}`} className="inline-flex h-10 items-center rounded-full border">
      <Button variant="ghost" size="icon-pill" aria-label="One less" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Icon icon={MinusSignIcon} className="size-4!" />
      </Button>
      <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">{value}</span>
      <Button variant="ghost" size="icon-pill" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon icon={PlusSignIcon} className="size-4!" />
      </Button>
    </div>
  );
}
