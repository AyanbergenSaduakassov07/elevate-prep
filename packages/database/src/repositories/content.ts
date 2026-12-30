import { and, asc, eq, inArray } from "drizzle-orm";
import type { Database } from "../client.ts";
import { examQuestionSets, examSections, examVersions, questionAssets, questionOptions, questionVersions, subjects } from "../schema/content.ts";

export type DatabaseTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DatabaseReader = Database | DatabaseTransaction;

type ExamVersionRow = typeof examVersions.$inferSelect;
export type ExamSection = typeof examSections.$inferSelect & { subjectCode: string };
export type ExamVersion = ExamVersionRow & { sections: ExamSection[] };

export function getPublishedExamVersion(db: DatabaseReader, versionId: string): Promise<ExamVersion | undefined> {
  return readExamVersion(db, versionId, false);
}

export function getExamSnapshot(db: DatabaseReader, versionId: string): Promise<ExamVersion | undefined> {
  return readExamVersion(db, versionId, true);
}

async function readExamVersion(
  db: DatabaseReader, versionId: string, includeArchived: boolean,
): Promise<ExamVersion | undefined> {
  const [version] = await db.select().from(examVersions)
    .where(and(eq(examVersions.id, versionId), inArray(examVersions.status, includeArchived ? ["published", "archived"] : ["published"])));
  if (!version) return undefined;
  const sections = await db.select({
    id: examSections.id,
    examVersionId: examSections.examVersionId,
    position: examSections.position,
    subjectId: examSections.subjectId,
    subjectCode: subjects.code,
    title: examSections.title,
    durationSeconds: examSections.durationSeconds,
    breakAfterSeconds: examSections.breakAfterSeconds,
  }).from(examSections).innerJoin(subjects, eq(subjects.id, examSections.subjectId))
    .where(eq(examSections.examVersionId, versionId)).orderBy(asc(examSections.position));
  return { ...version, sections };
}

const placement = {
  sectionId: examSections.id,
  sectionPosition: examSections.position,
  subjectCode: subjects.code,
  questionPosition: examQuestionSets.position,
  questionVersionId: questionVersions.id,
  kind: questionVersions.kind,
  topicId: questionVersions.topicId,
  points: examQuestionSets.points,
  countsInScore: examQuestionSets.countsInScore,
};

type ExamOption = Pick<typeof questionOptions.$inferSelect, "id" | "label" | "body" | "sort">;
export interface ExamQuestion {
  sectionId: string;
  sectionPosition: number;
  subjectCode: string;
  questionPosition: number;
  questionVersionId: string;
  kind: "mcq" | "open";
  topicId: string;
  points: number;
  countsInScore: boolean;
  stem: unknown;
  options: ExamOption[];
  assets: (typeof questionAssets.$inferSelect)[];
}

export async function getExamQuestions(db: DatabaseReader, versionId: string): Promise<ExamQuestion[]> {
  const rows = await db.select({ ...placement, stem: questionVersions.stem })
    .from(examSections)
    .innerJoin(subjects, eq(subjects.id, examSections.subjectId))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .where(eq(examSections.examVersionId, versionId))
    .orderBy(asc(examSections.position), asc(examQuestionSets.position));
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.questionVersionId);
  const options = await db.select({
    questionVersionId: questionOptions.questionVersionId,
    id: questionOptions.id,
    label: questionOptions.label,
    body: questionOptions.body,
    sort: questionOptions.sort,
  }).from(questionOptions).where(inArray(questionOptions.questionVersionId, ids))
    .orderBy(asc(questionOptions.sort), asc(questionOptions.label));
  const assets = await db.select().from(questionAssets).where(inArray(questionAssets.questionVersionId, ids));
  return rows.map((row) => ({
    ...row,
    options: options.filter((option) => option.questionVersionId === row.questionVersionId),
    assets: assets.filter((asset) => asset.questionVersionId === row.questionVersionId),
  }));
}

export type ExamAnswerKey = Omit<ExamQuestion, "stem" | "options" | "assets"> & { correctLabel: string | null };

/** Server-only projection for scoring. The labels match attempt_answers.selected_label. */
export async function getExamAnswerKeys(db: DatabaseReader, versionId: string): Promise<ExamAnswerKey[]> {
  return db.select({ ...placement, correctLabel: questionOptions.label }).from(examSections)
    .innerJoin(subjects, eq(subjects.id, examSections.subjectId))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .leftJoin(questionOptions, and(eq(questionOptions.questionVersionId, questionVersions.id), eq(questionOptions.isCorrect, true)))
    .where(eq(examSections.examVersionId, versionId))
    .orderBy(asc(examSections.position), asc(examQuestionSets.position));
}
