/** The stored part of a profile. City and study focus have no column yet. */
import { getProfileRow, upsertProfile, type Database } from "@elevate/database";

export async function getProfile(db: Database, userId: string) {
  return { timeZone: (await getProfileRow(db, userId))?.timezone ?? "Asia/Almaty" };
}

export const saveProfile = (db: Database, userId: string, input: { displayName: string; timeZone: string }) =>
  upsertProfile(db, userId, { displayName: input.displayName, timezone: input.timeZone });
