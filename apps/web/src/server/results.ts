/** Read side: catalog, history, results, review and analytics for one user. */
import {
  getAttemptAnswerKeys, getAttemptAnswers, getAttemptQuestions, getReviewNotes, hasExamCredit, hasMockUnlock, listAttemptSummaries,
  listCountedMocks, listExamTopics, listExamVersions, listPublishedExams, listTopics, type Database,
} from "@elevate/database";
import { scoreRaw } from "@elevate/domain";
import type { ReviewItem } from "../features/results/data.ts";
import type { AttemptRecord, Mock, ScoredAttempt, SectionId, Topic } from "../data/types.ts";
import { EXAM_SPEC } from "../data/exam-spec.ts";
import { stemOf, textOf } from "./document.ts";
import { getExamState, isOpen, isUuid } from "./exam.ts";

/** Lazy finalization: an attempt whose time ran out while nobody was looking is scored before it is listed. */
async function summaries(db: Database, userId: string) {
  let rows = await listAttemptSummaries(db, userId);
  const open = rows.filter((r) => isOpen(r.status));
  if (open.length === 0) return rows;
  for (const row of open) await getExamState(db, userId, row.id);
  return listAttemptSummaries(db, userId);
}

/** The importer files a question without a topic tag under this name. */
export const UNTAGGED = "General";
export const topicLabel = (name: string) => (name === UNTAGGED ? "No topic tag" : name);
const topicName = (name: string, section: SectionId) =>
  (name === UNTAGGED ? `${EXAM_SPEC.sections.find((s) => s.id === section)!.name}, not split by topic` : name);
const sectionOf = (subjectCode: string): SectionId => (subjectCode === "math" ? "MATH" : "CT");

export async function getMocks(db: Database, userId: string): Promise<Mock[]> {
  const mine = await summaries(db, userId);
  const unlocked = await hasMockUnlock(db, userId);
  const live = await listPublishedExams(db);
  // Newest attempt first, so one version per code.
  const archived = new Map(mine.filter((a) => isOpen(a.status) && !live.some((e) => e.code === a.code)).reverse().map((a) => [a.code, a.versionId]));
  const exams = archived.size ? [...live, ...await listExamVersions(db, [...archived.values()])] : live;
  const mocks = await Promise.all(exams.map(async (exam) => {
    const attempts = mine.filter((a) => a.code === exam.code);
    const openAttempt = attempts.some((a) => isOpen(a.status));
    const included = !exam.isFree && (openAttempt || await hasExamCredit(db, userId, exam.templateId));
    const sections = exam.sections.map((s) => ({ name: s.title, questions: s.questions, minutes: Math.round(s.durationSeconds / 60) }));
    return {
      id: exam.code,
      title: exam.title,
      summary: sections.map((s) => `${s.name}: ${s.questions} questions in ${s.minutes} minutes`).join(". ") + ".",
      access: exam.isFree ? "free" : unlocked ? "unlocked" : included ? "included" : "locked",
      status: attempts.some((a) => a.status === "submitted") ? "completed" : "not_started",
      openAttempt,
      restartableId: attempts.find((a) => a.status === "in_progress" || a.status === "section_break")?.id,
      sections,
    } satisfies Mock;
  }));
  return mocks;
}

/** Submitted attempts, newest first. */
export async function getAttempts(db: Database, userId: string): Promise<ScoredAttempt[]> {
  return (await summaries(db, userId)).flatMap(({ id, code, title, submittedAt, result }) => {
    if (!result || !submittedAt) return [];
    const { mathCorrect, mathTotal, ctCorrect, ctTotal } = result;
    const counts = { mathCorrect, mathTotal, ctCorrect, ctTotal };
    return [{ id, mockId: code, title, date: submittedAt.toISOString().slice(0, 10), ...counts, score: scoreRaw(counts, counts) }];
  });
}

