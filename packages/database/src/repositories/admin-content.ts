import { createHash } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { Database } from "../client.ts";
import {
  examQuestionSets, examSections, examTemplates, examVersions, questionAssets, questionOptions,
  questions, questionVersions, subjects, topics,
} from "../schema/content.ts";
import { auditLogs } from "../schema/audit.ts";
import { topicCode } from "../seed.ts";
import { writeAudit, type Actor } from "./audit.ts";
import type { DatabaseReader, DatabaseTransaction } from "./content.ts";

export type AdminResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };
export type SubjectCode = "math" | "critical_thinking";
const SUBJECT_NAMES: Record<SubjectCode, string> = { math: "Mathematics", critical_thinking: "Critical Thinking" };

export interface QuestionDraft {
  /** All absent for a new question. The base fields are the version and text the editor started from. */
  questionId?: string | undefined;
  baseVersionId?: string | undefined;
  baseHash?: string | undefined;
  subjectCode: SubjectCode;
  kind: "mcq" | "open";
  topic: string;
  difficulty: number;
  stem: unknown;
  explanation: unknown;
  options: readonly { label: string; body: unknown; isCorrect: boolean }[];
}

/** One version per question: the newest one, or (`current`) the published one that new exams use. */
export async function listQuestionVersions(db: DatabaseReader, which: "latest" | "current") {
  const rows = await db.selectDistinctOn([questionVersions.questionId], {
    questionId: questionVersions.questionId, versionId: questionVersions.id, versionNo: questionVersions.versionNo,
    status: questionVersions.status, contentHash: questionVersions.contentHash, kind: questionVersions.kind, difficulty: questionVersions.difficulty,
    stem: questionVersions.stem, explanation: questionVersions.explanation, topic: topics.name, subjectCode: subjects.code,
  }).from(questionVersions)
    .innerJoin(questions, eq(questions.id, questionVersions.questionId))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .innerJoin(topics, eq(topics.id, questionVersions.topicId))
    .where(and(
      isNull(questions.archivedAt),
      which === "current" ? and(eq(questions.currentVersionId, questionVersions.id), eq(questionVersions.status, "published")) : undefined,
    ))
    .orderBy(questionVersions.questionId, desc(questionVersions.versionNo));
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.versionId);
  const options = await db.select().from(questionOptions).where(inArray(questionOptions.questionVersionId, ids))
    .orderBy(asc(questionOptions.sort));
  const returns = await db.select({ versionId: auditLogs.targetId, reason: auditLogs.reason }).from(auditLogs)
    .where(and(eq(auditLogs.action, "question.return"), inArray(auditLogs.targetId, ids))).orderBy(asc(auditLogs.id));
  const notes = new Map(returns.map((r) => [r.versionId, r.reason]));
  return rows.map((row) => ({
    ...row,
    options: options.filter((o) => o.questionVersionId === row.versionId),
    note: row.status === "draft" ? notes.get(row.versionId) ?? null : null,
  }));
}

async function ensureSubject(tx: DatabaseTransaction, code: SubjectCode): Promise<string> {
  await tx.insert(subjects).values({ code, name: SUBJECT_NAMES[code] }).onConflictDoNothing({ target: subjects.code });
  const [row] = await tx.select({ id: subjects.id }).from(subjects).where(eq(subjects.code, code));
  return row!.id;
}

async function ensureTopic(tx: DatabaseTransaction, subjectId: string, name: string): Promise<string> {
  const code = topicCode(name);
  await tx.insert(topics).values({ subjectId, code, name }).onConflictDoNothing({ target: [topics.subjectId, topics.code] });
  const [row] = await tx.select({ id: topics.id }).from(topics).where(and(eq(topics.subjectId, subjectId), eq(topics.code, code)));
  return row!.id;
}

const CHANGED = "This question changed since you opened it. Reload the page and check it again.";

/** Locks the question, so edits and review steps on it happen one at a time. */
async function lockLatest(tx: DatabaseTransaction, questionId: string) {
  const [question] = await tx.select().from(questions).where(eq(questions.id, questionId)).for("update");
  if (!question || question.archivedAt) return undefined;
  const [latest] = await tx.select().from(questionVersions).where(eq(questionVersions.questionId, questionId))
    .orderBy(desc(questionVersions.versionNo)).limit(1);
  return latest && { question, latest };
}

/**
 * Creates a question, updates its draft, or (once published) adds a new draft version. A published
 * version is never touched, so exams and attempts keep exactly what they had.
 */
