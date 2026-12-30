import { bigserial, index, inet, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { instant } from "./columns.ts";
import { user } from "./identity.ts";

export const auditLogs = pgTable("audit_logs", {
  id: bigserial("id", { mode: "bigint" }).primaryKey(),
  actorId: uuid("actor_id").references(() => user.id),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  reason: text("reason"),
  before: jsonb("before"),
  after: jsonb("after"),
  ip: inet("ip"),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  index("audit_logs_target_idx").on(t.targetType, t.targetId),
  index("audit_logs_actor_created_idx").on(t.actorId, t.createdAt.desc()),
]);
