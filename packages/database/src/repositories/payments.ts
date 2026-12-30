import { and, asc, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../client.ts";
import { entitlements, orders, paymentEvents, payments, products } from "../schema/payments.ts";
import type { DatabaseReader, DatabaseTransaction } from "./content.ts";

export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Entitlement = typeof entitlements.$inferSelect;
const mockGrants = z.object({ mock_credits: z.number().int().min(1).max(2_147_483_647) });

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

export async function consumeExamCredit(
  tx: DatabaseTransaction, userId: string, entitlementId: string, templateId: string,
): Promise<boolean> {
  const claimed = await tx.update(entitlements).set({ creditsUsed: sql`${entitlements.creditsUsed} + 1` })
    .where(and(
      eq(entitlements.id, entitlementId), eq(entitlements.userId, userId), eq(entitlements.kind, "mock_credits"),
      or(isNull(entitlements.examTemplateId), eq(entitlements.examTemplateId, templateId)),
      lt(entitlements.creditsUsed, entitlements.creditsTotal), isNull(entitlements.revokedAt),
      or(isNull(entitlements.validUntil), gt(entitlements.validUntil, sql`clock_timestamp()`)),
    )).returning({ id: entitlements.id });
  return claimed.length === 1;
}

export async function createMockOrder(
  db: Database, userId: string, productId: string, idempotencyKey: string,
): Promise<Order | undefined> {
  if (idempotencyKey.trim() === "") throw new RangeError("An idempotency key is required");
  return db.transaction(async (tx) => {
    const orderKey = and(eq(orders.userId, userId), eq(orders.idempotencyKey, idempotencyKey));
    const [existing] = await tx.select().from(orders).where(orderKey);
    if (existing) return replayOrder(existing, productId);
    const [product] = await tx.select().from(products).where(and(eq(products.id, productId), eq(products.active, true)));
    if (!product) return undefined;
    const [inserted] = await tx.insert(orders).values({
      userId, productId, idempotencyKey, amountMinor: product.priceMinor, currency: product.currency,
      grants: mockGrants.parse(product.grants),
    }).onConflictDoNothing({ target: [orders.userId, orders.idempotencyKey] }).returning();
    if (inserted) return inserted;
    const [concurrent] = await tx.select().from(orders).where(orderKey);
    return replayOrder(concurrent!, productId);
  });
}

function replayOrder(order: Order, productId: string): Order {
  if (order.productId !== productId) throw new Error("Idempotency key already belongs to another product");
  return order;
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
      await tx.insert(entitlements).values({
        userId, kind: "mock_credits", creditsTotal: mockGrants.parse(order.grants).mock_credits, sourceOrderId: orderId,
      });
    }
    const [updated] = await tx.update(orders).set({ status: outcome, paidAt: outcome === "paid" ? sql`now()` : null })
      .where(ownerOrder).returning();
    return updated;
  });
}
