"use client";

import { StatusBadge } from "@/components/shared/status-badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { hasBookingReceipt } from "@/features/payments/receipt";
import { siteUrl } from "@/lib/site";
import { bookingMessage, whatsappLink } from "@/lib/whatsapp";
import { CartSkeleton } from "@/features/cart/components/cart-view";
import { LinkButton } from "@/components/site/link-button";
import { PayPanel } from "@/features/payments/components/pay-panel";
import { Heading, PanelCard } from "@/components/site/section";
import { useBooking, useCancelBooking, usePayBooking } from "../hooks/use-bookings";

export function BookingView({ bookingRef, token }: { bookingRef: string; token?: string }) {
  const settings = useSettings();
  const booking = useBooking(bookingRef, token);
  const cancel = useCancelBooking(bookingRef, token);
  const pay = usePayBooking(bookingRef, token);
  const b = booking.data;
  const link = b && settings.data ? whatsappLink(settings.data.whatsapp, bookingMessage(b, `${siteUrl}/booking/${b.ref}?t=${b.token}`)) : null;

  if (booking.isPending) return <CartSkeleton />;
  if (!b) {
    return <Heading as="h1" title="We could not open this booking" aside={<><p>{booking.error?.message}. Use the full link from your message, or sign in to see your bookings.</p><LinkButton href="/account/bookings">My bookings</LinkButton></>} />;
  }
  const open = b.status === "pending" || b.status === "confirmed";
  const online = open && b.paymentStatus !== "refunded" && settings.data?.paymentMethods.includes("fapshi");
  const left = b.amountPaid < b.amountDueNow ? b.amountDueNow - b.amountPaid : b.price - b.amountPaid;
  const needsDeposit = Boolean(online) && b.amountPaid < b.amountDueNow;
  const place = settings.data ? [settings.data.address, settings.data.city].filter(Boolean).join(", ") : "";
  return (
    <>
      <Heading as="h1" label={`Booking ${b.ref}`} title={b.status === "cancelled" ? "This booking was cancelled" : `See you soon, ${b.name.split(" ")[0]}`} muted={b.status === "pending" ? (needsDeposit ? "pay your deposit to confirm" : "we will confirm your time soon") : undefined} aside={<StatusBadge status={b.status} className="h-7 px-3 text-sm" />} />
      <PanelCard className="max-w-xl sm:p-8">
        <dl className="space-y-4">
          <div><dt className="text-sm text-foreground/60">Service</dt><dd className="text-xl tracking-tight">{b.serviceName}</dd></div>
          <div><dt className="text-sm text-foreground/60">When</dt><dd className="text-xl tracking-tight">{formatLongDate(b.startsAt)}, {formatTime(b.startsAt)} to {formatTime(b.endsAt)}</dd></div>
          {place && <div><dt className="text-sm text-foreground/60">Where</dt><dd className="text-xl tracking-tight">{place}</dd></div>}
          <div><dt className="text-sm text-foreground/60">Price</dt><dd className="text-xl tracking-tight">{formatPrice(b.price)}{b.amountPaid > 0 && b.amountPaid < b.price && <span className="block text-sm text-foreground/70">{formatPrice(b.price - b.amountPaid)} left to pay</span>}</dd></div>
        </dl>
        {cancel.error && <p role="alert" className="mt-5 rounded-xl bg-card p-3 text-sm text-destructive">{cancel.error.message}</p>}
        <PayPanel kind="booking" payments={b.payments} amountPaid={b.amountPaid} payable={online ? left : 0} label={needsDeposit ? `Pay ${formatPrice(left)} deposit` : `Pay ${formatPrice(left)} online`}
          pay={pay} receiptHref={hasBookingReceipt(b) ? `/receipt/booking/${b.ref}?t=${b.token}` : null} whatsapp={open ? link : null} />
        <div className="mt-2 grid">
          {open ? (
            <AlertDialog>
              <AlertDialogTrigger render={<Button variant="ghost" size="pill" disabled={cancel.isPending} />}>Cancel booking</AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                  <AlertDialogDescription>Your time will be offered to someone else.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={() => cancel.mutate()}>Cancel booking</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : <LinkButton href="/book" className="bg-card">Book again</LinkButton>}
        </div>
      </PanelCard>
    </>
  );
}
