import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ------------------------------ Better Auth ------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("customer"),
  phone: text("phone"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* --------------------------------- Shop ---------------------------------- */

export const category = pgTable("category", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  image: text("image"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

/** All money columns are whole XAF: the currency has no decimals. */
export const product = pgTable(
  "product",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    tagline: text("tagline").notNull().default(""),
    description: text("description").notNull().default(""),
    price: integer("price").notNull(),
    compareAtPrice: integer("compare_at_price"),
    images: text("images").array().notNull().default(sql`'{}'::text[]`),
    categoryId: text("category_id").references(() => category.id, { onDelete: "set null" }),
    shape: text("shape"),
    length: text("length"),
    finish: text("finish"),
    isPreorder: boolean("is_preorder").notNull().default(false),
    preorderShipDate: date("preorder_ship_date"),
    /** Share of the price due when ordering. 100 means full payment. */
    depositPercent: integer("deposit_percent").notNull().default(100),
    featured: boolean("featured").notNull().default(false),
    active: boolean("active").notNull().default(true),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("product_category_idx").on(t.categoryId), index("product_active_idx").on(t.active)],
);

/** One row per size. For pre-orders `stock` is the number of slots left. */
export const productVariant = pgTable(
  "product_variant",
  {
    id: id(),
    productId: text("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    stock: integer("stock").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("variant_product_size_idx").on(t.productId, t.size)],
);

export const orderStatus = pgEnum("order_status", [
  "pending",
  "confirmed",
  "preparing",
  "shipped",
  "delivered",
  "cancelled",
]);
export const paymentStatus = pgEnum("payment_status", [
  "unpaid",
  "deposit_paid",
  "paid",
  "refunded",
]);

export const order = pgTable(
  "order",
  {
    id: id(),
    ref: text("ref").notNull().unique(),
    /** Secret in the confirmation link, so guests can open their own order only. */
    token: text("token").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    deliveryMethod: text("delivery_method", { enum: ["delivery", "pickup"] }).notNull(),
    city: text("city"),
    address: text("address"),
    note: text("note"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull().default(0),
    total: integer("total").notNull(),
    amountDueNow: integer("amount_due_now").notNull(),
    amountPaid: integer("amount_paid").notNull().default(0),
    hasPreorder: boolean("has_preorder").notNull().default(false),
    status: orderStatus("status").notNull().default("pending"),
    paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
    paymentMethod: text("payment_method", { enum: ["whatsapp", "fapshi"] }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("order_user_idx").on(t.userId),
    index("order_created_idx").on(t.createdAt),
    index("order_status_idx").on(t.status),
  ],
);

export const orderItem = pgTable(
  "order_item",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => order.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => product.id, { onDelete: "set null" }),
    variantId: text("variant_id").references(() => productVariant.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    image: text("image"),
    size: text("size").notNull(),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    isPreorder: boolean("is_preorder").notNull().default(false),
    shipDate: date("ship_date"),
  },
  (t) => [index("order_item_order_idx").on(t.orderId)],
);

export const payment = pgTable(
  "payment",
  {
    id: id(),
    /** A payment belongs to an order or to a booking. */
    orderId: text("order_id").references(() => order.id, { onDelete: "cascade" }),
    bookingId: text("booking_id").references(() => booking.id, { onDelete: "cascade" }),
    /** "fapshi", or "manual" when the studio marks something as paid. */
    provider: text("provider").notNull(),
    providerRef: text("provider_ref").unique(),
    link: text("link"),
    amount: integer("amount").notNull(),
    status: text("status", { enum: ["pending", "successful", "failed", "expired"] })
      .notNull()
      .default("pending"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("payment_order_idx").on(t.orderId),
    index("payment_booking_idx").on(t.bookingId),
    check("payment_one_target", sql`num_nonnulls(${t.orderId}, ${t.bookingId}) = 1`),
  ],
);

/* -------------------------------- Booking -------------------------------- */

export const service = pgTable("service", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  group: text("group").notNull(),
  summary: text("summary").notNull().default(""),
  description: text("description").notNull().default(""),
  includes: text("includes").array().notNull().default(sql`'{}'::text[]`),
  price: integer("price").notNull(),
  priceFrom: boolean("price_from").notNull().default(false),
  durationMinutes: integer("duration_minutes").notNull(),
  image: text("image").notNull(),
  featured: boolean("featured").notNull().default(false),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const bookingStatus = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
]);

export const booking = pgTable(
  "booking",
  {
    id: id(),
    ref: text("ref").notNull().unique(),
    token: text("token").notNull(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    serviceName: text("service_name").notNull(),
    price: integer("price").notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    note: text("note"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: bookingStatus("status").notNull().default("pending"),
    amountDueNow: integer("amount_due_now").notNull().default(0),
    amountPaid: integer("amount_paid").notNull().default(0),
    paymentStatus: paymentStatus("payment_status").notNull().default("unpaid"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("booking_starts_idx").on(t.startsAt), index("booking_user_idx").on(t.userId)],
);

/** Days the studio is closed on top of the weekly opening hours. */
export const closedDate = pgTable("closed_date", {
  date: date("date").primaryKey(),
  reason: text("reason").notNull().default(""),
});

/* -------------------------------- Content -------------------------------- */

export const galleryItem = pgTable("gallery_item", {
  id: id(),
  title: text("title").notNull(),
  caption: text("caption").notNull().default(""),
  image: text("image").notNull(),
  tag: text("tag").notNull().default("Nail art"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const review = pgTable("review", {
  id: id(),
  name: text("name").notNull(),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  productId: text("product_id").references(() => product.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["pending", "approved", "hidden"] })
    .notNull()
    .default("pending"),
  /** Placeholder text from the seed. Labelled on the site and kept out of structured data. */
  isSample: boolean("is_sample").notNull().default(false),
  createdAt: createdAt(),
});

export const subscriber = pgTable("subscriber", {
  id: id(),
  email: text("email").notNull().unique(),
  createdAt: createdAt(),
});

export const contactMessage = pgTable("contact_message", {
  id: id(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  message: text("message").notNull(),
  handled: boolean("handled").notNull().default(false),
  createdAt: createdAt(),
});

/* ------------------------------- Analytics ------------------------------- */

export const pageView = pgTable(
  "page_view",
  {
    id: id(),
    path: text("path").notNull(),
    referrer: text("referrer"),
    device: text("device", { enum: ["mobile", "tablet", "desktop"] }).notNull(),
    /** Hash that changes every day: counts visitors without identifying or following them. */
    visitor: text("visitor").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("page_view_created_idx").on(t.createdAt), index("page_view_path_idx").on(t.path)],
);

/* ------------------------------- Rate limits ------------------------------ */

/** Attempts per hashed visitor or email. See `server/lib/rate-limit.ts`. */
export const rateLimit = pgTable(
  "rate_limit",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limit_reset_idx").on(t.resetAt)],
);

/* -------------------------------- Settings -------------------------------- */

export type OpeningHours = { open: string; close: string } | null;
export type StoreSettings = {
  whatsapp: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;
  instagram: string;
  tiktok: string;
  facebook: string;
  deliveryFee: number;
  freeDeliveryFrom: number;
  /** How many clients can be served at the same time. */
  bookingCapacity: number;
  /** Share of the price paid online when booking. 0 means everything is paid at the studio. */
  bookingDepositPercent: number;
  /** Offer WhatsApp next to Mobile Money at checkout. */
  whatsappCheckout: boolean;
  /** Index 0 is Sunday. null means closed. */
  hours: OpeningHours[];
};

export const setting = pgTable("setting", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<StoreSettings>().notNull(),
  updatedAt: updatedAt(),
});

/** Edited page sections. See `lib/content.ts` for the fields and defaults. */
export const content = pgTable("content", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: updatedAt(),
});

/* -------------------------------- Relations ------------------------------- */

export const productRelations = relations(product, ({ one, many }) => ({
  category: one(category, { fields: [product.categoryId], references: [category.id] }),
  variants: many(productVariant),
}));
export const variantRelations = relations(productVariant, ({ one }) => ({
  product: one(product, { fields: [productVariant.productId], references: [product.id] }),
}));
export const categoryRelations = relations(category, ({ many }) => ({ products: many(product) }));
export const orderRelations = relations(order, ({ many }) => ({
  items: many(orderItem),
  payments: many(payment),
}));
export const orderItemRelations = relations(orderItem, ({ one }) => ({
  order: one(order, { fields: [orderItem.orderId], references: [order.id] }),
}));
export const paymentRelations = relations(payment, ({ one }) => ({
  order: one(order, { fields: [payment.orderId], references: [order.id] }),
  booking: one(booking, { fields: [payment.bookingId], references: [booking.id] }),
}));
export const bookingRelations = relations(booking, ({ many }) => ({ payments: many(payment) }));
export const reviewRelations = relations(review, ({ one }) => ({
  product: one(product, { fields: [review.productId], references: [product.id] }),
}));
