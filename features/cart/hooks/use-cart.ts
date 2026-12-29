"use client";

import { useSyncExternalStore } from "react";

export type CartLine = { variantId: string; quantity: number };

const KEY = "ruthyglow.cart";
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY };

function read(): CartLine[] {
  const raw = localStorage.getItem(KEY);
  if (raw === cache.raw) return cache.lines;
  let lines = EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(parsed)) {
      lines = parsed.filter((l) => typeof l?.variantId === "string" && Number.isInteger(l?.quantity) && l.quantity > 0);
    }
  } catch {
    // Damaged storage: start with an empty cart.
  }
  cache = { raw, lines };
  return lines;
}

function write(lines: CartLine[]) {
  localStorage.setItem(KEY, JSON.stringify(lines));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export const cart = {
  add(variantId: string, quantity: number, max: number) {
    const lines = read();
    const current = lines.find((l) => l.variantId === variantId)?.quantity ?? 0;
    this.set(variantId, Math.min(current + quantity, max, 20));
  },
  set(variantId: string, quantity: number) {
    const lines = read();
    if (quantity <= 0) return write(lines.filter((l) => l.variantId !== variantId));
    write(
      lines.some((l) => l.variantId === variantId)
        ? lines.map((l) => (l.variantId === variantId ? { variantId, quantity } : l))
        : [...lines, { variantId, quantity }],
    );
  },
  clear: () => write([]),
};

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const useCartCount = () => useCart().reduce((sum, l) => sum + l.quantity, 0);