/** Every attempt, newest first, including unfinished and discarded ones. */
export async function getAttemptLog(db: Database, userId: string): Promise<AttemptRecord[]> {
  return (await summaries(db, userId)).map(({ id, title, status, startedAt, submittedAt, invalidatedReason, result }) => ({
    id, title, date: (submittedAt ?? startedAt).toISOString().slice(0, 10),
    status: status === "submitted" ? "Finished"
      : status !== "invalidated" ? "Unfinished"
      : invalidatedReason === "restarted" ? "Discarded on restart" : "Invalidated",
    score: result && { mathCorrect: result.mathCorrect, mathTotal: result.mathTotal, ctCorrect: result.ctCorrect, ctTotal: result.ctTotal },
  }));
}

/** Each mock counts once, by its latest sitting with enough answers, so retaking does not pile up evidence. */
async function topicsFrom(db: Database, userId: string): Promise<Topic[]> {
  const sums = new Map<string, { correct: number; total: number }>();
  const rows = await summaries(db, userId);
  const counted = new Set((await listCountedMocks(db, userId)).map((c) => c.attemptId));
  // Rows are newest first.
  const latest = rows.filter((row, i) => counted.has(row.id) && rows.findIndex((r) => r.code === row.code && counted.has(r.id)) === i);
  for (const { result } of latest) {
    for (const [id, t] of Object.entries((result?.perTopic ?? {}) as Record<string, { correct: number; total: number }>)) {
      const sum = sums.get(id) ?? { correct: 0, total: 0 };
      sums.set(id, { correct: sum.correct + t.correct, total: sum.total + t.total });
    }
  }
  const names = await listTopics(db);
  return names.flatMap(({ id, name, subjectCode }) => {
    const sum = sums.get(id);
    const section = sectionOf(subjectCode);
    return sum ? [{ id, name: topicName(name, section), section, mastery: Math.round((sum.correct / sum.total) * 100), answered: sum.total }] : [];
  });
}

/** Every topic on a published mock, with this user's share right where they have sat it. */
export async function getSkillMap(db: Database, mine: readonly Topic[]) {
  return (await listExamTopics(db)).map(({ id, name, subjectCode }) => {
    const section = sectionOf(subjectCode);
    return { id, section, name: topicName(name, section), mastery: mine.find((t) => t.id === id)?.mastery ?? null };
  });
}
export type Skill = Awaited<ReturnType<typeof getSkillMap>>[number];

export async function getAnalytics(db: Database, userId: string) {
  return { attempts: await getAttempts(db, userId), topics: await topicsFrom(db, userId) };
}

/** Answer keys and explanations, only for the owner and only once submitted. */
export async function getReview(db: Database, userId: string, attemptId: string) {
  if (!isUuid(attemptId)) return null;
  const attempt = (await getAttempts(db, userId)).find((a) => a.id === attemptId);
  if (!attempt) return null;
  const questions = (await getAttemptQuestions(db, userId, attemptId))!;
  const keys = (await getAttemptAnswerKeys(db, userId, attemptId))!;
  const answers = (await getAttemptAnswers(db, userId, attemptId))!;
  const notes = await getReviewNotes(db, userId, attemptId);
  const topics = await listTopics(db);
  const at = (section: number, question: number) => (row: { sectionPosition: number; questionPosition: number }) =>
    row.sectionPosition === section && row.questionPosition === question;
  const items: ReviewItem[] = questions.map((q, i) => {
    const here = at(q.sectionPosition, q.questionPosition);
    const answer = answers.find(here);
    const { stem, passage } = stemOf(q.stem);
    return {
      number: i + 1,
      chosen: (q.kind === "open" ? answer?.openText : answer?.selectedLabel) ?? "",
      question: {
        id: q.questionVersionId,
        section: sectionOf(q.subjectCode),
        kind: q.kind === "mcq" ? "MCQ" : "OPEN",
        topic: topicLabel(topics.find((t) => t.id === q.topicId)?.name ?? UNTAGGED),
        stem,
        ...(passage && { stimulus: passage }),
        options: q.options.map((o) => ({ id: o.label, text: textOf(o.body) })),
        correct: keys.find(here)?.correctLabel ?? "",
        explanation: textOf(notes.find(here)?.explanation),
      },
    };
  });
  return { attempt, items };
}
