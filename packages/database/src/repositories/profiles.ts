import { and, eq, inArray, notLike, sql } from "drizzle-orm";
import { attemptAnswers, attemptEvents, attempts } from "../schema/exam.ts";
import { account, guardianConsents, profiles, session, user, verification } from "../schema/identity.ts";
import { writeAudit } from "./audit.ts";
import type { DatabaseReader } from "./content.ts";
import type { Database } from "../client.ts";

export async function getProfileRow(db: DatabaseReader, userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  return row;
}

/** A deleted account keeps its row; this is what marks it. */
const DELETED_DOMAIN = "@deleted.invalid";
export const notDeleted = notLike(user.email, `%${DELETED_DOMAIN}`);

/** A request that passed its session check just before a deletion must not write the name back. */
function writeProfile(db: Database, userId: string, values: typeof profiles.$inferInsert, set: Partial<typeof profiles.$inferInsert>) {
  return db.transaction(async (tx) => {
    const [live] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, userId), notDeleted)).for("share");
    if (!live) throw new Error("This account does not exist");
    await tx.insert(profiles).values(values).onConflictDoUpdate({ target: profiles.userId, set });
  });
}

export const upsertProfile = (db: Database, userId: string, values: { displayName: string; timezone: string }) =>
  writeProfile(db, userId, { userId, ...values }, values);

export const upsertExamDate = (db: Database, userId: string, displayName: string, examDate: string) =>
  writeProfile(db, userId, { userId, displayName, examDate }, { examDate });

/** For a changed email address: whoever had the old mailbox or an older session is cut off. */
export async function revokeSignIns(db: Database, userId: string) {
  await db.transaction(async (tx) => {
    await tx.delete(session).where(eq(session.userId, userId));
    // Unused reset links hold the user id.
    await tx.delete(verification).where(eq(verification.value, userId));
  });
}

/**
 * Attempts, orders and audit rows point at the user and must stay, so the account is emptied instead of
 * deleted: no personal fields, no written answers, no credential and no session.
 * shortcut: retention periods are not confirmed legally (docs/architecture/DATABASE.md).
 */
export function anonymiseUser(db: Database, userId: string) {
  return db.transaction(async (tx) => {
    const open = and(eq(attempts.userId, userId), inArray(attempts.status, ["in_progress", "section_break", "suspended"]));
    // Attempts, then the user: the order finishing an exam locks them in. An autosave in flight commits first.
    await tx.select({ id: attempts.id }).from(attempts).where(eq(attempts.userId, userId)).for("update");
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    // Nobody can sign in to finish it, and later saves are refused once it is closed.
    await tx.update(attempts).set({ status: "invalidated", invalidatedAt: sql`now()`, invalidatedReason: "account deleted" }).where(open);
    const mine = tx.select({ id: attempts.id }).from(attempts).where(eq(attempts.userId, userId));
    await tx.update(attemptAnswers).set({ openText: null }).where(inArray(attemptAnswers.attemptId, mine));
    await tx.update(attemptEvents).set({ payload: null }).where(inArray(attemptEvents.attemptId, mine));
    for (const table of [session, account, profiles, guardianConsents]) await tx.delete(table).where(eq(table.userId, userId));
    // Unused reset links hold the user id.
    await tx.delete(verification).where(eq(verification.value, userId));
    await tx.update(user).set({
      name: "Deleted account", email: `deleted-${userId}${DELETED_DOMAIN}`, emailVerified: false, image: null,
      banned: true, banReason: "Account deleted by its owner", updatedAt: sql`now()`,
    }).where(eq(user.id, userId));
    await writeAudit(tx, { id: userId, role: "student" }, { action: "account.delete", targetType: "user", targetId: userId });
  });
}
