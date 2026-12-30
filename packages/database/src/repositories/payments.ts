import { and, asc, desc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../client.ts";
import { entitlements, orders, paymentEvents, payments, products } from "../schema/payments.ts";
import type { DatabaseReader, DatabaseTransaction } from "./content.ts";

export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Entitlement = typeof entitlements.$inferSelect;
const mockGrants = z.union([
  z.object({ mock_unlock: z.literal(true) }),
  z.object({ mock_credits: z.number().int().min(1).max(2_147_483_647) }),
]);
/** A bought unlock opens every paid mock for good and is never spent; "mock_attempt" credits are granted by hand. */
const UNLOCK_KIND = "mock_unlock";

export function listActiveProducts(db: DatabaseReader): Promise<Product[]> {
  return db.select().from(products).where(eq(products.active, true)).orderBy(asc(products.sku));
}

export async function getOrder(db: DatabaseReader, userId: string, orderId: string): Promise<Order | undefined> {
  const [order] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  return order;
}

export function listEntitlements(db: DatabaseReader, userId: string): Promise<Entitlement[]> {
  return db.select().from(entitlements).where(eq(entitlements.userId, userId));
}

/** Not revoked and not past its end date. */
const live = (userId: string) => and(
  eq(entitlements.userId, userId), isNull(entitlements.revokedAt),
  or(isNull(entitlements.validUntil), gt(entitlements.validUntil, sql`clock_timestamp()`)),
);

/** An entitlement of this user that can still open the paid mock `templateId`. */
const usable = (userId: string, templateId: string) => and(live(userId), or(
  eq(entitlements.kind, UNLOCK_KIND),
  and(
    eq(entitlements.kind, "mock_attempt"),
    or(isNull(entitlements.examTemplateId), eq(entitlements.examTemplateId, templateId)),
    lt(entitlements.creditsUsed, entitlements.creditsTotal),
  ),
));

export async function hasMockUnlock(db: DatabaseReader, userId: string): Promise<boolean> {
  const unlock = and(live(userId), eq(entitlements.kind, UNLOCK_KIND));
  return (await db.select({ id: entitlements.id }).from(entitlements).where(unlock).limit(1)).length > 0;
}

export async function hasExamCredit(db: DatabaseReader, userId: string, templateId: string): Promise<boolean> {
  return (await db.select({ id: entitlements.id }).from(entitlements).where(usable(userId, templateId)).limit(1)).length > 0;
}

/**
 * The entitlement a new attempt runs on. An unlock costs nothing; otherwise one credit is spent, mock-specific and
 * soonest-expiring first. Call inside the transaction that creates the attempt.
 */
export async function consumeExamCredit(tx: DatabaseTransaction, userId: string, templateId: string): Promise<string | undefined> {
  const [chosen] = await tx.select({ id: entitlements.id, kind: entitlements.kind }).from(entitlements)
    .where(usable(userId, templateId))
    .orderBy(sql`${entitlements.kind} = ${UNLOCK_KIND} desc`, sql`${entitlements.examTemplateId} nulls last`, sql`${entitlements.validUntil} nulls last`, asc(entitlements.id))
    .limit(1).for("update");
  if (!chosen) return undefined;
  if (chosen.kind !== UNLOCK_KIND) {
    await tx.update(entitlements).set({ creditsUsed: sql`${entitlements.creditsUsed} + 1` }).where(eq(entitlements.id, chosen.id));
  }
  return chosen.id;
}

/** The user's orders, newest first, with the product title. */
export function listOrders(db: DatabaseReader, userId: string) {
  return db.select({
    id: orders.id, title: products.title, amountMinor: orders.amountMinor, currency: orders.currency,
    status: orders.status, createdAt: orders.createdAt,
  }).from(orders).innerJoin(products, eq(products.id, orders.productId))
    .where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt), desc(orders.id));
}

