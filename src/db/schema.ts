import { sql } from "drizzle-orm";
import {
  boolean, check, index, integer, jsonb, pgEnum, pgTable, serial, text, timestamp, uniqueIndex, unique, uuid,
} from "drizzle-orm/pg-core";

/**
 * Money is always stored as an integer number of ngwee (1 ZMW = 100 ngwee).
 * Never store or add money as floating point.
 */

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());
const at = (name: string) => timestamp(name, { withTimezone: true });

export const productKind = pgEnum("product_kind", ["iphone", "accessory"]);
export const productStatus = pgEnum("product_status", ["draft", "active", "archived"]);
export const condition = pgEnum("condition", ["new", "refurbished", "used"]);
export const fulfilmentMethod = pgEnum("fulfilment_method", ["delivery", "collection"]);
export const orderStatus = pgEnum("order_status", [
  "pending_payment", "payment_processing", "paid", "processing", "ready_for_collection",
  "out_for_delivery", "completed", "cancelled", "refunded",
]);
export const paymentStatus = pgEnum("payment_status", [
  "created", // row exists, gateway not confirmed to have received it
  "pending", // gateway accepted it, customer has not finished
  "unknown", // gateway call was ambiguous (timeout, 5xx): must be reconciled, never resent
  "successful",
  "failed",
  "timed_out", // we stopped waiting; a late success is still honoured
  "mismatch", // gateway reports success but amount/currency differ: needs a human
]);
export const paymentMethod = pgEnum("payment_method", ["airtel_money", "mtn_momo"]);
export const bannerPlacement = pgEnum("banner_placement", ["hero", "promo"]);

/* ---------- people ---------- */

export const adminUsers = pgTable("admin_users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: at("last_login_at"),
  createdAt: createdAt(),
});

export const adminSessions = pgTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  adminId: uuid("admin_id").notNull().references(() => adminUsers.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [index("admin_sessions_admin_idx").on(t.adminId)]);

export const customers = pgTable("customers", {
  id: id(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(), // E.164 without "+": 260964790638
  email: text("email"),
  passwordHash: text("password_hash").notNull(),
  address: text("address"),
  town: text("town"),
  province: text("province"),
  resetTokenHash: text("reset_token_hash"),
  resetExpiresAt: at("reset_expires_at"),
  createdAt: createdAt(),
});

export const customerSessions = pgTable("customer_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  expiresAt: at("expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [index("customer_sessions_customer_idx").on(t.customerId)]);

/* ---------- catalogue ---------- */

export const categories = pgTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: productKind("kind").notNull(),
  description: text("description").notNull().default(""),
  sort: integer("sort").notNull().default(0),
});

export type Spec = { label: string; value: string };

export const products = pgTable("products", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  kind: productKind("kind").notNull(),
  categoryId: uuid("category_id").notNull().references(() => categories.id, { onDelete: "restrict" }),
  /** Which built-in illustration to show until photographs are uploaded. */
  artKey: text("art_key"),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  specs: jsonb("specs").$type<Spec[]>().notNull().default([]),
  status: productStatus("status").notNull().default("draft"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isNewArrival: boolean("is_new_arrival").notNull().default(false),
  isBestSeller: boolean("is_best_seller").notNull().default(false),
  /** Development sample data. Can never be bought through a live gateway. */
  isSample: boolean("is_sample").notNull().default(false),
  unitsSold: integer("units_sold").notNull().default(0),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  publishedAt: at("published_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("products_status_kind_idx").on(t.status, t.kind),
  index("products_category_idx").on(t.categoryId),
]);

export const productVariants = pgTable("product_variants", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storage: text("storage"), // "256GB"; null for accessories without storage
  colour: text("colour"),
  colourHex: text("colour_hex"),
  condition: condition("condition").notNull().default("new"),
  batteryHealth: integer("battery_health"), // percent, used/refurbished devices only
  sim: text("sim"), // e.g. "Nano-SIM + eSIM"; varies by the region a device was made for
  price: integer("price").notNull(),
  promoPrice: integer("promo_price"),
  stock: integer("stock").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("variants_product_idx").on(t.productId),
  unique("variants_options_unique").on(t.productId, t.storage, t.colour, t.condition, t.batteryHealth, t.sim).nullsNotDistinct(),
  check("variants_price_positive", sql`${t.price} > 0`),
  check("variants_promo_below_price", sql`${t.promoPrice} is null or (${t.promoPrice} > 0 and ${t.promoPrice} < ${t.price})`),
  check("variants_stock_not_negative", sql`${t.stock} >= 0`),
  check("variants_battery_range", sql`${t.batteryHealth} is null or ${t.batteryHealth} between 1 and 100`),
]);

