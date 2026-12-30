/**
 * The one seam between the student screens and their data. Sample data today: when the API
 * exists, replace these bodies and keep the types.
 */
import { EXAM_SPEC } from "./exam-spec";
import { QUESTIONS } from "./questions";
import { ACHIEVEMENTS, ATTEMPTS, MOCKS, STUDENT, TOPICS, WEEK_ACTIVITY, type AttemptSummary, type Mock, type Topic } from "./sample";

export type { AttemptSummary, Mock, Topic };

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