export async function createMockOrder(
  db: Database, userId: string, sku: string, idempotencyKey: string,
): Promise<Order | undefined> {
  if (idempotencyKey.trim() === "") throw new RangeError("An idempotency key is required");
  return db.transaction(async (tx) => {
    const orderKey = and(eq(orders.userId, userId), eq(orders.idempotencyKey, idempotencyKey));
    const [existing] = await tx.select().from(orders).where(orderKey);
    const [product] = await tx.select().from(products).where(eq(products.sku, sku));
    if (existing) return replayOrder(existing, product?.id);
    if (!product?.active) return undefined;
    const [inserted] = await tx.insert(orders).values({
      userId, productId: product.id, idempotencyKey, amountMinor: product.priceMinor, currency: product.currency,
      grants: mockGrants.parse(product.grants),
    }).onConflictDoNothing({ target: [orders.userId, orders.idempotencyKey] }).returning();
    if (inserted) return inserted;
    const [concurrent] = await tx.select().from(orders).where(orderKey);
    return replayOrder(concurrent!, product.id);
  });
}

function replayOrder(order: Order, productId: string | undefined): Order {
  if (order.productId !== productId) throw new Error("Idempotency key already belongs to another product");
  return order;
}

/** An unpaid order past its lifetime is closed: "cancelled" is how a timeout is stored. */
export async function expireMockOrders(db: DatabaseReader & Pick<Database, "update">, userId: string, ttlSeconds: number): Promise<void> {
  await db.update(orders).set({ status: "cancelled" }).where(and(
    eq(orders.userId, userId), eq(orders.status, "pending"),
    lt(orders.createdAt, sql`clock_timestamp() - make_interval(secs => ${ttlSeconds})`),
  ));
}

/** Called by the server after accepting a simulated outcome. The mock payment ID is the order ID. */
export async function settleMockOrder(
  db: Database, userId: string, orderId: string, eventId: string, outcome: "paid" | "failed",
): Promise<Order | undefined> {
  if (eventId.trim() === "") throw new RangeError("An event ID is required");
  return db.transaction(async (tx) => {
    const ownerOrder = and(eq(orders.id, orderId), eq(orders.userId, userId));
    const [order] = await tx.select().from(orders).where(ownerOrder).for("update");
    if (!order) return undefined;
    const [event] = await tx.insert(paymentEvents).values({
      provider: "mock", providerEventId: eventId, signatureValid: true, payload: { orderId, outcome },
    }).onConflictDoNothing({ target: [paymentEvents.provider, paymentEvents.providerEventId] }).returning();
    if (!event) {
      const [existing] = await tx.select({ payload: paymentEvents.payload }).from(paymentEvents)
        .where(and(eq(paymentEvents.provider, "mock"), eq(paymentEvents.providerEventId, eventId)));
      const prior = z.object({ orderId: z.string(), outcome: z.enum(["paid", "failed"]) }).parse(existing?.payload);
      if (prior.orderId !== orderId || prior.outcome !== outcome) throw new Error("Conflicting mock event replay");
      return order;
    }
    const payment = order.status === "pending"
      ? (await tx.insert(payments).values({
        orderId, provider: "mock", providerPaymentId: orderId, status: outcome,
        amountMinor: order.amountMinor, rawStatus: outcome,
      }).returning())[0]
      : (await tx.select().from(payments).where(and(eq(payments.provider, "mock"), eq(payments.orderId, orderId))))[0];
    await tx.update(paymentEvents).set({ paymentId: payment?.id, processedAt: sql`now()` })
      .where(eq(paymentEvents.id, event.id));
    if (order.status !== "pending") return order;
    if (outcome === "paid") {
      const grants = mockGrants.parse(order.grants);
      await tx.insert(entitlements).values({
        userId, sourceOrderId: orderId,
        ...("mock_unlock" in grants ? { kind: UNLOCK_KIND, creditsTotal: 0 } : { kind: "mock_attempt", creditsTotal: grants.mock_credits }),
      });
    }
    const [updated] = await tx.update(orders).set({ status: outcome, paidAt: outcome === "paid" ? sql`now()` : null })
      .where(ownerOrder).returning();
    return updated;
  });
}
