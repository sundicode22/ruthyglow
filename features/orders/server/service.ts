import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { OrderStatus, PaymentStatus } from "@/lib/constants";
import { orderTotals } from "@/features/cart/totals";
import type { ListQuery } from "@/lib/list";
import { db, schema } from "@/server/db";
import { between, paginate, search } from "@/server/lib/paginate";
import type { OrderList } from "../schemas";
import { AppError, notFound } from "@/server/lib/errors";
import { makeRef, makeToken, safeEqual } from "@/server/lib/ids";
import { enabledMethods } from "@/features/payments/server/providers";
import { Notify } from "@/features/notifications/server/service";
import { orderPayable, PaymentService } from "@/features/payments/server/service";
import { SettingsService } from "@/features/settings/server/service";
import type { OrderInput } from "./model";
import { releaseStock } from "./stock";

const { order, orderItem, product, productVariant } = schema;

/** What the customer may see about a payment. The gateway reference stays private. */
export const paymentColumns = { id: true, status: true, provider: true, amount: true, paidAt: true, createdAt: true } as const;

const TABS = { pending: ["pending"], progress: ["confirmed", "preparing", "shipped"], delivered: ["delivered"], cancelled: ["cancelled"] } satisfies Record<string, OrderStatus[]>;
const loadOrders = (ids: string[]) => db.query.order.findMany({ where: inArray(order.id, ids), with: { items: true } });

export const OrderService = {
  async create(input: OrderInput, userId: string | null) {
    const settings = await SettingsService.get();
    if (!enabledMethods(settings).includes(input.paymentMethod)) throw new AppError("This payment method is not available");
    if (input.deliveryMethod === "delivery" && !(input.city?.trim() && input.address?.trim())) {
      throw new AppError("Enter the city and address for delivery");
    }
    // Join repeated lines and sort, so parallel orders always lock rows in the same order.
    const wanted = new Map<string, number>();
    for (const i of input.items) wanted.set(i.variantId, (wanted.get(i.variantId) ?? 0) + i.quantity);
    const ids = [...wanted.keys()].sort();

    return db.transaction(async (tx) => {
      const rows = await tx
        .select({ variant: productVariant, product })
        .from(productVariant)
        .innerJoin(product, eq(product.id, productVariant.productId))
        .where(and(inArray(productVariant.id, ids), eq(product.active, true)));
      const byId = new Map(rows.map((r) => [r.variant.id, r]));

      const lines = [];
      for (const id of ids) {
        const row = byId.get(id);
        const quantity = wanted.get(id)!;
        if (!row) throw new AppError("An item in your cart is no longer available. Please remove it.", 409);
        const [reserved] = await tx
          .update(productVariant)
          .set({ stock: sql`${productVariant.stock} - ${quantity}` })
          .where(and(eq(productVariant.id, id), gte(productVariant.stock, quantity)))
          .returning({ id: productVariant.id });
        if (!reserved) {
          throw new AppError(`Not enough left of ${row.product.name} in size ${row.variant.size}.`, 409);
        }
        lines.push({
          productId: row.product.id,
          variantId: id,
          name: row.product.name,
          image: row.product.images[0] ?? null,
          size: row.variant.size,
          unitPrice: row.product.price,
          quantity,
          isPreorder: row.product.isPreorder,
          shipDate: row.product.preorderShipDate,
          depositPercent: row.product.isPreorder ? row.product.depositPercent : 100,
        });
      }

      const totals = orderTotals(lines, input.deliveryMethod, settings);
      const [created] = await tx
        .insert(order)
        .values({
          ref: makeRef("RG"),
          token: makeToken(),
          userId,
          name: input.name.trim(),
          phone: input.phone.trim(),
          email: input.email,
          deliveryMethod: input.deliveryMethod,
          city: input.deliveryMethod === "delivery" ? input.city : null,
          address: input.deliveryMethod === "delivery" ? input.address : null,
          note: input.note,
          paymentMethod: input.paymentMethod,
          hasPreorder: lines.some((l) => l.isPreorder),
          ...totals,
        })
        .returning();
      await tx.insert(orderItem).values(
        lines.map(({ depositPercent: _deposit, ...line }) => ({ ...line, orderId: created.id })),
      );
      return created;
    });
  },

  async view(ref: string, token: string | undefined, viewer: { id: string; role?: string | null } | null) {
    const find = () =>
      db.query.order.findFirst({
        where: eq(order.ref, ref),
        with: { items: true, payments: { columns: paymentColumns } },
      });
    const found = await find();
    const allowed =
      found &&
      ((token && safeEqual(token, found.token)) ||
        (viewer && (viewer.role === "admin" || viewer.id === found.userId)));
    if (!found || !allowed) throw notFound("Order");
    if (found.payments.some((p) => p.status === "pending" || p.status === "failed")) {
      await PaymentService.syncAll(orderPayable(found));
      return (await find())!;
    }
    return found;
  },

  listForUser: (userId: string, query: ListQuery) =>
    paginate({ table: order, query, where: eq(order.userId, userId), usual: [desc(order.createdAt)], load: loadOrders }),

  listAll: (query: OrderList) =>
    paginate({
      table: order,
      query,
      where: and(
        query.tab && inArray(order.status, TABS[query.tab]),
        query.payment && eq(order.paymentStatus, query.payment),
        query.preorders ? eq(order.hasPreorder, true) : undefined,
        between(order.createdAt, query.from, query.to),
        search(query.q, order.ref, order.name, order.phone, order.email, order.city, (like) => sql`exists (select 1 from order_item i where i.order_id = ${order.id} and i.name ilike ${like})`),
      ),
      sorts: {
        ref: order.createdAt, name: order.name, total: order.total, paymentStatus: order.paymentStatus, status: order.status,
        ship: sql`(select max(i.ship_date) from order_item i where i.order_id = ${order.id})`, left: sql`${order.total} - ${order.amountPaid}`,
      },
      usual: [desc(order.createdAt)],
      load: loadOrders,
    }),

  async one(id: string) {
    const [row] = await loadOrders([id]);
    if (!row) throw notFound("Order");
    return row;
  },

  async update(id: string, change: { status?: OrderStatus; paymentStatus?: PaymentStatus }) {
    const result = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(order).where(eq(order.id, id)).for("update");
      if (!current) throw notFound("Order");
      if (current.status === "cancelled" && change.status && change.status !== "cancelled") {
        throw new AppError("A cancelled order cannot be reopened: its stock was already released.", 409);
      }
      if (change.status === "cancelled" && current.status !== "cancelled") await releaseStock(tx, id);
      const paid = change.paymentStatus
        ? await PaymentService.manual(tx, orderPayable(current), change.paymentStatus)
        : { amountPaid: current.amountPaid, received: null };
      const [saved] = await tx
        .update(order)
        .set({ ...change, amountPaid: paid.amountPaid })
        .where(eq(order.id, id))
        .returning();
      return { saved, received: paid.received, statusChanged: Boolean(change.status) && change.status !== current.status };
    });
    if (result.received) await Notify.paymentReceived("order", id, result.received);
    if (result.statusChanged) await Notify.statusChanged("order", id, result.saved.status);
    return result.saved;
  },
};
