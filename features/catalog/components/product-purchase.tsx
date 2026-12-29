"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { cart } from "@/features/cart/hooks/use-cart";
import { formatDate, formatPrice } from "@/lib/format";
import type { Product } from "@/features/catalog/server/queries";
import { PillGroup } from "@/components/site/pill-group";
import { Quantity } from "./quantity";

export function ProductPurchase({ product }: { product: Product }) {
  const router = useRouter();
  const [variantId, setVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId);
  const soldOut = product.variants.every((v) => v.stock === 0);
  const deposit = Math.ceil((product.price * quantity * product.depositPercent) / 100);

  const add = () => {
    if (!variant) return toast.error("Choose a size first");
    cart.add(variant.id, quantity, variant.stock);
    toast.success(`${product.name} is in your cart`, { action: { label: "View cart", onClick: () => router.push("/cart") } });
  };

  return (
    <div className="mt-6 space-y-5">
      {product.isPreorder && (
        <Alert className="rounded-2xl border-0 bg-primary p-4"><AlertDescription className="text-sm leading-relaxed text-foreground">
          This is a pre-order.
          {product.preorderShipDate && ` We expect to ship it on ${formatDate(product.preorderShipDate)}.`}
          {product.depositPercent < 100 && ` Pay ${formatPrice(deposit)} now and ${formatPrice(product.price * quantity - deposit)} before delivery.`}
        </AlertDescription></Alert>
      )}
      <FieldSet className="gap-0">
        <FieldLegend className="mb-2 flex w-full items-center justify-between text-sm font-normal">
          Size
          <Link href="/size-guide" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">Find my size</Link>
        </FieldLegend>
        <PillGroup label="Size" value={variantId} onChange={(v) => { setVariantId(v); setQuantity(1); }} options={product.variants.map((v) => ({ value: v.id, label: v.size, disabled: v.stock === 0 }))} />
        {variant && variant.stock <= 3 && <p className="mt-2 text-sm text-muted-foreground">Only {variant.stock} left in this size</p>}
      </FieldSet>
      <div className="flex flex-wrap items-center gap-2">
        <Quantity label={product.name} value={quantity} max={Math.min(variant?.stock ?? 1, 20)} onChange={setQuantity} />
        <Button size="pill" className="flex-1" disabled={soldOut} onClick={add}>
          {soldOut ? "Sold out" : product.isPreorder ? "Pre-order this set" : "Add to cart"}
        </Button>
      </div>
    </div>
  );
}
