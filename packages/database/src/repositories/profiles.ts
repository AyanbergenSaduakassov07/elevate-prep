import { eq, inArray, sql } from "drizzle-orm";
import { attemptAnswers, attemptEvents, attempts } from "../schema/exam.ts";
import { account, guardianConsents, profiles, session, user, verification } from "../schema/identity.ts";
import { writeAudit } from "./audit.ts";
import type { DatabaseReader } from "./content.ts";
import type { Database } from "../client.ts";

export async function getProfileRow(db: DatabaseReader, userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  return row;
}

export async function upsertProfile(db: Database, userId: string, values: { displayName: string; timezone: string }) {
  await db.insert(profiles).values({ userId, ...values }).onConflictDoUpdate({ target: profiles.userId, set: values });
}

export async function upsertExamDate(db: Database, userId: string, displayName: string, examDate: string) {
  await db.insert(profiles).values({ userId, displayName, examDate }).onConflictDoUpdate({ target: profiles.userId, set: { examDate } });
}

/**
 * Attempts, orders and audit rows point at the user and must stay, so the account is emptied instead of
 * deleted: no personal fields, no written answers, no credential and no session.
 * shortcut: retention periods are not confirmed legally (docs/architecture/DATABASE.md).
 */
export function anonymiseUser(db: Database, userId: string) {
  return db.transaction(async (tx) => {
    const mine = tx.select({ id: attempts.id }).from(attempts).where(eq(attempts.userId, userId));
    await tx.update(attemptAnswers).set({ openText: null }).where(inArray(attemptAnswers.attemptId, mine));
    await tx.update(attemptEvents).set({ payload: null }).where(inArray(attemptEvents.attemptId, mine));
    for (const table of [session, account, profiles, guardianConsents]) await tx.delete(table).where(eq(table.userId, userId));
    // Unused reset links hold the user id.
    await tx.delete(verification).where(eq(verification.value, userId));
    await tx.update(user).set({
      name: "Deleted account", email: `deleted-${userId}@deleted.invalid`, emailVerified: false, image: null,
      banned: true, banReason: "Account deleted by its owner", updatedAt: sql`now()`,
    }).where(eq(user.id, userId));
    await writeAudit(tx, { id: userId, role: "student" }, { action: "account.delete", targetType: "user", targetId: userId });
  });
}
