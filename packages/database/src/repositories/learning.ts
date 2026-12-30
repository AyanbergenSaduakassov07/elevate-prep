/** XP, streaks, practice and mistake review. Every function is scoped to one user. */
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "../client.ts";
import {
  examQuestionSets, examSections, examTemplates, examVersions, questionOptions, questionVersions, subjects, topics,
} from "../schema/content.ts";
import { retiredExamVersions, retiredQuestions, retiredTemplates } from "../retired.ts";
import { attemptAnswers, attempts } from "../schema/exam.ts";
import { user } from "../schema/identity.ts";
import { practiceAnswers, practiceSessions, streaks, xpEvents } from "../schema/learning.ts";
import type { DatabaseReader, DatabaseTransaction } from "./content.ts";

/** Product choice: what each action is worth. A practice question pays once, the first time it is answered right. */
export const XP = { examSubmit: 100, practiceCorrect: 10 } as const;

/** A submitted mock earns XP, streak days and achievements only with this many answers, or half of a shorter exam. */
const MIN_ANSWERED = 10;
const countedMock = sql`attempts.status = 'submitted' and attempts.exam_version_id not in ${retiredExamVersions} and (
  select count(*) from attempt_answers aa
  where aa.attempt_id = attempts.id and (aa.selected_label is not null or aa.open_text ~ '\\S')
) >= (
  select least(${MIN_ANSWERED}, ceil(count(*) / 2.0)) from exam_sections es
  join exam_question_sets eq on eq.exam_section_id = es.id where es.exam_version_id = attempts.exam_version_id
)`;

export function listCountedMocks(db: DatabaseReader, userId: string) {
  return db.select({
    attemptId: attempts.id, templateId: examVersions.templateId,
    /** Every question has an answer. */
    complete: sql<boolean>`(
      select count(*) from attempt_answers aa
      where aa.attempt_id = attempts.id and (aa.selected_label is not null or aa.open_text ~ '\\S')
    ) >= (
      select count(*) from exam_sections es
      join exam_question_sets eq on eq.exam_section_id = es.id where es.exam_version_id = attempts.exam_version_id
    )`,
  }).from(attempts)
    .innerJoin(examVersions, eq(examVersions.id, attempts.examVersionId))
    .where(and(eq(attempts.userId, userId), countedMock));
}

/** Repeating the same source awards nothing. Exam XP is keyed by exam template, so each exam pays once. */
export async function awardXp(
  tx: DatabaseTransaction, userId: string, sourceType: "exam_submit" | "practice_question", sourceId: string, amount: number,
): Promise<number> {
  const rows = await tx.insert(xpEvents).values({ userId, sourceType, sourceId, amount })
    .onConflictDoNothing({ target: [xpEvents.sourceType, xpEvents.sourceId, xpEvents.userId] }).returning({ id: xpEvents.id });
  return rows.length ? amount : 0;
}

const zoneOf = (userId: string) => sql`coalesce((select timezone from profiles where user_id = ${userId}), 'Asia/Almaty')`;

/**
 * Recounted from the activity itself, so a late-finalized attempt lands on the day it was due.
 * The caller holds the user row lock.
 */
export async function refreshStreak(tx: DatabaseTransaction, userId: string): Promise<void> {
  await tx.execute(sql`
    with activity as (
      select a.answered_at as at from practice_answers a
        join practice_sessions s on s.id = a.practice_session_id
        where s.user_id = ${userId} and a.question_version_id not in ${retiredQuestions}
      union all
      select submitted_at from attempts where user_id = ${userId} and ${countedMock}
    ), days as (select distinct (at at time zone ${zoneOf(userId)})::date as d from activity),
    runs as (
      select count(*)::int as n, max(d) as last from (select d, d - (row_number() over (order by d))::int as g from days) r group by g
    )
    insert into streaks (user_id, current_days, longest_days, last_active_date)
    select ${userId}, (select n from runs order by last desc limit 1), max(n), max(last) from runs having count(*) > 0
    on conflict (user_id) do update set current_days = excluded.current_days,
      longest_days = excluded.longest_days, last_active_date = excluded.last_active_date`);
}

/** Distinct questions answered today (mock and practice), in the user's time zone. Feeds the daily goal only, never XP. */
export async function countAnsweredToday(db: DatabaseReader, userId: string): Promise<number> {
  const today = sql`(now() at time zone ${zoneOf(userId)})::date`;
  const { rows } = await db.execute<{ n: number }>(sql`
    select count(*)::int as n from (
      select distinct eq.question_version_id from attempt_answers aa
        join attempts a on a.id = aa.attempt_id
        join exam_sections es on es.exam_version_id = a.exam_version_id and es.position = aa.section_position
        join exam_question_sets eq on eq.exam_section_id = es.id and eq.position = aa.question_position
        where a.user_id = ${userId} and (aa.selected_label is not null or aa.open_text ~ '\\S')
          and (aa.updated_at at time zone ${zoneOf(userId)})::date = ${today}
      union
      select p.question_version_id from practice_answers p
        join practice_sessions s on s.id = p.practice_session_id
        where s.user_id = ${userId} and (p.answered_at at time zone ${zoneOf(userId)})::date = ${today}
    ) answered`);
  return rows[0]!.n;
}

