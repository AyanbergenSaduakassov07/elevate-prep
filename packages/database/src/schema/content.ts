import { sql } from "drizzle-orm";
import {
  boolean, char, check, foreignKey, index, integer, jsonb, pgTable, primaryKey,
  smallint, text, unique, uniqueIndex, uuid, type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { id, instant } from "./columns.ts";
import { user } from "./identity.ts";

const versionStatuses = ["draft", "review", "published", "archived"] as const;

export const subjects = pgTable("subjects", {
  id: id(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
});

export const topics = pgTable("topics", {
  id: id(),
  subjectId: uuid("subject_id").notNull().references(() => subjects.id),
  code: text("code").notNull(),
  name: text("name").notNull(),
  sort: integer("sort").notNull().default(0),
}, (t) => [unique("topics_subject_code").on(t.subjectId, t.code)]);

export const skills = pgTable("skills", {
  id: id(),
  topicId: uuid("topic_id").notNull().references(() => topics.id),
  code: text("code").notNull(),
  name: text("name").notNull(),
}, (t) => [unique("skills_topic_code").on(t.topicId, t.code)]);

export const questions = pgTable("questions", {
  id: id(),
  subjectId: uuid("subject_id").notNull().references(() => subjects.id),
  currentVersionId: uuid("current_version_id").references((): AnyPgColumn => questionVersions.id),
  createdBy: uuid("created_by").references(() => user.id),
  archivedAt: instant("archived_at"),
}, (t) => [
  index("questions_subject_idx").on(t.subjectId),
  index("questions_current_version_idx").on(t.currentVersionId),
  index("questions_creator_idx").on(t.createdBy),
]);

export const questionVersions = pgTable("question_versions", {
  id: id(),
  questionId: uuid("question_id").notNull().references(() => questions.id),
  versionNo: integer("version_no").notNull(),
  status: text("status", { enum: versionStatuses }).notNull().default("draft"),
  kind: text("kind", { enum: ["mcq", "open"] }).notNull(),
  stem: jsonb("stem").notNull(),
  explanation: jsonb("explanation"),
  difficulty: smallint("difficulty").notNull(),
  topicId: uuid("topic_id").notNull().references(() => topics.id),
  skillId: uuid("skill_id").references(() => skills.id),
  contentHash: text("content_hash").notNull(),
  createdBy: uuid("created_by").references(() => user.id),
  reviewedBy: uuid("reviewed_by").references(() => user.id),
  publishedAt: instant("published_at"),
}, (t) => [
  unique("question_versions_question_version").on(t.questionId, t.versionNo),
  index("question_versions_topic_idx").on(t.topicId),
  index("question_versions_skill_idx").on(t.skillId),
  index("question_versions_creator_idx").on(t.createdBy),
  index("question_versions_reviewer_idx").on(t.reviewedBy),
  check("question_versions_status", sql`${t.status} in ('draft', 'review', 'published', 'archived')`),
  check("question_versions_kind", sql`${t.kind} in ('mcq', 'open')`),
  check("question_versions_difficulty", sql`${t.difficulty} between 1 and 5`),
]);

export const questionOptions = pgTable("question_options", {
  id: id(),
  questionVersionId: uuid("question_version_id").notNull().references(() => questionVersions.id),
  label: char("label", { length: 1 }).notNull(),
  body: jsonb("body").notNull(),
  isCorrect: boolean("is_correct").notNull().default(false),
  sort: smallint("sort").notNull(),
}, (t) => [
  unique("question_options_version_label").on(t.questionVersionId, t.label),
  uniqueIndex("question_options_one_correct").on(t.questionVersionId).where(sql`${t.isCorrect}`),
]);

export const questionAssets = pgTable("question_assets", {
  id: id(),
  questionVersionId: uuid("question_version_id").notNull().references(() => questionVersions.id),
  storageKey: text("storage_key").notNull(),
  mime: text("mime").notNull(),
  bytes: integer("bytes").notNull(),
  sha256: text("sha256").notNull(),
  altText: text("alt_text").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
}, (t) => [
  index("question_assets_version_idx").on(t.questionVersionId),
  check("question_assets_mime", sql`${t.mime} in ('image/png', 'image/jpeg', 'image/webp')`),
  check("question_assets_bytes", sql`${t.bytes} between 1 and 5242880`),
  check("question_assets_alt", sql`btrim(${t.altText}) <> ''`),
]);

export const examTemplates = pgTable("exam_templates", {
  id: id(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  mode: text("mode", { enum: ["cardiff_mock", "practice"] }).notNull(),
  createdBy: uuid("created_by").references(() => user.id),
  isFree: boolean("is_free").notNull().default(false),
}, (t) => [
  index("exam_templates_creator_idx").on(t.createdBy),
  check("exam_templates_mode", sql`${t.mode} in ('cardiff_mock', 'practice')`),
]);

export const examVersions = pgTable("exam_versions", {
  id: id(),
  templateId: uuid("template_id").notNull().references(() => examTemplates.id),
  versionNo: integer("version_no").notNull(),
  status: text("status", { enum: versionStatuses }).notNull().default("draft"),
  scoringSpec: jsonb("scoring_spec").notNull(),
  allowedTools: text("allowed_tools").array().notNull().default(sql`'{}'`),
  publishedAt: instant("published_at"),
  publishedBy: uuid("published_by").references(() => user.id),
}, (t) => [
  unique("exam_versions_template_version").on(t.templateId, t.versionNo),
  uniqueIndex("exam_versions_one_live").on(t.templateId).where(sql`${t.status} = 'published'`),
  index("exam_versions_publisher_idx").on(t.publishedBy),
  check("exam_versions_status", sql`${t.status} in ('draft', 'review', 'published', 'archived')`),
]);

export const examSections = pgTable("exam_sections", {
  id: id(),
  examVersionId: uuid("exam_version_id").notNull().references(() => examVersions.id),
  position: smallint("position").notNull(),
  subjectId: uuid("subject_id").notNull().references(() => subjects.id),
  title: text("title").notNull(),
  durationSeconds: integer("duration_seconds").notNull(),
  breakAfterSeconds: integer("break_after_seconds").notNull().default(0),
}, (t) => [
  unique("exam_sections_version_position").on(t.examVersionId, t.position),
  index("exam_sections_subject_idx").on(t.subjectId),
  check("exam_sections_duration", sql`${t.durationSeconds} > 0 and ${t.breakAfterSeconds} >= 0`),
  check("exam_sections_position", sql`${t.position} > 0`),
]);

export const examQuestionSets = pgTable("exam_question_sets", {
  examSectionId: uuid("exam_section_id").notNull(),
  position: smallint("position").notNull(),
  questionVersionId: uuid("question_version_id").notNull().references(() => questionVersions.id),
  points: smallint("points").notNull().default(1),
  countsInScore: boolean("counts_in_score").notNull(),
}, (t) => [
  primaryKey({ columns: [t.examSectionId, t.position] }),
  foreignKey({ columns: [t.examSectionId], foreignColumns: [examSections.id] }),
  unique("exam_question_sets_section_question").on(t.examSectionId, t.questionVersionId),
  index("exam_question_sets_question_idx").on(t.questionVersionId),
  check("exam_question_sets_position_points", sql`${t.position} > 0 and ${t.points} >= 0`),
]);
