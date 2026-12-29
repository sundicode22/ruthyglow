"use client";

import { Photo } from "@/components/shared/photo";
import { StatusBadge } from "@/components/shared/status-badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { useWhatsappRedirect } from "@/features/orders/hooks/use-whatsapp-redirect";
import { formatDate, formatPrice } from "@/lib/format";
import { hasOrderReceipt } from "@/features/payments/receipt";
import { siteUrl } from "@/lib/site";
import { orderMessage, whatsappLink } from "@/lib/whatsapp";
import { CartSkeleton } from "@/features/cart/components/cart-view";
import { LinkButton } from "@/components/site/link-button";
import { OrderSummary } from "@/features/cart/components/order-summary";
import { PayPanel } from "@/features/payments/components/pay-panel";
import { Heading, PanelCard } from "@/components/site/section";
import { Stepper } from "@/components/site/stepper";
import { useOrder, usePayOrder } from "../hooks/use-orders";

const PROGRESS = ["pending", "confirmed", "preparing", "shipped", "delivered"];

export function OrderView({ orderRef, token }: { orderRef: string; token?: string }) {
  const settings = useSettings();
  const order = useOrder(orderRef, token);
  const pay = usePayOrder(orderRef, token);
  const o = order.data;
  const link = o && settings.data ? whatsappLink(settings.data.whatsapp, orderMessage(o, `${siteUrl}/order/${o.ref}?t=${o.token}`)) : null;
  useWhatsappRedirect(link);

  if (order.isPending) return <CartSkeleton />;
  if (!o) {
    return <Heading as="h1" title="We could not open this order" aside={<><p>{order.error?.message}. Use the full link from your message, or sign in to see your orders.</p><LinkButton href="/account/orders">My orders</LinkButton></>} />;
  }
  const left = o.amountPaid < o.amountDueNow ? o.amountDueNow - o.amountPaid : o.total - o.amountPaid;
  const cancelled = o.status === "cancelled";
  const canPay = !cancelled && o.paymentStatus !== "refunded" && settings.data?.paymentMethods.includes("fapshi");
  const pickup = o.deliveryMethod === "pickup";

  return (
    <>
      <Heading as="h1" label={`Order ${o.ref}`} title={cancelled ? "This order was cancelled" : `Thank you, ${o.name.split(" ")[0]}`}
        muted={o.status === "pending" ? (o.paymentMethod === "fapshi" ? "one last step: your payment" : "one last step on WhatsApp") : undefined}
        aside={<StatusBadge status={o.paymentStatus} className="h-7 px-3 text-sm" />} />
      {!cancelled && <Stepper label="Order progress" steps={["Received", "Confirmed", "Being made ready", pickup ? "Ready to collect" : "On its way", pickup ? "Collected" : "Delivered"]} current={PROGRESS.indexOf(o.status)} />}
      <div className="grid gap-8 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <ItemGroup className="gap-5">
          {o.items.map((item) => (
            <Item key={item.id} className="flex-nowrap gap-4 border-0 p-0">
              <ItemMedia variant="image" className="relative size-20 overflow-hidden rounded-xl bg-muted">{item.image && <Photo src={item.image} alt="" fill sizes="80px" className="object-cover" />}</ItemMedia>
              <ItemContent><ItemTitle className="text-lg font-normal">{item.name}</ItemTitle><ItemDescription className="text-sm">{item.quantity} × size {item.size}{item.isPreorder && item.shipDate && `, ships ${formatDate(item.shipDate)}`}</ItemDescription></ItemContent>
              <ItemActions className="text-base">{formatPrice(item.unitPrice * item.quantity)}</ItemActions>
            </Item>
          ))}
        </ItemGroup>
        <PanelCard>
          <OrderSummary totals={o} delivery={o.deliveryMethod} />
          {o.address && <p className="mt-4 text-sm text-foreground/75">Delivering to {[o.address, o.city].filter(Boolean).join(", ")}</p>}
          <PayPanel kind="order" payments={o.payments} amountPaid={o.amountPaid} payable={canPay ? left : 0} label={`${o.amountPaid ? "Pay the rest: " : "Pay "}${formatPrice(left)}`}
            pay={pay} receiptHref={hasOrderReceipt(o) ? `/receipt/order/${o.ref}?t=${o.token}` : null} whatsapp={link} />
        </PanelCard>
      </div>
    </>
  );
}
