/** Products, orders and the mock payment provider. No real provider exists and no money moves. */
import {
  createMockOrder, listActiveProducts, listEntitlements, listOrders, settleMockOrder, type Database,
} from "@elevate/database";

/** Test checkout is opt-in; without it nothing can be ordered or confirmed. */
const enabled = () => process.env.PAYMENTS_PROVIDER === "mock";

export async function getPlans(db: Database) {
  const products = (await listActiveProducts(db))
    .map((p) => ({ sku: p.sku, title: p.title, priceKzt: Number(p.priceMinor) / 100 }));
  return { enabled: enabled(), products };
}

export async function getPurchases(db: Database, userId: string) {
  const orders = (await listOrders(db, userId)).map((o) => ({
    id: o.id, title: o.title, amountKzt: Number(o.amountMinor) / 100, status: o.status, date: o.createdAt.toISOString().slice(0, 10),
  }));
  const creditsLeft = (await listEntitlements(db, userId))
    .filter((e) => e.kind === "mock_attempt" && !e.revokedAt && (!e.validUntil || e.validUntil > new Date()))
    .reduce((sum, e) => sum + e.creditsTotal - e.creditsUsed, 0);
  return { orders, creditsLeft };
}

/** The server prices the order from the product; the client only names it. */
export async function createCheckout(db: Database, userId: string, sku: string, idempotencyKey: string) {
  if (!enabled()) return undefined;
  const order = await createMockOrder(db, userId, sku, idempotencyKey);
  return order && { orderId: order.id };
}

/** Stands in for the provider's callback. One event per order and outcome, so repeats grant nothing extra. */
export async function confirmMockPayment(db: Database, userId: string, orderId: string, outcome: "paid" | "failed") {
  if (!enabled()) return undefined;
  const order = await settleMockOrder(db, userId, orderId, `${orderId}:${outcome}`, outcome);
  return order && { status: order.status };
}
