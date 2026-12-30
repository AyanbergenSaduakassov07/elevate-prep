import { and, count, desc, eq, exists, ilike, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import type { Database } from "../client.ts";
import { examTemplates, examVersions, questions, questionVersions } from "../schema/content.ts";
import { auditLogs } from "../schema/audit.ts";
import { attempts } from "../schema/exam.ts";
import { user } from "../schema/identity.ts";
import { entitlements, orders, products } from "../schema/payments.ts";
import type { AdminResult } from "./admin-content.ts";
import { writeAudit, type Actor } from "./audit.ts";
import type { DatabaseReader } from "./content.ts";
import { notDeleted } from "./profiles.ts";

/** The entitlement kind of an attempt granted by hand. */
export const GRANT_KIND = "mock_attempt";

export async function getAdminCounts(db: DatabaseReader) {
  const latest = db.selectDistinctOn([questionVersions.questionId], { status: questionVersions.status })
    .from(questionVersions).innerJoin(questions, eq(questions.id, questionVersions.questionId))
    .where(sql`${questions.archivedAt} is null`)
    .orderBy(questionVersions.questionId, desc(questionVersions.versionNo)).as("latest");
  const [content] = await db.select({
    questions: count(),
    inReview: sql<number>`count(*) filter (where ${latest.status} = 'review')::int`,
  }).from(latest);
  const [exams] = await db.select({ n: count() }).from(examVersions).where(eq(examVersions.status, "published"));
  const [users] = await db.select({ n: count() }).from(user).where(notDeleted);
  const [submitted] = await db.select({ n: count() }).from(attempts).where(eq(attempts.status, "submitted"));
  const [money] = await db.select({
    paid: sql<number>`count(*) filter (where ${orders.status} = 'paid')::int`,
    pending: sql<number>`count(*) filter (where ${orders.status} = 'pending')::int`,
  }).from(orders);
  return {
    ...content!, publishedExams: exams!.n, users: users!.n, submittedAttempts: submitted!.n,
    paidOrders: money!.paid, pendingOrders: money!.pending,
  };
}

// shortcut: the newest 1000 matches, no paging; add pages when narrowing the search is not enough.
const LIMIT = 1000;

const containing = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;

export interface UserFilter { search?: string | undefined; role?: "student" | "content_admin" | "admin" | undefined }

export async function listUsers(db: DatabaseReader, { search, role }: UserFilter = {}) {
  const where = and(
    notDeleted,
    search ? or(ilike(user.name, containing(search)), ilike(user.email, containing(search))) : undefined,
    role ? eq(user.role, role) : undefined,
  );
  const users = await db.select({
    id: user.id, name: user.name, email: user.email, role: user.role,
    emailVerified: user.emailVerified, banned: user.banned, createdAt: user.createdAt,
  }).from(user).where(where).orderBy(desc(user.createdAt)).limit(LIMIT);
  const [found] = await db.select({ total: count() }).from(user).where(where);
  const owned = users.length ? await db.select().from(entitlements).where(inArray(entitlements.userId, users.map((u) => u.id))) : [];
  return { users: users.map((u) => ({ ...u, entitlements: owned.filter((e) => e.userId === u.id) })), total: found!.total };
}

const published = (db: DatabaseReader) => exists(db.select({ id: examVersions.id }).from(examVersions)
  .where(and(eq(examVersions.templateId, examTemplates.id), eq(examVersions.status, "published"))));

/** Every paid mock, to name entitlements; only an `available` one can be granted. */
export function listPaidTemplates(db: DatabaseReader) {
  return db.select({
    id: examTemplates.id, title: examTemplates.title, code: examTemplates.code, available: sql<boolean>`${published(db)}`,
  }).from(examTemplates).where(eq(examTemplates.isFree, false)).orderBy(examTemplates.title);
}

/** `requestId` becomes the entitlement id, so a repeated request cannot grant twice. */
export interface Grant { requestId?: string | undefined; userId: string; examTemplateId: string | null; credits: number; reason: string }

export function grantEntitlement(db: Database, actor: Actor, grant: Grant): Promise<AdminResult<{ entitlementId: string }>> {
  return db.transaction(async (tx) => {
    if (grant.requestId) {
      const [done] = await tx.select().from(entitlements).where(eq(entitlements.id, grant.requestId));
      if (done) {
        const same = done.userId === grant.userId && done.examTemplateId === grant.examTemplateId
          && done.creditsTotal === grant.credits && done.reason === grant.reason;
        return same ? { ok: true, entitlementId: done.id }
          : { ok: false, error: "This grant was already saved with other values. Reload the page and check the list." };
      }
    }
    const [target] = await tx.select({ id: user.id }).from(user).where(eq(user.id, grant.userId));
    if (!target) return { ok: false, error: "That user does not exist." };
    if (grant.examTemplateId) {
      const [template] = await tx.select({ id: examTemplates.id }).from(examTemplates)
        .where(and(eq(examTemplates.id, grant.examTemplateId), eq(examTemplates.isFree, false), published(tx)));
      if (!template) return { ok: false, error: "Choose a paid mock that is published." };
    }
    const values = {
      ...(grant.requestId && { id: grant.requestId }), userId: grant.userId, kind: GRANT_KIND, examTemplateId: grant.examTemplateId,
      creditsTotal: grant.credits, grantedBy: actor.id, reason: grant.reason,
    };
    const [row] = await tx.insert(entitlements).values(values).returning({ id: entitlements.id });
    await writeAudit(tx, actor, { action: "entitlement.grant", targetType: "entitlement", targetId: row!.id, reason: grant.reason, after: values });
    return { ok: true, entitlementId: row!.id };
  });
}

/** Corrects a grant made by hand. Attempts already started stay; bought credits are not touched. */
export function revokeEntitlement(
  db: Database, actor: Actor, { entitlementId, reason }: { entitlementId: string; reason: string },
): Promise<AdminResult> {
  return db.transaction(async (tx) => {
    const [row] = await tx.update(entitlements).set({ revokedAt: sql`now()` })
      .where(and(
        eq(entitlements.id, entitlementId), isNull(entitlements.revokedAt), isNotNull(entitlements.grantedBy), isNull(entitlements.sourceOrderId),
      ))
      .returning({ creditsTotal: entitlements.creditsTotal, creditsUsed: entitlements.creditsUsed });
    if (!row) return { ok: false, error: "That grant cannot be revoked. Reload the page." };
    await writeAudit(tx, actor, { action: "entitlement.revoke", targetType: "entitlement", targetId: entitlementId, reason, before: row });
    return { ok: true };
  });
}

export interface OrderFilter {
  search?: string | undefined;
  status?: (typeof orders.status.enumValues)[number] | undefined;
}

export async function listAllOrders(db: DatabaseReader, { search, status }: OrderFilter = {}) {
  const where = and(search ? ilike(user.email, containing(search)) : undefined, status ? eq(orders.status, status) : undefined);
  const rows = await db.select({
    id: orders.id, createdAt: orders.createdAt, paidAt: orders.paidAt, email: user.email, product: products.title,
    amountMinor: orders.amountMinor, currency: orders.currency, status: orders.status,
  }).from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .innerJoin(products, eq(products.id, orders.productId))
    .where(where).orderBy(desc(orders.createdAt)).limit(LIMIT);
  const [found] = await db.select({ total: count() }).from(orders).innerJoin(user, eq(user.id, orders.userId)).where(where);
  return { orders: rows, total: found!.total };
}

/** For the server operator (make-admin-cli): there is no signed-in actor. */
export function setUserRole(db: Database, email: string, role: "student" | "content_admin" | "admin"): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [before] = await tx.select({ id: user.id, role: user.role }).from(user).where(eq(user.email, email.trim().toLowerCase())).for("update");
    if (!before) return false;
    await tx.update(user).set({ role, updatedAt: sql`now()` }).where(eq(user.id, before.id));
    await tx.insert(auditLogs).values({
      actorRole: "cli", action: "user.role", targetType: "user", targetId: before.id, before: { role: before.role }, after: { role },
    });
    return true;
  });
}
