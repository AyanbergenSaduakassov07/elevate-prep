import { createHash } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import type { Database } from "./client.ts";
import { archiveReplaced } from "./import-mock.ts";
import { examTemplates, examVersions } from "./schema/content.ts";
import { refreshStreak } from "./repositories/learning.ts";
import { RETIRED_DEMO_CODES } from "./retired.ts";
import { streaks } from "./schema/learning.ts";
import { products } from "./schema/payments.ts";

/** A readable slug for ASCII names; a hash otherwise, so names that differ only outside ASCII stay apart. */
export function topicCode(name: string): string {
  const slug = name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug && /^[\x00-\x7f]*$/.test(name) ? slug : createHash("sha256").update(name).digest("hex").slice(0, 16);
}
const paragraph = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
export const document = (...paragraphs: string[]) => ({ type: "doc", content: paragraphs.map(paragraph) });

/** Takes invented demo content out of a database seeded by an earlier build. Attempts already made keep their rows. */
export async function retireDemoContent(db: Database): Promise<void> {
  await db.transaction(async (tx) => {
    const found = await tx.select({ id: examTemplates.id }).from(examTemplates).where(inArray(examTemplates.code, RETIRED_DEMO_CODES));
    for (const { id } of found) {
      await tx.update(examVersions).set({ status: "archived" })
        .where(and(eq(examVersions.templateId, id), eq(examVersions.status, "published")));
      await archiveReplaced(tx, id);
    }
    // Stored streaks may count demo practice; recount them from what is left.
    for (const { userId } of await tx.delete(streaks).returning({ userId: streaks.userId })) await refreshStreak(tx, userId);
  });
}

/** The client has yet to confirm the price. Only the mock payment provider can sell this. */
export async function seedProducts(db: Database): Promise<void> {
  await db.insert(products).values({
    sku: "mock-unlock", title: "December 2026 mock, unlimited retakes", priceMinor: 24_900_00n, grants: { mock_unlock: true },
  }).onConflictDoNothing({ target: products.sku });
  // The earlier three-attempt pack is no longer sold; its orders keep their row.
  await db.update(products).set({ active: false }).where(eq(products.sku, "mock-pack-3"));
}
