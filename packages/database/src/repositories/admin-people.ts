import { count, desc, eq, inArray, sql } from "drizzle-orm";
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

// shortcut: the newest 1000 users and orders, filtered in the browser; page and search in SQL beyond that.
const LIMIT = 1000;

export async function listUsers(db: DatabaseReader) {
  const users = await db.select({
    id: user.id, name: user.name, email: user.email, role: user.role,
    emailVerified: user.emailVerified, banned: user.banned, createdAt: user.createdAt,
  }).from(user).where(notDeleted).orderBy(desc(user.createdAt)).limit(LIMIT);
  if (users.length === 0) return [];
  const owned = await db.select().from(entitlements).where(inArray(entitlements.userId, users.map((u) => u.id)));
  return users.map((u) => ({ ...u, entitlements: owned.filter((e) => e.userId === u.id) }));
}

export function listPaidTemplates(db: DatabaseReader) {
  return db.select({ id: examTemplates.id, title: examTemplates.title, code: examTemplates.code }).from(examTemplates)
    .where(eq(examTemplates.isFree, false)).orderBy(examTemplates.title);
}

export interface Grant { userId: string; examTemplateId: string | null; credits: number; reason: string }

export function grantEntitlement(db: Database, actor: Actor, grant: Grant): Promise<AdminResult<{ entitlementId: string }>> {
  return db.transaction(async (tx) => {
    const [target] = await tx.select({ id: user.id }).from(user).where(eq(user.id, grant.userId));
    if (!target) return { ok: false, error: "That user does not exist." };
    if (grant.examTemplateId) {
      const [template] = await tx.select({ isFree: examTemplates.isFree }).from(examTemplates).where(eq(examTemplates.id, grant.examTemplateId));
      if (!template || template.isFree) return { ok: false, error: "Choose a paid mock." };
    }
    const values = {
      userId: grant.userId, kind: GRANT_KIND, examTemplateId: grant.examTemplateId,
      creditsTotal: grant.credits, grantedBy: actor.id, reason: grant.reason,
    };
    const [row] = await tx.insert(entitlements).values(values).returning({ id: entitlements.id });
    await writeAudit(tx, actor, { action: "entitlement.grant", targetType: "entitlement", targetId: row!.id, reason: grant.reason, after: values });
    return { ok: true, entitlementId: row!.id };
  });
}

export function listAllOrders(db: DatabaseReader) {
  return db.select({
    id: orders.id, createdAt: orders.createdAt, paidAt: orders.paidAt, email: user.email, product: products.title,
    amountMinor: orders.amountMinor, currency: orders.currency, status: orders.status,
  }).from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .innerJoin(products, eq(products.id, orders.productId))
    .orderBy(desc(orders.createdAt)).limit(LIMIT);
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