/** A streak is still alive if the last active day is today or yesterday in the user's time zone. */
export async function getProgressTotals(db: DatabaseReader, userId: string) {
  const [xp] = await db.select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int` })
    .from(xpEvents).where(and(eq(xpEvents.userId, userId), sql`not (
      (${xpEvents.sourceType} = 'exam_submit' and ${xpEvents.sourceId} in ${retiredTemplates}) or
      (${xpEvents.sourceType} = 'practice_question' and ${xpEvents.sourceId} in ${retiredQuestions})
    )`));
  const [streak] = await db.select({
    current: streaks.currentDays, longest: streaks.longestDays,
    alive: sql<boolean>`${streaks.lastActiveDate} >= (now() at time zone ${zoneOf(userId)})::date - 1`,
  }).from(streaks).where(eq(streaks.userId, userId));
  const [practice] = await db.select({
    answered: sql<number>`count(distinct ${practiceAnswers.questionVersionId})::int`,
    correct: sql<number>`count(distinct ${practiceAnswers.questionVersionId}) filter (where ${practiceAnswers.isCorrect})::int`,
  }).from(practiceAnswers).innerJoin(practiceSessions, eq(practiceSessions.id, practiceAnswers.practiceSessionId))
    .where(and(eq(practiceSessions.userId, userId), sql`${practiceAnswers.questionVersionId} not in ${retiredQuestions}`));
  return {
    xp: xp!.total, streakDays: streak?.alive ? streak.current : 0, longestStreakDays: streak?.longest ?? 0,
    practiceAnswered: practice!.answered, practiceCorrect: practice!.correct,
  };
}

/** Topics that have a scored question on a published mock. */
export function listExamTopics(db: DatabaseReader) {
  return db.selectDistinct({ id: topics.id, name: topics.name, subjectCode: subjects.code }).from(examVersions)
    .innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
    .innerJoin(examSections, eq(examSections.examVersionId, examVersions.id))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .innerJoin(topics, eq(topics.id, questionVersions.topicId))
    .innerJoin(subjects, eq(subjects.id, topics.subjectId))
    .where(and(eq(examTemplates.mode, "cardiff_mock"), eq(examVersions.status, "published"), eq(questionVersions.kind, "mcq")))
    .orderBy(asc(topics.name));
}

const optionsOf = (db: DatabaseReader, versionIds: string[]) => db.select({
  questionVersionId: questionOptions.questionVersionId, label: questionOptions.label,
  body: questionOptions.body, isCorrect: questionOptions.isCorrect,
}).from(questionOptions).where(inArray(questionOptions.questionVersionId, versionIds)).orderBy(asc(questionOptions.sort));

/** Multiple-choice questions of published practice templates. Includes keys: never send these rows to a client. */
export async function listPracticeQuestions(db: DatabaseReader) {
  const rows = await db.select({
    questionVersionId: questionVersions.id, stem: questionVersions.stem, explanation: questionVersions.explanation,
    topicId: topics.id, topic: topics.name, subjectCode: subjects.code,
  }).from(examVersions)
    .innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
    .innerJoin(examSections, eq(examSections.examVersionId, examVersions.id))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .innerJoin(topics, eq(topics.id, questionVersions.topicId))
    .innerJoin(subjects, eq(subjects.id, topics.subjectId))
    .where(and(sql`${examTemplates.id} not in ${retiredTemplates}`, eq(examTemplates.mode, "practice"), eq(examVersions.status, "published"), eq(questionVersions.kind, "mcq")))
    .orderBy(asc(topics.name), asc(examSections.position), asc(examQuestionSets.position));
  if (rows.length === 0) return [];
  const options = await optionsOf(db, rows.map((r) => r.questionVersionId));
  return rows.map((row) => ({ ...row, options: options.filter((o) => o.questionVersionId === row.questionVersionId) }));
}

/**
 * Stores one practice answer; correctness comes from the stored key. The first answer to a question in a
 * session is final, so a repeat returns it unchanged. Returns nothing for another user's session.
 */
export async function recordPracticeAnswer(
  db: Database, userId: string,
  input: { sessionId: string; topicId: string | null; questionVersionId: string; label: string },
): Promise<{ isCorrect: boolean } | undefined> {
  const { sessionId, topicId, questionVersionId, label } = input;
  return db.transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");
    await tx.insert(practiceSessions).values({ id: sessionId, userId, topicId }).onConflictDoNothing();
    const own = and(eq(practiceSessions.id, sessionId), eq(practiceSessions.userId, userId));
    const [session] = await tx.select({ id: practiceSessions.id }).from(practiceSessions).where(own);
    if (!session) return undefined;
    const [prior] = await tx.select({ isCorrect: practiceAnswers.isCorrect }).from(practiceAnswers)
      .where(and(eq(practiceAnswers.practiceSessionId, sessionId), eq(practiceAnswers.questionVersionId, questionVersionId)));
    if (prior) return prior;
    const [option] = await tx.select({ isCorrect: questionOptions.isCorrect }).from(questionOptions)
      .where(and(eq(questionOptions.questionVersionId, questionVersionId), eq(questionOptions.label, label)));
    if (!option) return undefined;
    const { isCorrect } = option;
    await tx.insert(practiceAnswers).values({ practiceSessionId: sessionId, questionVersionId, selectedLabel: label, isCorrect });
    await tx.update(practiceSessions).set({
      questionsAnswered: sql`${practiceSessions.questionsAnswered} + 1`,
      correct: sql`${practiceSessions.correct} + ${isCorrect ? 1 : 0}`, endedAt: sql`now()`,
    }).where(own);
    if (isCorrect) await awardXp(tx, userId, "practice_question", questionVersionId, XP.practiceCorrect);
    await refreshStreak(tx, userId);
    return { isCorrect };
  });
}

/** Newest first. `topic` is null for a mixed set. */
export function listPracticeSessions(db: DatabaseReader, userId: string) {
  return db.select({
    id: practiceSessions.id, topic: topics.name, startedAt: practiceSessions.startedAt,
    answered: practiceSessions.questionsAnswered, correct: practiceSessions.correct,
  }).from(practiceSessions).leftJoin(topics, eq(topics.id, practiceSessions.topicId))
    .where(and(eq(practiceSessions.userId, userId), sql`not exists (
      select 1 from practice_answers a
      where a.practice_session_id = ${practiceSessions.id} and a.question_version_id in ${retiredQuestions}
    )`)).orderBy(desc(practiceSessions.startedAt)).limit(50);
}

/**
 * Questions whose latest answer by this user was wrong or missing. Only submitted mocks and answered practice
 * questions are read, so every key returned here has already been shown to the user.
 */
export async function listMistakes(db: DatabaseReader, userId: string, limit = 50) {
  const exam = await db.select({
    questionVersionId: questionVersions.id, chosen: attemptAnswers.selectedLabel, at: attempts.submittedAt,
  }).from(attempts)
    .innerJoin(examSections, eq(examSections.examVersionId, attempts.examVersionId))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .leftJoin(attemptAnswers, and(eq(attemptAnswers.attemptId, attempts.id),
      eq(attemptAnswers.sectionPosition, examSections.position), eq(attemptAnswers.questionPosition, examQuestionSets.position)))
    .where(and(eq(attempts.userId, userId), eq(attempts.status, "submitted"), eq(questionVersions.kind, "mcq"),
      sql`${attempts.examVersionId} not in ${retiredExamVersions}`));
  const practice = await db.select({
    questionVersionId: practiceAnswers.questionVersionId, chosen: practiceAnswers.selectedLabel, at: practiceAnswers.answeredAt,
  }).from(practiceAnswers).innerJoin(practiceSessions, eq(practiceSessions.id, practiceAnswers.practiceSessionId))
    .where(and(eq(practiceSessions.userId, userId), sql`${practiceAnswers.questionVersionId} not in ${retiredQuestions}`));
  // shortcut: reads the user's whole answer history; move the "latest per question" step into SQL if that gets slow.
  const latest = new Map<string, string | null>();
  for (const row of [...exam, ...practice].sort((a, b) => b.at!.getTime() - a.at!.getTime())) {
    if (!latest.has(row.questionVersionId)) latest.set(row.questionVersionId, row.chosen);
  }
  if (latest.size === 0) return [];
  const options = await optionsOf(db, [...latest.keys()]);
  const wrong = [...latest].filter(([id, chosen]) => !options.some((o) => o.questionVersionId === id && o.label === chosen && o.isCorrect))
    .slice(0, limit);
  if (wrong.length === 0) return [];
  const questions = await db.select({
    id: questionVersions.id, stem: questionVersions.stem, explanation: questionVersions.explanation, topic: topics.name,
  }).from(questionVersions).innerJoin(topics, eq(topics.id, questionVersions.topicId))
    .where(inArray(questionVersions.id, wrong.map(([id]) => id)));
  return wrong.map(([id, chosen]) => {
    const own = options.filter((o) => o.questionVersionId === id);
    return {
      ...questions.find((q) => q.id === id)!,
      chosen: own.find((o) => o.label === chosen),
      correct: own.find((o) => o.isCorrect)!,
    };
  });
}
