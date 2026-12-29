"use client";

import { Delete02Icon, ShoppingBag02Icon } from "@hugeicons/core-free-icons";
import { Photo } from "@/components/shared/photo";
import Link from "next/link";
import { Icon } from "@/components/shared/icon";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { cart } from "@/features/cart/hooks/use-cart";
import { useCartDetails } from "@/features/cart/hooks/use-cart-details";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { formatDate, formatPrice } from "@/lib/format";
import { orderTotals } from "@/features/cart/totals";
import { LinkButton } from "@/components/site/link-button";
import { OrderSummary } from "./order-summary";
import { PanelCard } from "@/components/site/section";
import { Quantity } from "@/features/catalog/components/quantity";

export const CartEmpty = () => (
  <Empty className="py-16">
    <EmptyHeader>
      <EmptyMedia variant="icon" className="size-14 rounded-full"><Icon icon={ShoppingBag02Icon} className="size-6!" /></EmptyMedia>
      <EmptyTitle className="text-xl">Your cart is empty</EmptyTitle>
      <EmptyDescription className="text-sm">Find a set you love and it will wait for you here.</EmptyDescription>
    </EmptyHeader>
    <LinkButton href="/shop">Shop nails</LinkButton>
  </Empty>
);

export const CartSkeleton = () => (
  <div className="grid gap-8 lg:grid-cols-[1fr_22rem]" aria-busy>
    <div className="space-y-4">{[0, 1].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
    <Skeleton className="h-60 rounded-2xl" />
  </div>
);

export function CartView() {
  const { lines, isEmpty, isPending, isError, retry, missing } = useCartDetails();
  const settings = useSettings();
  if (isEmpty) return <CartEmpty />;
  if (isPending) return <CartSkeleton />;
  if (isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p>We could not load your cart. Check your connection and try again.</p>
        <Button size="pill" onClick={() => retry()}>Try again</Button>
      </div>
    );
  }
  const problem = lines.some((l) => l.quantity > l.variant.stock) || missing.length > 0;
  const totals = orderTotals(lines, "pickup", settings.data ?? { deliveryFee: 0, freeDeliveryFrom: 0 });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div>
        {missing.length > 0 && (
          <Alert className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-0 bg-amber-50 p-4 text-sm text-amber-950">
            Something in your cart is no longer sold.
            <Button size="pill" variant="outline" onClick={() => missing.forEach((m) => cart.set(m.variantId, 0))}>Remove it</Button>
          </Alert>
        )}
        <ul className="divide-y">
          {lines.map((line) => (
            <li key={line.variantId} className="flex gap-4 py-5 first:pt-0">
              <Link href={`/shop/${line.product.slug}`} className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-28">
                <Photo src={line.product.images[0]} alt={line.product.name} fill sizes="112px" className="object-cover" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <div className="flex justify-between gap-4">
                  <div>
                    <h2 className="text-lg leading-tight"><Link href={`/shop/${line.product.slug}`}>{line.product.name}</Link></h2>
                    <p className="text-sm text-muted-foreground">
                      Size {line.variant.size}
                      {line.product.isPreorder && line.product.preorderShipDate && `, ships ${formatDate(line.product.preorderShipDate)}`}
                    </p>
                    {line.quantity > line.variant.stock && (
                      <p role="alert" className="mt-1 text-sm text-destructive">{line.variant.stock ? `Only ${line.variant.stock} left` : "Sold out in this size"}</p>
                    )}
                  </div>
                  <p className="shrink-0">{formatPrice(line.unitPrice * line.quantity)}</p>
                </div>
                <div className="flex items-center justify-between">
                  <Quantity label={line.product.name} value={line.quantity} max={Math.min(line.variant.stock, 20)} onChange={(q) => cart.set(line.variantId, q)} />
                  <Button variant="ghost" size="icon-pill" aria-label={`Remove ${line.product.name}`} onClick={() => cart.set(line.variantId, 0)}>
                    <Icon icon={Delete02Icon} />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <PanelCard className="lg:sticky lg:top-20">
        <h2 className="mb-4 text-xl tracking-tight">Summary</h2>
        <OrderSummary totals={totals} delivery="later" />
        {problem || lines.length === 0 ? (
          <p className="mt-6 text-sm">Fix the items marked above to continue.</p>
        ) : (
          <LinkButton href="/checkout" className="mt-6 w-full bg-card">Go to checkout</LinkButton>
        )}
      </PanelCard>
    </div>
  );
}
