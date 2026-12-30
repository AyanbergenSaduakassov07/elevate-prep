import { eq } from "drizzle-orm";
import { profiles } from "../schema/identity.ts";
import type { DatabaseReader } from "./content.ts";
import type { Database } from "../client.ts";

export async function getProfileRow(db: DatabaseReader, userId: string) {
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  return row;
}

export async function upsertProfile(db: Database, userId: string, values: { displayName: string; timezone: string }) {
  await db.insert(profiles).values({ userId, ...values }).onConflictDoUpdate({ target: profiles.userId, set: values });
}
