/** The stored part of a profile, and closing an account. City and study focus have no column yet. */
import { anonymiseUser, consumeRateLimit, getProfileRow, upsertExamDate, upsertProfile, type Database } from "@elevate/database";
import type { ExamDate } from "../data/exam-date.ts";
import type { createAuth } from "./auth.ts";

export async function getProfile(db: Database, userId: string) {
  const row = await getProfileRow(db, userId);
  return { timeZone: row?.timezone ?? "Asia/Almaty", examDate: (row?.examDate ?? null) as ExamDate | null };
}

export const saveProfile = (db: Database, userId: string, input: { displayName: string; timeZone: string }) =>
  upsertProfile(db, userId, { displayName: input.displayName, timezone: input.timeZone });

export const saveExamDate = (db: Database, user: { id: string; name: string }, date: ExamDate) =>
  upsertExamDate(db, user.id, user.name, date);

export type DeleteResult = "deleted" | "wrong_password" | "rate_limited" | "staff";

/** The session decides whose account goes; the password proves the person at the keyboard owns it. */
export async function deleteAccount(auth: ReturnType<typeof createAuth>, db: Database, headers: Headers, password: string): Promise<DeleteResult> {
  const session = await auth.api.getSession({ headers });
  if (!session) throw new Error("Not signed in");
  if (session.user.role !== "student") return "staff";
  if (!await consumeRateLimit(db, `delete-account:${session.user.id}`, 5, 900_000)) return "rate_limited";
  try {
    await auth.api.verifyPassword({ headers, body: { password } });
  } catch (error) {
    if (error instanceof Error && error.name === "APIError") return "wrong_password";
    throw error;
  }
  await anonymiseUser(db, session.user.id);
  return "deleted";
}
