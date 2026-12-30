import { sql } from "drizzle-orm";
import { index, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { instant } from "./columns.ts";
import { attempts } from "./exam.ts";

export const outboxJobs = pgTable("outbox_jobs", {
  attemptId: uuid("attempt_id").notNull().references(() => attempts.id),
  type: text("type").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
  processedAt: instant("processed_at"),
}, (t) => [
  primaryKey({ columns: [t.attemptId, t.type] }),
  index("outbox_jobs_pending_idx").on(t.createdAt).where(sql`${t.processedAt} is null`),
]);
