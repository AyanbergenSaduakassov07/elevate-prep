import { and, asc, desc, eq, inArray, notInArray, sql, type SQL } from "drizzle-orm";
import { RETIRED_DEMO_CODES } from "../retired.ts";
import {
  examQuestionSets, examSections, examTemplates, examVersions, questionVersions, subjects, topics,
} from "../schema/content.ts";
import { attempts, results } from "../schema/exam.ts";
import type { DatabaseReader } from "./content.ts";

export interface PublishedExam {
  code: string;
  title: string;
  isFree: boolean;
  templateId: string;
  versionId: string;
  sections: { position: number; subjectCode: string; title: string; durationSeconds: number; questions: number }[];
}

export function listPublishedExams(db: DatabaseReader, code?: string) {
  return listExamsWhere(db, and(eq(examVersions.status, "published"), code === undefined ? undefined : eq(examTemplates.code, code)));
}

/** These versions whatever their status: an archived exam stays reachable while an attempt at it is open. */
export function listExamVersions(db: DatabaseReader, versionIds: string[]) {
  return listExamsWhere(db, inArray(examVersions.id, versionIds));
}

async function listExamsWhere(db: DatabaseReader, condition: SQL | undefined): Promise<PublishedExam[]> {
  const rows = await db.select({
    code: examTemplates.code, title: examTemplates.title, isFree: examTemplates.isFree, templateId: examTemplates.id, versionId: examVersions.id,
    position: examSections.position, subjectCode: subjects.code, sectionTitle: examSections.title,
    durationSeconds: examSections.durationSeconds,
    questions: sql<number>`count(${examQuestionSets.position})::int`,
  }).from(examVersions)
    .innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
    .innerJoin(examSections, eq(examSections.examVersionId, examVersions.id))
    .innerJoin(subjects, eq(subjects.id, examSections.subjectId))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .where(and(condition, eq(examTemplates.mode, "cardiff_mock"), notInArray(examTemplates.code, RETIRED_DEMO_CODES)))
    .groupBy(examTemplates.id, examVersions.id, examSections.id, subjects.id)
    .orderBy(asc(examTemplates.title), asc(examTemplates.id), asc(examSections.position));
  const exams = new Map<string, PublishedExam>();
  for (const { position, subjectCode, sectionTitle, durationSeconds, questions, ...exam } of rows) {
    const entry = exams.get(exam.versionId) ?? { ...exam, sections: [] };
    entry.sections.push({ position, subjectCode, title: sectionTitle, durationSeconds, questions });
    exams.set(exam.versionId, entry);
  }
  return [...exams.values()];
}

/** Every attempt of one user, newest first, with its exam and (once submitted) its result. */
export function listAttemptSummaries(db: DatabaseReader, userId: string) {
  return db.select({
    id: attempts.id, versionId: attempts.examVersionId, code: examTemplates.code, title: examTemplates.title, status: attempts.status,
    startedAt: attempts.startedAt, submittedAt: attempts.submittedAt, invalidatedReason: attempts.invalidatedReason,
    result: results,
  }).from(attempts)
    .innerJoin(examVersions, eq(examVersions.id, attempts.examVersionId))
    .innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
    .leftJoin(results, eq(results.attemptId, attempts.id))
    .where(and(eq(attempts.userId, userId), notInArray(examTemplates.code, RETIRED_DEMO_CODES)))
    .orderBy(desc(attempts.startedAt), desc(attempts.id));
}

export function listTopics(db: DatabaseReader) {
  return db.select({ id: topics.id, name: topics.name, subjectCode: subjects.code }).from(topics)
    .innerJoin(subjects, eq(subjects.id, topics.subjectId));
}

/** Explanations of a submitted attempt. Returns nothing for another user or an unfinished attempt. */
export function getReviewNotes(db: DatabaseReader, userId: string, attemptId: string) {
  return db.select({
    sectionPosition: examSections.position, questionPosition: examQuestionSets.position,
    explanation: questionVersions.explanation,
  }).from(attempts)
    .innerJoin(examSections, eq(examSections.examVersionId, attempts.examVersionId))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .where(and(eq(attempts.userId, userId), eq(attempts.id, attemptId), eq(attempts.status, "submitted")));
}
