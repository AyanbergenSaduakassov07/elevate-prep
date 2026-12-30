import { sql } from "drizzle-orm";
import { rateLimit } from "../schema/identity.ts";
import type { DatabaseReader } from "./content.ts";

/** Counts one request in a fixed window, atomically. False once `max` is used up. */
export async function consumeRateLimit(db: DatabaseReader, key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const expired = sql`${rateLimit.lastRequest} <= ${now - windowMs}`;
  const [row] = await db.insert(rateLimit).values({ key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimit.count} + 1 end`,
        lastRequest: sql`case when ${expired} then ${now} else ${rateLimit.lastRequest} end`,
      },
    }).returning({ count: rateLimit.count });
  return row!.count <= max;
}
