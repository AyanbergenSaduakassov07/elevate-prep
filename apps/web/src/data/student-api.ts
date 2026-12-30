/**
 * The one seam between the student screens and their data. Sample data today: when the API
 * exists, replace these bodies and keep the types.
 */
import { EXAM_SPEC } from "./exam-spec";
import { QUESTIONS, type Question, type SectionId } from "./questions";
import { ACHIEVEMENTS, ATTEMPTS, MISTAKES, MOCKS, PRACTICE_LOG, STUDENT, TOPICS, WEEK_ACTIVITY, type AttemptSummary, type Mock, type Topic } from "./sample";

export type { AttemptSummary, Mock, Question, SectionId, Topic };

/** What the workspace really opens today: every mock serves the demonstration set. */
export const PREVIEW_SECTIONS = EXAM_SPEC.sections.map((s) => ({ id: s.id, questions: QUESTIONS.filter((q) => q.section === s.id).length }));

export interface Dashboard {
  readonly student: { readonly firstName: string; readonly level: number; readonly xp: number; readonly xpForNext: number; readonly streakDays: number };
  /** Newest first. */
  readonly attempts: readonly AttemptSummary[];
  readonly topics: readonly Topic[];
  readonly week: readonly { readonly day: string; readonly minutes: number }[];
  readonly achievements: readonly { readonly id: string; readonly name: string; readonly earned: string | null }[];
  readonly mocks: readonly Mock[];
}

export const weakestTopics = (topics: readonly Topic[], count = 3) => topics.toSorted((a, b) => a.mastery - b.mastery).slice(0, count);

/** The first included mock the student has not finished, else the free demo. */
export const nextMock = (mocks: readonly Mock[]) =>
  mocks.find((m) => m.access === "included" && m.status === "not_started") ?? mocks.find((m) => m.access === "free");

export async function getDashboard(): Promise<Dashboard> {
  return { student: STUDENT, attempts: ATTEMPTS, topics: TOPICS, week: WEEK_ACTIVITY, achievements: ACHIEVEMENTS, mocks: MOCKS };
}

export async function getMocks(): Promise<readonly Mock[]> {
  return MOCKS;
}

export async function getMock(id: string): Promise<Mock | undefined> {
  return MOCKS.find((m) => m.id === id);
}

/** Only multiple-choice questions can be practised: open answers are not scored. */
const PRACTICE_QUESTIONS = QUESTIONS.filter((q) => q.kind === "MCQ");

const MIXED = EXAM_SPEC.sections.map((s) => ({ id: `mixed-${s.id.toLowerCase()}`, section: s.id, name: `Mixed ${s.name}` }));

const questionsFor = (topic: Pick<Topic, "name">) => PRACTICE_QUESTIONS.filter((q) => q.topic === topic.name);

export interface PracticeOverview {
  readonly topics: readonly (Topic & { readonly questionCount: number })[];
  readonly mixed: readonly { readonly id: string; readonly section: SectionId; readonly name: string; readonly questionCount: number }[];
}

export async function getPracticeOverview(): Promise<PracticeOverview> {
  return {
    topics: TOPICS.map((t) => ({ ...t, questionCount: questionsFor(t).length })),
    mixed: MIXED.map((m) => ({ ...m, questionCount: PRACTICE_QUESTIONS.filter((q) => q.section === m.section).length })),
  };
}

export interface PracticeSet {
  readonly id: string;
  readonly name: string;
  readonly section: SectionId;
  readonly questions: readonly Question[];
}

export async function getPracticeSet(id: string): Promise<PracticeSet | undefined> {
  const mixed = MIXED.find((m) => m.id === id);
  if (mixed) return { ...mixed, questions: PRACTICE_QUESTIONS.filter((q) => q.section === mixed.section) };
  const topic = TOPICS.find((t) => t.id === id);
  return topic && { id, name: topic.name, section: topic.section, questions: questionsFor(topic) };
}

export const countCorrect = (questions: readonly Question[], answers: Readonly<Record<string, string>>) =>
  questions.filter((q) => answers[q.id] === q.correct).length;

export interface Mistake {
  readonly question: Question;
  readonly chosen: string;
  readonly date: string;
  readonly topicId: string | undefined;
}

/** Newest first. */
export async function getMistakes(): Promise<readonly Mistake[]> {
  return MISTAKES.flatMap(({ questionId, chosen, date }) => {
    const question = QUESTIONS.find((q) => q.id === questionId);
    return question ? [{ question, chosen, date, topicId: TOPICS.find((t) => t.name === question.topic)?.id }] : [];
  });
}

export interface History {
  /** Both newest first. */
  readonly attempts: readonly AttemptSummary[];
  readonly practice: readonly { readonly id: string; readonly topicId: string; readonly topic: string; readonly date: string; readonly correct: number; readonly total: number }[];
}

export async function getHistory(): Promise<History> {
  return { attempts: ATTEMPTS, practice: PRACTICE_LOG.map((p) => ({ ...p, topic: TOPICS.find((t) => t.id === p.topicId)?.name ?? p.topicId })) };
}

export interface Achievements {
  readonly student: Dashboard["student"];
  readonly achievements: readonly { readonly id: string; readonly name: string; readonly detail: string; readonly earned: string | null }[];
}

export async function getAchievements(): Promise<Achievements> {
  return { student: STUDENT, achievements: ACHIEVEMENTS };
}