export function saveQuestion(db: Database, actor: Actor, input: QuestionDraft): Promise<AdminResult<{ questionId: string; versionId: string }>> {
  return db.transaction(async (tx) => {
    const subjectId = await ensureSubject(tx, input.subjectCode);
    let questionId = input.questionId;
    let previous: typeof questionVersions.$inferSelect | undefined;
    if (questionId) {
      const found = await lockLatest(tx, questionId);
      if (!found) return { ok: false, error: "That question no longer exists." };
      previous = found.latest;
      if (previous.id !== input.baseVersionId || previous.contentHash !== input.baseHash) return { ok: false, error: CHANGED };
      if (previous.status === "review") return { ok: false, error: "Return the question to draft before editing it." };
      if (found.question.subjectId !== subjectId) return { ok: false, error: "A question cannot move to another section." };
    } else {
      const [row] = await tx.insert(questions).values({ subjectId, createdBy: actor.id }).returning({ id: questions.id });
      questionId = row!.id;
    }
    const contentHash = createHash("sha256")
      .update(JSON.stringify([input.kind, input.topic, input.difficulty, input.stem, input.explanation, input.options])).digest("hex");
    const values = {
      kind: input.kind, difficulty: input.difficulty, stem: input.stem, explanation: input.explanation, contentHash,
      topicId: await ensureTopic(tx, subjectId, input.topic),
    };
    let versionId: string;
    if (previous?.status === "draft") {
      versionId = previous.id;
      await tx.delete(questionOptions).where(eq(questionOptions.questionVersionId, versionId));
      await tx.update(questionVersions).set({ ...values, skillId: values.topicId === previous.topicId ? previous.skillId : null })
        .where(eq(questionVersions.id, versionId));
    } else {
      const [row] = await tx.insert(questionVersions).values({
        ...values, questionId, versionNo: (previous?.versionNo ?? 0) + 1, createdBy: actor.id,
        skillId: values.topicId === previous?.topicId ? previous.skillId : null,
      }).returning({ id: questionVersions.id });
      versionId = row!.id;
      if (previous) {
        const assets = await tx.select().from(questionAssets).where(eq(questionAssets.questionVersionId, previous.id));
        if (assets.length) await tx.insert(questionAssets).values(assets.map(({ id: _, ...asset }) => ({ ...asset, questionVersionId: versionId })));
      }
    }
    if (input.options.length) {
      await tx.insert(questionOptions).values(input.options.map((o, i) => ({ ...o, questionVersionId: versionId, sort: i + 1 })));
    }
    await writeAudit(tx, actor, {
      action: input.questionId ? "question.edit" : "question.create", targetType: "question", targetId: questionId,
      before: previous && { versionId: previous.id, versionNo: previous.versionNo, contentHash: previous.contentHash },
      after: { versionId, contentHash },
    });
    return { ok: true, questionId, versionId };
  });
}

export type ReviewStep = "submit" | "publish" | "return";
const STEPS = { submit: ["draft", "review"], publish: ["review", "published"], return: ["review", "draft"] } as const;

/** draft -> review -> published, or back to draft with a reason. */
export function reviewQuestion(
  db: Database, actor: Actor, { versionId, contentHash, step, note = "" }: { versionId: string; contentHash: string; step: ReviewStep; note?: string },
): Promise<AdminResult> {
  const [from, to] = STEPS[step];
  return db.transaction(async (tx) => {
    if (step === "return" && !note.trim()) return { ok: false, error: "Say what needs to change." };
    const [version] = await tx.select({ questionId: questionVersions.questionId }).from(questionVersions).where(eq(questionVersions.id, versionId));
    const found = version && await lockLatest(tx, version.questionId);
    if (!found || found.latest.id !== versionId || found.latest.status !== from || found.latest.contentHash !== contentHash) {
      return { ok: false, error: CHANGED };
    }
    await tx.update(questionVersions).set({ status: to, ...(step === "publish" && { reviewedBy: actor.id }) })
      .where(eq(questionVersions.id, versionId));
    if (step === "publish") await tx.update(questions).set({ currentVersionId: versionId }).where(eq(questions.id, found.question.id));
    await writeAudit(tx, actor, {
      action: `question.${step}`, targetType: "question_version", targetId: versionId,
      ...(step === "return" && { reason: note.trim() }), before: { status: from }, after: { status: to },
    });
    return { ok: true };
  });
}

export function listExams(db: DatabaseReader) {
  return db.select({
    versionId: examVersions.id, templateId: examTemplates.id, code: examTemplates.code, title: examTemplates.title,
    isFree: examTemplates.isFree, versionNo: examVersions.versionNo, status: examVersions.status,
    questions: sql<number>`count(${examQuestionSets.position})::int`,
  }).from(examVersions)
    .innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
    .leftJoin(examSections, eq(examSections.examVersionId, examVersions.id))
    .leftJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .groupBy(examTemplates.id, examVersions.id)
    .orderBy(asc(examTemplates.title), desc(examVersions.versionNo));
}

