import { Badge } from "@/components/ui/badge";
import { humanize } from "@/lib/format";
import { cn } from "cn";

const tone: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  unpaid: "bg-amber-100 text-amber-900",
  deposit_paid: "bg-sky-100 text-sky-900",
  confirmed: "bg-sky-100 text-sky-900",
  preparing: "bg-sky-100 text-sky-900",
  shipped: "bg-indigo-100 text-indigo-900",
  delivered: "bg-emerald-100 text-emerald-900",
  completed: "bg-emerald-100 text-emerald-900",
  paid: "bg-emerald-100 text-emerald-900",
  approved: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-neutral-200 text-neutral-700",
  no_show: "bg-neutral-200 text-neutral-700",
  hidden: "bg-neutral-200 text-neutral-700",
  refunded: "bg-neutral-200 text-neutral-700",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return <Badge className={cn("border-0 font-normal", tone[status], className)}>{humanize(status)}</Badge>;
}
