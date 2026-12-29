import { Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { Icon } from "@/components/shared/icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

/** Shows where you are. Finished steps can be opened again when `onSelect` is given. */
export function Stepper({ steps, current, onSelect, label }: { steps: string[]; current: number; onSelect?: (step: number) => void; label: string }) {
  return (
    <nav aria-label={label} className="mb-10">
      <ol className="mb-3 flex justify-between gap-2">
        {steps.map((step, i) => {
          const done = i < current;
          const content = (
            <>
              <Badge variant={i <= current ? "default" : "outline"} className={cn("size-7 rounded-full p-0 text-sm font-normal", i === current && "bg-foreground text-background")}>
                {done ? <Icon icon={Tick02Icon} className="size-4!" /> : i + 1}
              </Badge>
              <span className={cn("text-sm", i !== current && "text-muted-foreground max-sm:sr-only")}>{step}</span>
            </>
          );
          return (
            <li key={step} aria-current={i === current ? "step" : undefined}>
              {done && onSelect ? <Button type="button" variant="ghost" onClick={() => onSelect(i)} className="h-9 gap-2 rounded-full px-1 font-normal sm:pr-3">{content}</Button> : <span className="flex h-9 items-center gap-2 px-1">{content}</span>}
            </li>
          );
        })}
      </ol>
      <Progress value={((current + 1) / steps.length) * 100} aria-label={`Step ${current + 1} of ${steps.length}`} className="[&_[data-slot=progress-indicator]]:bg-foreground" />
    </nav>
  );
}
