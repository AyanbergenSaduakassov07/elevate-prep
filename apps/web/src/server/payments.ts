/**
 * Products, orders and Kaspi checkout behind a provider adapter. Only the mock provider exists:
 * no merchant access to Kaspi, so no money moves. See docs/notes/kaspi-onboarding.md.
 */
import {
  createMockOrder, expireMockOrders, getOrder, hasMockUnlock, listActiveProducts, listEntitlements, listOrders,
  listPublishedExams, settleMockOrder,
  type Database,
} from "@elevate/database";

export interface KaspiProvider {
  /** How long an unpaid payment stays open. */
  readonly ttlSeconds: number;
  /**
   * A link that opens the payment in Kaspi.kz. Only ever an HTTPS URL that Kaspi itself returned:
   * Kaspi documents no way for a merchant to build one.
   */
  kaspiLink(orderId: string): string | null;
}

// shortcut: status and confirmation live in our own orders table. A real provider also needs
// create, getStatus, notices and refunds, and a late "paid" must grant or be flagged for refund.
const mockKaspi: KaspiProvider = { ttlSeconds: 10 * 60, kaspiLink: () => null };

/** Test checkout is opt-in; without it nothing can be ordered or confirmed. */
const provider = () => process.env.PAYMENTS_PROVIDER === "mock" ? mockKaspi : undefined;

export async function getPlans(db: Database) {
  // With payments off nothing is for sale, so no product or price is shown.
  const products = (provider() ? await listActiveProducts(db) : [])
    .map((p) => ({ sku: p.sku, title: p.title, priceKzt: Number(p.priceMinor) / 100 }));
  // The import decides free or paid, so the price list asks instead of assuming.
  const freeMock = (await listPublishedExams(db)).some((exam) => exam.isFree);
  return { enabled: provider() !== undefined, freeMock, products };
}

export async function getCheckout(db: Database, userId: string) {
  return { ...await getPlans(db), owned: await hasMockUnlock(db, userId) };
}

/** Closes this user's overdue payments, so no screen shows one as still open. */
const expire = (db: Database, userId: string) => expireMockOrders(db, userId, (provider() ?? mockKaspi).ttlSeconds);

export async function getPurchases(db: Database, userId: string) {
  await expire(db, userId);
  const orders = (await listOrders(db, userId)).map((o) => ({
    id: o.id, title: o.title, amountKzt: Number(o.amountMinor) / 100, status: o.status, date: o.createdAt.toISOString().slice(0, 10),
  }));
  const creditsLeft = (await listEntitlements(db, userId))
    .filter((e) => e.kind === "mock_attempt" && !e.revokedAt && (!e.validUntil || e.validUntil > new Date()))
    .reduce((sum, e) => sum + e.creditsTotal - e.creditsUsed, 0);
  return { orders, creditsLeft, unlocked: await hasMockUnlock(db, userId) };
}

/** The server prices the order from the product; the client only names it. */
export async function createCheckout(db: Database, userId: string, sku: string, idempotencyKey: string) {
  // Nothing is left to sell to someone who already has the unlock.
  if (!provider() || await hasMockUnlock(db, userId)) return undefined;
  const order = await createMockOrder(db, userId, sku, idempotencyKey);
  return order && { orderId: order.id };
}

/** What the waiting screen polls: the server's view of one of the user's own payments. */
export async function getPayment(db: Database, userId: string, orderId: string) {
  const kaspi = provider();
  if (!kaspi) return undefined;
  await expire(db, userId);
  const order = await getOrder(db, userId, orderId);
  return order && {
    orderId, status: order.status, amountKzt: Number(order.amountMinor) / 100,
    ttlMinutes: kaspi.ttlSeconds / 60,
    kaspiLink: kaspi.kaspiLink(orderId),
    // The test payment is this screen itself, so the QR code opens it on the phone.
    testUrl: new URL(`/checkout?order=${orderId}`, process.env.BETTER_AUTH_URL).href,
  };
}

/** Stands in for the provider's callback. One event per order and outcome, so repeats grant nothing extra. */
export async function confirmMockPayment(db: Database, userId: string, orderId: string, outcome: "paid" | "failed") {
  if (!provider()) return undefined;
  await expire(db, userId);
  const order = await settleMockOrder(db, userId, orderId, `${orderId}:${outcome}`, outcome);
  return order && { status: order.status };
}
