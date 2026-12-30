import { sql } from "drizzle-orm";
import { bigint, boolean, char, check, index, integer, jsonb, pgTable, text, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { id, instant } from "./columns.ts";
import { examTemplates } from "./content.ts";
import { user } from "./identity.ts";

export const products = pgTable("products", {
  id: id(),
  sku: text("sku").notNull().unique(),
  title: text("title").notNull(),
  priceMinor: bigint("price_minor", { mode: "bigint" }).notNull(),
  currency: char("currency", { length: 3 }).notNull().default("KZT"),
  grants: jsonb("grants").notNull(),
  active: boolean("active").notNull().default(true),
}, (t) => [
  check("products_price", sql`${t.priceMinor} >= 0`),
  check("products_currency", sql`${t.currency} = 'KZT'`),
]);

export const orders = pgTable("orders", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id),
  productId: uuid("product_id").notNull().references(() => products.id),
  amountMinor: bigint("amount_minor", { mode: "bigint" }).notNull(),
  currency: char("currency", { length: 3 }).notNull().default("KZT"),
  grants: jsonb("grants").notNull(),
  status: text("status", { enum: ["pending", "paid", "failed", "cancelled", "refunded"] }).notNull().default("pending"),
  idempotencyKey: text("idempotency_key").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
  paidAt: instant("paid_at"),
}, (t) => [
  unique("orders_user_idempotency").on(t.userId, t.idempotencyKey),
  index("orders_user_created_idx").on(t.userId, t.createdAt.desc()),
  index("orders_product_idx").on(t.productId),
  check("orders_status", sql`${t.status} in ('pending', 'paid', 'failed', 'cancelled', 'refunded')`),
  check("orders_amount_currency", sql`${t.amountMinor} >= 0 and ${t.currency} = 'KZT'`),
]);

export const payments = pgTable("payments", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id),
  provider: text("provider").notNull(),
  providerPaymentId: text("provider_payment_id").notNull(),
  status: text("status").notNull(),
  amountMinor: bigint("amount_minor", { mode: "bigint" }).notNull(),
  rawStatus: text("raw_status").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  unique("payments_provider_payment").on(t.provider, t.providerPaymentId),
  index("payments_order_idx").on(t.orderId),
  check("payments_amount", sql`${t.amountMinor} >= 0`),
]);

export const paymentEvents = pgTable("payment_events", {
  id: id(),
  provider: text("provider").notNull(),
  providerEventId: text("provider_event_id").notNull(),
  paymentId: uuid("payment_id").references(() => payments.id),
  signatureValid: boolean("signature_valid").notNull(),
  payload: jsonb("payload").notNull(),
  receivedAt: instant("received_at").notNull().defaultNow(),
  processedAt: instant("processed_at"),
}, (t) => [
  unique("payment_events_provider_event").on(t.provider, t.providerEventId),
  index("payment_events_payment_idx").on(t.paymentId),
  index("payment_events_unprocessed_idx").on(t.receivedAt).where(sql`${t.processedAt} is null`),
]);

export const entitlements = pgTable("entitlements", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id),
  kind: text("kind").notNull(),
  examTemplateId: uuid("exam_template_id").references(() => examTemplates.id),
  creditsTotal: integer("credits_total").notNull(),
  creditsUsed: integer("credits_used").notNull().default(0),
  validUntil: instant("valid_until"),
  sourceOrderId: uuid("source_order_id").references(() => orders.id),
  grantedBy: uuid("granted_by").references(() => user.id),
  reason: text("reason"),
  revokedAt: instant("revoked_at"),
}, (t) => [
  index("entitlements_user_idx").on(t.userId),
  index("entitlements_template_idx").on(t.examTemplateId),
  index("entitlements_granter_idx").on(t.grantedBy),
  uniqueIndex("entitlements_order_kind").on(t.sourceOrderId, t.kind).where(sql`${t.sourceOrderId} is not null`),
  check("entitlements_credits", sql`${t.creditsUsed} between 0 and ${t.creditsTotal}`),
  check("entitlements_provenance", sql`${t.sourceOrderId} is not null or
    (${t.grantedBy} is not null and btrim(${t.reason}) <> '' and ${t.reason} is not null)`),
]);
