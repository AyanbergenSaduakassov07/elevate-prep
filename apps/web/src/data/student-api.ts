/** Client-safe student types and pure helpers. Data comes from the server functions in ./api. */
import type { Question, SectionId } from "./questions";
import type { Mock, ScoredAttempt, Topic } from "./types";

export type { Mock, Question, SectionId, Topic };

export interface Dashboard {
  readonly firstName: string;
  /** Newest first. */
  readonly attempts: readonly ScoredAttempt[];
  readonly topics: readonly Topic[];
  readonly mocks: readonly Mock[];
}

export const weakestTopics = (topics: readonly Topic[], count = 3) => topics.toSorted((a, b) => a.mastery - b.mastery).slice(0, count);

/** A running mock first, then one not finished yet. */
export const nextMock = (mocks: readonly Mock[]) =>
  mocks.find((m) => m.openAttempt) ?? mocks.find((m) => m.access !== "locked" && m.status === "not_started") ?? mocks.find((m) => m.access === "free");

export type PracticeQuestion = Omit<Question, "correct" | "explanation">;

export interface PracticeOverview {
  readonly topics: readonly (Topic & { readonly questionCount: number })[];
  readonly mixed: readonly { readonly id: string; readonly section: SectionId; readonly name: string; readonly questionCount: number }[];
}

export interface PracticeSet {
  readonly id: string;
  readonly name: string;
  readonly section: SectionId;
  readonly questions: readonly PracticeQuestion[];
}

export interface Mistake {
  readonly question: Question;
  readonly chosen: string;
  readonly date: string;
  readonly topicId: string | undefined;
}

export interface History {
  /** Newest first. */
  readonly attempts: readonly ScoredAttempt[];
}

export interface Achievements {
  readonly student: { readonly firstName: string; readonly level: number; readonly xp: number; readonly xpForNext: number; readonly streakDays: number };
  readonly achievements: readonly { readonly id: string; readonly name: string; readonly detail: string; readonly earned: string | null }[];
}