export interface NewMock {
  code: string;
  title: string;
  isFree: boolean;
  mathMinutes: number;
  ctMinutes: number;
  versionIds: readonly string[];
}

async function pickQuestions(tx: DatabaseTransaction, versionIds: readonly string[]) {
  const rows = await tx.select({
    versionId: questionVersions.id, kind: questionVersions.kind, subjectId: questions.subjectId, subjectCode: subjects.code,
  }).from(questionVersions)
    .innerJoin(questions, and(eq(questions.id, questionVersions.questionId), eq(questions.currentVersionId, questionVersions.id)))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(and(inArray(questionVersions.id, [...versionIds]), eq(questionVersions.status, "published"), isNull(questions.archivedAt)));
  return versionIds.flatMap((id) => rows.filter((row) => row.versionId === id));
}

/** Publishes a new mock: Mathematics then Critical Thinking, open questions last and unscored. */
export function publishMock(
  db: Database, actor: Actor, input: NewMock,
  /** Judges exactly the questions about to be published; a message refuses them. */
  check: (picked: Awaited<ReturnType<typeof pickQuestions>>) => string | null,
): Promise<AdminResult<{ versionId: string }>> {
  return db.transaction(async (tx) => {
    const picked = await pickQuestions(tx, input.versionIds);
    if (picked.length !== input.versionIds.length) {
      return { ok: false, error: "Only the current published version of a question can go into an exam. Reload and choose again." };
    }
    const problem = check(picked);
    if (problem) return { ok: false, error: problem };
    const sections = ([["math", input.mathMinutes], ["critical_thinking", input.ctMinutes]] as const).map(([code, minutes]) => ({
      code, minutes,
      items: picked.filter((q) => q.subjectCode === code).sort((a, b) => Number(a.kind === "open") - Number(b.kind === "open")),
    }));
    if (!sections.every((s) => s.items.some((q) => q.kind === "mcq"))) {
      return { ok: false, error: "Both Mathematics and Critical Thinking need multiple-choice questions." };
    }
    const [template] = await tx.insert(examTemplates).values({
      code: input.code, title: input.title, isFree: input.isFree, mode: "cardiff_mock", createdBy: actor.id,
    }).onConflictDoNothing({ target: examTemplates.code }).returning({ id: examTemplates.id });
    if (!template) return { ok: false, error: "That exam code is already used." };
    const [mathTotal, ctTotal] = sections.map((s) => s.items.filter((q) => q.kind === "mcq").length);
    const [version] = await tx.insert(examVersions).values({
      templateId: template.id, versionNo: 1, scoringSpec: { version: 1, mathTotal, ctTotal },
    }).returning({ id: examVersions.id });
    for (const [index, { code, minutes, items }] of sections.entries()) {
      const [section] = await tx.insert(examSections).values({
        examVersionId: version!.id, subjectId: items[0]!.subjectId, position: index + 1,
        title: SUBJECT_NAMES[code], durationSeconds: minutes * 60,
      }).returning({ id: examSections.id });
      await tx.insert(examQuestionSets).values(items.map((q, i) => ({
        examSectionId: section!.id, position: i + 1, questionVersionId: q.versionId,
        countsInScore: q.kind === "mcq", points: q.kind === "mcq" ? 1 : 0,
      })));
    }
    await tx.update(examVersions).set({ status: "published", publishedBy: actor.id }).where(eq(examVersions.id, version!.id));
    await writeAudit(tx, actor, { action: "exam.publish", targetType: "exam_version", targetId: version!.id, after: input });
    return { ok: true, versionId: version!.id };
  });
}

/** Unpublishes: nobody can start the exam any more; attempts already made keep their snapshot. */
export function archiveExam(db: Database, actor: Actor, versionId: string): Promise<AdminResult> {
  return db.transaction(async (tx) => {
    const [row] = await tx.update(examVersions).set({ status: "archived" })
      .where(and(eq(examVersions.id, versionId), eq(examVersions.status, "published"))).returning({ id: examVersions.id });
    if (!row) return { ok: false, error: "That exam is not published. Reload the page." };
    await writeAudit(tx, actor, {
      action: "exam.archive", targetType: "exam_version", targetId: versionId,
      before: { status: "published" }, after: { status: "archived" },
    });
    return { ok: true };
  });
}
