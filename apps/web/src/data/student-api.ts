/** Client-safe student types and pure helpers. Data comes from the server functions in ./api. */
import type { ExamDate } from "./exam-date";
import type { Question, SectionId } from "./questions";
import type { AttemptRecord, Mock, ScoredAttempt, Topic } from "./types";
import type { Game, PracticeHistory, Totals } from "../server/progress";
import type { Skill } from "../server/results";

export type { Mock, Question, SectionId, Topic };

export interface Dashboard {
  readonly firstName: string;
  /** Newest first. */
  readonly attempts: readonly ScoredAttempt[];
  readonly topics: readonly Topic[];
  readonly mocks: readonly Mock[];
  readonly totals: Totals;
  readonly examDate: ExamDate | null;
  readonly game: Game;
  readonly skills: readonly Skill[];
}

export const weakestTopics = (topics: readonly Topic[], count = 3) => topics.toSorted((a, b) => a.mastery - b.mastery).slice(0, count);

/** A running mock first, then one not finished yet, then one to sit again. */
export const nextMock = (mocks: readonly Mock[]) =>
  mocks.find((m) => m.openAttempt) ?? mocks.find((m) => m.access !== "locked" && m.status === "not_started") ?? mocks.find((m) => m.access !== "locked");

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
  readonly log: readonly AttemptRecord[];
  readonly mocks: readonly Mock[];
  readonly practice: readonly PracticeHistory[];
}

