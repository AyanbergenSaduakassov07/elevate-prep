import { sql } from "drizzle-orm";
import {
  bigint, bigserial, boolean, char, check, customType, foreignKey, index, integer, jsonb,
  numeric, pgTable, primaryKey, smallint, text, unique, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { id, instant } from "./columns.ts";
import { examVersions } from "./content.ts";
import { user } from "./identity.ts";
import { entitlements } from "./payments.ts";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const completionReasons = ["candidate", "timeout", "admin"] as const;

export const attempts = pgTable("attempts", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id),
  examVersionId: uuid("exam_version_id").notNull().references(() => examVersions.id),
  entitlementId: uuid("entitlement_id").references(() => entitlements.id),
  status: text("status", { enum: ["in_progress", "section_break", "suspended", "submitted", "invalidated"] }).notNull(),
  currentSection: smallint("current_section").notNull(),
  leaseEpoch: integer("lease_epoch").notNull().default(0),
  leaseTokenHash: bytea("lease_token_hash"),
  lastClientSeq: bigint("last_client_seq", { mode: "bigint" }).notNull().default(sql`0`),
  breakEndsAt: instant("break_ends_at"),
  startedAt: instant("started_at").notNull().defaultNow(),
  submittedAt: instant("submitted_at"),
  submitReason: text("submit_reason", { enum: completionReasons }),
  scoredAt: instant("scored_at"),
  invalidatedAt: instant("invalidated_at"),
  invalidatedReason: text("invalidated_reason"),
  pausedAt: instant("paused_at"),
  timeExtensionSeconds: integer("time_extension_seconds").notNull().default(0),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [
  check("attempts_status", sql`${t.status} in ('in_progress', 'section_break', 'suspended', 'submitted', 'invalidated')`),
  check("attempts_submitted_at", sql`${t.status} <> 'submitted' or ${t.submittedAt} is not null`),
  check("attempts_submit_reason", sql`${t.submitReason} in ('candidate', 'timeout', 'admin')`),
  check("attempts_invalidated_at", sql`${t.status} <> 'invalidated' or ${t.invalidatedAt} is not null`),
  check("attempts_break_end", sql`${t.status} <> 'section_break' or ${t.breakEndsAt} is not null`),
  check("attempts_last_seq", sql`${t.lastClientSeq} >= 0`),
  uniqueIndex("attempts_one_open").on(t.userId, t.examVersionId)
    .where(sql`${t.status} in ('in_progress', 'section_break', 'suspended')`),
  index("attempts_user_started_idx").on(t.userId, t.startedAt.desc()),
  index("attempts_exam_version_idx").on(t.examVersionId),
  index("attempts_entitlement_idx").on(t.entitlementId),
]);

export const attemptSections = pgTable("attempt_sections", {
  attemptId: uuid("attempt_id").notNull().references(() => attempts.id),
  position: smallint("position").notNull(),
  startedAt: instant("started_at").notNull().defaultNow(),
  deadlineAt: instant("deadline_at").notNull(),
  completedAt: instant("completed_at"),
  completedReason: text("completed_reason", { enum: completionReasons }),
}, (t) => [
  primaryKey({ columns: [t.attemptId, t.position] }),
  check("attempt_sections_deadline", sql`${t.deadlineAt} > ${t.startedAt}`),
  check("attempt_sections_completed_reason", sql`${t.completedReason} in ('candidate', 'timeout', 'admin')`),
  uniqueIndex("attempt_sections_one_active").on(t.attemptId).where(sql`${t.completedAt} is null`),
  index("attempt_sections_active_deadline_idx").on(t.deadlineAt).where(sql`${t.completedAt} is null`),
]);

export const attemptAnswers = pgTable("attempt_answers", {
  attemptId: uuid("attempt_id").notNull(),
  sectionPosition: smallint("section_position").notNull(),
  questionPosition: smallint("question_position").notNull(),
  selectedLabel: char("selected_label", { length: 1 }),
  openText: text("open_text"),
  flagged: boolean("flagged").notNull().default(false),
  eliminated: text("eliminated").array().notNull().default(sql`'{}'`),
  clientSeq: bigint("client_seq", { mode: "bigint" }).notNull().default(sql`0`),
  serverRev: integer("server_rev").notNull().default(0),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.attemptId, t.sectionPosition, t.questionPosition] }),
  foreignKey({ columns: [t.attemptId, t.sectionPosition], foreignColumns: [attemptSections.attemptId, attemptSections.position] }),
  check("attempt_answers_text_length", sql`char_length(${t.openText}) <= 20000`),
  check("attempt_answers_seq", sql`${t.clientSeq} >= 0`),
  check("attempt_answers_one_value", sql`${t.selectedLabel} is null or ${t.openText} is null`),
]);

export const attemptEvents = pgTable("attempt_events", {
  id: bigserial("id", { mode: "bigint" }).primaryKey(),
  attemptId: uuid("attempt_id").notNull().references(() => attempts.id),
  opId: uuid("op_id").notNull(),
  type: text("type").notNull(),
  payload: jsonb("payload"),
  outcome: text("outcome", { enum: ["applied", "stale", "rejected_closed", "rejected_lease", "rejected_expired"] }).notNull(),
  leaseEpoch: integer("lease_epoch").notNull(),
  clientSeq: bigint("client_seq", { mode: "bigint" }),
  receivedAt: instant("received_at").notNull().defaultNow(),
}, (t) => [
  unique("attempt_events_idempotency").on(t.attemptId, t.opId),
  index("attempt_events_attempt_id_idx").on(t.attemptId, t.id),
  check("attempt_events_outcome", sql`${t.outcome} in ('applied', 'stale', 'rejected_closed', 'rejected_lease', 'rejected_expired')`),
]);

export const results = pgTable("results", {
  attemptId: uuid("attempt_id").primaryKey().references(() => attempts.id),
  scoringSpecVersion: integer("scoring_spec_version").notNull(),
  mathCorrect: integer("math_correct").notNull(),
  mathTotal: integer("math_total").notNull(),
  ctCorrect: integer("ct_correct").notNull(),
  ctTotal: integer("ct_total").notNull(),
  mathPct: numeric("math_pct", { precision: 5, scale: 2 }).notNull(),
  ctPct: numeric("ct_pct", { precision: 5, scale: 2 }).notNull(),
  combinedPct: numeric("combined_pct", { precision: 5, scale: 2 }).notNull(),
  perTopic: jsonb("per_topic").notNull(),
  computedAt: instant("computed_at").notNull().defaultNow(),
}, (t) => [
  check("results_correct", sql`${t.mathCorrect} between 0 and ${t.mathTotal} and ${t.ctCorrect} between 0 and ${t.ctTotal}`),
  check("results_percentages", sql`${t.mathPct} between 0 and 100 and ${t.ctPct} between 0 and 100 and ${t.combinedPct} between 0 and 100`),
]);

export const attemptReviews = pgTable("attempt_reviews", {
  id: id(),
  attemptId: uuid("attempt_id").notNull().references(() => attempts.id),
  reviewerId: uuid("reviewer_id").notNull().references(() => user.id),
  rubric: jsonb("rubric").notNull(),
  score: numeric("score").notNull(),
  comment: text("comment"),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  index("attempt_reviews_attempt_idx").on(t.attemptId),
  index("attempt_reviews_reviewer_idx").on(t.reviewerId),
]);
