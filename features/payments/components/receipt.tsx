"use client";

import { ArrowLeft02Icon, PrinterIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/shared/icon";
import { LogoFull } from "@/components/shared/logo-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSettings } from "@/features/settings/hooks/use-settings";
import type { Content } from "@/features/content/registry";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { providerName, receiptNumber } from "@/features/payments/receipt";
import { LinkButton } from "@/components/site/link-button";
import { Heading } from "@/components/site/section";
import { useReceipt } from "../hooks/use-receipt";

export function ReceiptView({ kind, reference, token, content }: { kind: "order" | "booking"; reference: string; token?: string; content: Content<"receipt"> }) {
  const settings = useSettings();
  const query = useReceipt(kind, reference, token);
  const r = query.data;
  if (query.isPending) return <Skeleton className="mx-auto h-[44rem] max-w-xl rounded-2xl" />;
  if (!r || !r.ready) {
    const back = `/${kind}/${reference}${token ? `?t=${token}` : ""}`;
    return <Heading as="h1" title={r ? "Your receipt is not ready yet" : "We could not open this receipt"} aside={<><p>{r ? `It appears here as soon as ${kind === "order" ? "your payment" : "your booking"} is confirmed.` : `${query.error?.message}. Use the full link from your email.`}</p><LinkButton href={back}>See the {kind}</LinkButton></>} />;
  }
  const s = settings.data;
  const left = r.total - r.amountPaid;
  const state = r.refunded ? "Refunded" : left <= 0 ? "Paid in full" : r.amountPaid > 0 ? "Part paid" : "Confirmed";
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex justify-between gap-2 print:hidden">
        <LinkButton href={`/${kind}/${r.ref}?t=${r.token}`} variant="ghost"><Icon icon={ArrowLeft02Icon} />Back</LinkButton>
        <Button size="pill" onClick={() => window.print()}><Icon icon={PrinterIcon} />Print or save as PDF</Button>
      </div>
      <Card className="gap-0 rounded-2xl p-0 text-base ring-foreground/15 print:ring-0">
        <div className="bg-panel p-6 print:[print-color-adjust:exact] sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <LogoFull className="h-8 w-auto" />
            <Badge className="h-7 bg-foreground px-3 text-sm font-normal text-background print:[print-color-adjust:exact]">{state}</Badge>
          </div>
          <h1 className="mt-10 text-sm text-foreground/65">Receipt {receiptNumber(r.ref)}</h1>
          <p className="text-5xl tracking-tight">{formatPrice(r.amountPaid)}</p>
          <p className="mt-1 text-foreground/75">{r.amountPaid ? `received on ${formatDate(r.issued)}` : `confirmed on ${formatDate(r.issued)}, to pay at the studio`}</p>
        </div>
        <div className="space-y-6 p-6 sm:p-8">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div><dt className="text-muted-foreground">For</dt><dd className="text-base">{r.name}</dd><dd>{r.phone}</dd>{r.email && <dd className="wrap-anywhere">{r.email}</dd>}</div>
            <div><dt className="text-muted-foreground">{kind === "order" ? "Order" : "Booking"}</dt><dd className="text-base">{r.ref}</dd></div>
            {r.extra.map(([k, v]) => <div key={k} className="col-span-2"><dt className="text-muted-foreground">{k}</dt><dd className="text-base">{v}</dd></div>)}
          </dl>
          <Table className="text-base">
            <TableHeader><TableRow className="hover:bg-transparent"><TableHead className="px-0">Item</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="px-0 text-right">Amount</TableHead></TableRow></TableHeader>
            <TableBody>
              {r.lines.map((l) => <TableRow key={l.id} className="hover:bg-transparent"><TableCell className="px-0 py-3 whitespace-normal">{l.name}<span className="block text-sm text-muted-foreground">{l.detail}</span></TableCell><TableCell className="py-3 text-right align-top tabular-nums">{l.quantity}</TableCell><TableCell className="px-0 py-3 text-right align-top tabular-nums">{formatPrice(l.amount)}</TableCell></TableRow>)}
              {r.fee && <TableRow className="hover:bg-transparent"><TableCell className="px-0 py-3" colSpan={2}>{r.fee.label}</TableCell><TableCell className="px-0 text-right tabular-nums">{r.fee.amount ? formatPrice(r.fee.amount) : "Free"}</TableCell></TableRow>}
            </TableBody>
          </Table>
          <dl className="space-y-2">
            <div className="flex justify-between text-xl tracking-tight"><dt>Total</dt><dd className="tabular-nums">{formatPrice(r.total)}</dd></div>
            {r.payments.map((p) => <div key={p.id} className="flex justify-between gap-4 text-sm text-muted-foreground"><dt>{providerName(p.provider)}, {formatDateTime(p.at)}</dt><dd className="tabular-nums">{formatPrice(p.amount)}</dd></div>)}
            {!r.refunded && left > 0 && <div className="flex justify-between"><dt>Left to pay</dt><dd className="tabular-nums">{formatPrice(left)}</dd></div>}
          </dl>
          <Separator />
          <div className="text-sm text-muted-foreground"><p className="text-base text-foreground">{content.thanks}</p><p>{content.note}</p>
            {s && <p className="mt-3">{[s.address, s.city, s.phone || s.whatsapp, s.email].filter(Boolean).join(" · ")}</p>}
          </div>
        </div>
      </Card>
    </div>
  );
}