export const productImages = pgTable("product_images", {
  id: id(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: text("alt").notNull().default(""),
  colour: text("colour"), // when set, shown first for that colour
  sort: integer("sort").notNull().default(0),
}, (t) => [index("images_product_idx").on(t.productId)]);

/** Append-only stock ledger. product_variants.stock is the running total. */
export const inventoryMovements = pgTable("inventory_movements", {
  id: serial("id").primaryKey(),
  variantId: uuid("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull(), // opening_stock | admin_adjustment | order_reserved | order_released
  orderId: uuid("order_id"),
  adminId: uuid("admin_id"),
  createdAt: createdAt(),
}, (t) => [index("inventory_variant_idx").on(t.variantId)]);

/* ---------- cart ---------- */

export const carts = pgTable("carts", {
  id: id(),
  tokenHash: text("token_hash").notNull().unique(),
  updatedAt: updatedAt(),
  createdAt: createdAt(),
});

export const cartItems = pgTable("cart_items", {
  id: id(),
  cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").notNull().references(() => productVariants.id, { onDelete: "cascade" }),
  quantity: integer("quantity").notNull(),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("cart_items_unique").on(t.cartId, t.variantId),
  check("cart_quantity_positive", sql`${t.quantity} > 0`),
]);

/* ---------- orders ---------- */

export const orderCounters = pgTable("order_counters", {
  year: integer("year").primaryKey(),
  value: integer("value").notNull(),
});

export const orders = pgTable("orders", {
  id: id(),
  number: text("number").notNull().unique(), // PD-2026-00001
  /** Unguessable token used in confirmation links. */
  accessToken: text("access_token").notNull().unique(),
  /** Sent by the checkout form so that a double submit creates one order. */
  idempotencyKey: text("idempotency_key").notNull().unique(),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  status: orderStatus("status").notNull().default("pending_payment"),
  fulfilment: fulfilmentMethod("fulfilment").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  subtotal: integer("subtotal").notNull(),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  total: integer("total").notNull(),
  currency: text("currency").notNull().default("ZMW"),
  stockReserved: boolean("stock_reserved").notNull().default(true),
  reservedUntil: at("reserved_until").notNull(),
  /** Set when a human has to look: late payment without stock, double payment, wrong amount. */
  needsReview: boolean("needs_review").notNull().default(false),
  isTest: boolean("is_test").notNull().default(false),
  paidAt: at("paid_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("orders_status_created_idx").on(t.status, t.createdAt),
  index("orders_created_idx").on(t.createdAt),
  index("orders_phone_idx").on(t.customerPhone),
  index("orders_customer_idx").on(t.customerId),
  check("orders_total_adds_up", sql`${t.total} = ${t.subtotal} + ${t.deliveryFee}`),
]);

export const deliveryDetails = pgTable("delivery_details", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "cascade" }),
  address: text("address").notNull(),
  town: text("town").notNull(),
  province: text("province").notNull(),
  instructions: text("instructions"),
});

/** A snapshot: later product edits or deletions never change a past order. */
export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  variantLabel: text("variant_label").notNull(),
  imageUrl: text("image_url"),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
  lineTotal: integer("line_total").notNull(),
}, (t) => [
  index("order_items_order_idx").on(t.orderId),
  check("order_items_quantity_positive", sql`${t.quantity} > 0`),
  check("order_items_line_total", sql`${t.lineTotal} = ${t.unitPrice} * ${t.quantity}`),
]);

/** Status history and internal notes. */
export const orderEvents = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // status | note | system
  status: orderStatus("status"),
  message: text("message").notNull(),
  adminId: uuid("admin_id").references(() => adminUsers.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("order_events_order_idx").on(t.orderId)]);

/* ---------- payments ---------- */

/** One row per attempt to pay for an order. */
export const payments = pgTable("payments", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "restrict" }),
  provider: text("provider").notNull(),
  environment: text("environment").notNull(), // sandbox | production
  reference: text("reference").notNull().unique(), // ours, sent to the gateway
  gatewayReference: text("gateway_reference"),
  method: paymentMethod("method").notNull(),
  payerPhone: text("payer_phone").notNull(),
  amount: integer("amount").notNull(),
  currency: text("currency").notNull().default("ZMW"),
  status: paymentStatus("status").notNull().default("created"),
  failureReason: text("failure_reason"),
  lastCheckedAt: at("last_checked_at"),
  completedAt: at("completed_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("payments_order_idx").on(t.orderId),
  index("payments_status_idx").on(t.status, t.createdAt),
  // At most one attempt per order may be in flight.
  uniqueIndex("payments_one_open_per_order").on(t.orderId)
    .where(sql`${t.status} in ('created', 'pending', 'unknown')`),
]);

/** Append-only log of every exchange with the gateway. */
export const paymentTransactions = pgTable("payment_transactions", {
  id: serial("id").primaryKey(),
  paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "restrict" }),
  source: text("source").notNull(), // initiate | webhook | status_check
  gatewayStatus: text("gateway_status"),
  httpStatus: integer("http_status"),
  payload: jsonb("payload"),
  message: text("message"),
  createdAt: createdAt(),
}, (t) => [index("payment_tx_payment_idx").on(t.paymentId)]);

/** Deduplicates webhook deliveries. */
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(), // `${provider}:${event id}`
  reference: text("reference"),
  processedAt: at("processed_at").notNull().defaultNow(),
});

/* ---------- site ---------- */

export const banners = pgTable("banners", {
  id: id(),
  placement: bannerPlacement("placement").notNull(),
  eyebrow: text("eyebrow").notNull().default(""),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  ctaLabel: text("cta_label").notNull().default(""),
  ctaHref: text("cta_href").notNull().default(""),
  secondaryLabel: text("secondary_label").notNull().default(""),
  secondaryHref: text("secondary_href").notNull().default(""),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
  createdAt: createdAt(),
});

/** null fee = this province is not served yet. */
export const deliveryZones = pgTable("delivery_zones", {
  province: text("province").primaryKey(),
  fee: integer("fee"),
  estimate: text("estimate").notNull().default(""),
  sort: integer("sort").notNull().default(0),
}, (t) => [check("delivery_fee_not_negative", sql`${t.fee} is null or ${t.fee} >= 0`)]);

/** Single row (id = 1). Shape and defaults live in src/lib/settings-schema.ts. */
export const storeSettings = pgTable("store_settings", {
  id: integer("id").primaryKey().default(1),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: updatedAt(),
}, (t) => [check("store_settings_single_row", sql`${t.id} = 1`)]);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: at("reset_at").notNull(),
});
