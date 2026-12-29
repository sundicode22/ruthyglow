"use client";

import { Alert02Icon, CheckmarkCircle02Icon, Invoice01Icon, WhatsappIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/shared/icon";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { formatPrice } from "@/lib/format";
import { LinkButton } from "@/components/site/link-button";

type Payment = { id: string; status: string; amount: number };
type Props = {
  kind: "order" | "booking";
  payments: Payment[];
  amountPaid: number;
  /** What can be paid online now. 0 hides the button. */
  payable: number;
  label: string;
  /** The hook that opens the payment page. */
  pay: { mutate: () => void; isPending: boolean; isSuccess: boolean; error: Error | null };
  receiptHref: string | null;
  whatsapp: string | null;
};

/** What to do next about money: pay, wait, or open the receipt. */
export function PayPanel({ kind, payments, amountPaid, payable, label, pay, receiptHref, whatsapp }: Props) {
  const waiting = payments.some((p) => p.status === "pending");
  const failed = !waiting && payable > 0 && payments.some((p) => p.status === "failed");
  return (
    <div className="mt-6 space-y-3">
      {amountPaid > 0 && (
        <Alert role="status" className="rounded-xl border-0 bg-emerald-100 p-4 text-emerald-950"><Icon icon={CheckmarkCircle02Icon} /><AlertTitle className="text-base font-normal">{formatPrice(amountPaid)} received</AlertTitle><AlertDescription className="text-sm text-emerald-950/80">Thank you. Your {kind} is confirmed.</AlertDescription></Alert>
      )}
      {waiting && payable > 0 && (
        <Alert role="status" className="rounded-xl border-0 bg-card p-4"><Spinner /><AlertTitle className="text-base font-normal">Waiting for your payment</AlertTitle><AlertDescription className="text-sm">Approve it on your phone. This page updates by itself.</AlertDescription></Alert>
      )}
      {(failed || pay.error) && (
        <Alert variant="destructive" className="rounded-xl border-0 p-4"><Icon icon={Alert02Icon} /><AlertTitle className="text-base font-normal">{pay.error ? "We could not open the payment" : "The payment did not go through"}</AlertTitle><AlertDescription className="text-sm">{pay.error?.message ?? "Nothing was confirmed. You can try again."}</AlertDescription></Alert>
      )}
      <div className="grid gap-2 pt-2 print:hidden">
        {payable > 0 && <Button size="pill" className="h-12 bg-foreground text-base text-background hover:bg-foreground/85" disabled={pay.isPending || pay.isSuccess} onClick={() => pay.mutate()}>{pay.isPending || pay.isSuccess ? <><Spinner />Opening payment</> : label}</Button>}
        {receiptHref && <LinkButton href={receiptHref} className="bg-card"><Icon icon={Invoice01Icon} />View receipt</LinkButton>}
        {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "ink", size: "pill" })}><Icon icon={WhatsappIcon} />Message us on WhatsApp</a>}
      </div>
    </div>
  );
}
