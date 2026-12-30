import { sql } from "drizzle-orm";
import { boolean, char, check, date, index, integer, jsonb, numeric, pgTable, primaryKey, text, unique, uuid } from "drizzle-orm/pg-core";
import { id, instant } from "./columns.ts";
import { questionVersions, skills, topics } from "./content.ts";
import { user } from "./identity.ts";

export const practiceSessions = pgTable("practice_sessions", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id),
  topicId: uuid("topic_id").references(() => topics.id),
  startedAt: instant("started_at").notNull().defaultNow(),
  endedAt: instant("ended_at"),
  questionsAnswered: integer("questions_answered").notNull().default(0),
  correct: integer("correct").notNull().default(0),
}, (t) => [
  index("practice_sessions_user_started_idx").on(t.userId, t.startedAt.desc()),
  index("practice_sessions_topic_idx").on(t.topicId),
  check("practice_sessions_correct", sql`${t.correct} between 0 and ${t.questionsAnswered}`),
]);

export const practiceAnswers = pgTable("practice_answers", {
  id: id(),
  practiceSessionId: uuid("practice_session_id").notNull().references(() => practiceSessions.id),
  questionVersionId: uuid("question_version_id").notNull().references(() => questionVersions.id),
  selectedLabel: char("selected_label", { length: 1 }).notNull(),
  isCorrect: boolean("is_correct").notNull(),
  answeredAt: instant("answered_at").notNull().defaultNow(),
}, (t) => [
  index("practice_answers_session_idx").on(t.practiceSessionId),
  index("practice_answers_question_idx").on(t.questionVersionId),
]);

export const skillMastery = pgTable("skill_mastery", {
  userId: uuid("user_id").notNull().references(() => user.id),
  skillId: uuid("skill_id").notNull().references(() => skills.id),
  score: numeric("score", { precision: 5, scale: 2 }).notNull(),
  evidenceCount: integer("evidence_count").notNull().default(0),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.skillId] }),
  index("skill_mastery_skill_idx").on(t.skillId),
  check("skill_mastery_score", sql`${t.score} between 0 and 100`),
]);

export const learningGoals = pgTable("learning_goals", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id),
  kind: text("kind").notNull(),
  target: integer("target").notNull(),
  dueDate: date("due_date"),
  status: text("status").notNull(),
}, (t) => [index("learning_goals_user_idx").on(t.userId)]);

export const xpEvents = pgTable("xp_events", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id),
  sourceType: text("source_type").notNull(),
  sourceId: uuid("source_id").notNull(),
  amount: integer("amount").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [
  unique("xp_events_source_user").on(t.sourceType, t.sourceId, t.userId),
  index("xp_events_user_idx").on(t.userId),
  check("xp_events_nonzero", sql`${t.amount} <> 0`),
]);

export const achievements = pgTable("achievements", {
  id: id(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  criteria: jsonb("criteria").notNull(),
});

export const userAchievements = pgTable("user_achievements", {
  userId: uuid("user_id").notNull().references(() => user.id),
  achievementId: uuid("achievement_id").notNull().references(() => achievements.id),
  earnedAt: instant("earned_at").notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.achievementId] }),
  index("user_achievements_achievement_idx").on(t.achievementId),
]);

export const streaks = pgTable("streaks", {
  userId: uuid("user_id").primaryKey().references(() => user.id),
  currentDays: integer("current_days").notNull().default(0),
  longestDays: integer("longest_days").notNull().default(0),
  lastActiveDate: date("last_active_date"),
}, (t) => [check("streaks_days", sql`${t.currentDays} between 0 and ${t.longestDays}`)]);
