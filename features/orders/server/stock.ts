import { eq, sql } from "drizzle-orm";
import { schema, type Tx } from "@/server/db";

const { orderItem, productVariant } = schema;

/** Gives an order's items back. Call it once, when the order becomes cancelled. */
export async function releaseStock(tx: Tx, orderId: string) {
  const items = await tx.select().from(orderItem).where(eq(orderItem.orderId, orderId));
  // Always the same row order, so parallel changes cannot block each other.
  for (const item of items.sort((a, b) => (a.variantId ?? "").localeCompare(b.variantId ?? ""))) {
    if (!item.variantId) continue;
    await tx.update(productVariant).set({ stock: sql`${productVariant.stock} + ${item.quantity}` }).where(eq(productVariant.id, item.variantId));
  }
}
