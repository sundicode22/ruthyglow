"use client";

import { useCart } from "./use-cart";
import { useCartProducts } from "@/features/catalog/hooks/use-products";

/** Joins the saved cart with live prices and stock. */
export function useCartDetails() {
  const saved = useCart();
  const products = useCartProducts(saved.map((l) => l.variantId).sort());
  const lines = saved.flatMap((line) => {
    for (const product of products.data ?? []) {
      const variant = product.variants.find((v) => v.id === line.variantId);
      if (variant) {
        return [
          {
            ...line,
            product,
            variant,
            unitPrice: product.price,
            depositPercent: product.isPreorder ? product.depositPercent : 100,
          },
        ];
      }
    }
    return [];
  });
  return {
    lines,
    isEmpty: saved.length === 0,
    isPending: products.isPending && saved.length > 0,
    isError: products.isError,
    retry: products.refetch,
    /** In the cart but no longer sold. */
    missing: products.data && !products.isPlaceholderData ? saved.filter((s) => !lines.some((l) => l.variantId === s.variantId)) : [],
  };
}
