/** Client-safe student types and pure helpers. Data comes from the server functions in ./api. */
import type { Question, SectionId } from "./questions";
import type { Mock, ScoredAttempt, Topic } from "./types";
import type { PracticeHistory, Totals } from "../server/progress";

export type { Mock, Question, SectionId, Topic };

export interface Dashboard {
  readonly firstName: string;
  /** Newest first. */
  readonly attempts: readonly ScoredAttempt[];
  readonly topics: readonly Topic[];
  readonly mocks: readonly Mock[];
  readonly totals: Totals;
}

export const weakestTopics = (topics: readonly Topic[], count = 3) => topics.toSorted((a, b) => a.mastery - b.mastery).slice(0, count);

/** A running mock first, then one not finished yet. The demo is only offered to finish a running attempt. */
export const nextMock = (mocks: readonly Mock[]) => {
  const real = mocks.filter((m) => !m.demo);
  return mocks.find((m) => m.openAttempt) ?? real.find((m) => m.access !== "locked" && m.status === "not_started") ?? real.find((m) => m.access === "free");
};

export type PracticeQuestion = Omit<Question, "correct" | "explanation">;

export interface PracticeOverview {
  readonly topics: readonly { readonly id: string; readonly section: SectionId; readonly name: string; readonly questionCount: number }[];
  readonly mixed: readonly { readonly id: string; readonly section: SectionId; readonly name: string; readonly questionCount: number }[];
}

export interface PracticeSet {
  readonly id: string;
  readonly name: string;
  readonly section: SectionId;
  readonly questions: readonly PracticeQuestion[];
}

export interface History {
  /** Newest first. */
  readonly attempts: readonly ScoredAttempt[];
  readonly practice: readonly PracticeHistory[];
}

