/** Shapes sent to the browser. None of the exam shapes may carry an answer key. */
import type { RawScore } from "@elevate/domain";

export type SectionId = "MATH" | "CT";

export interface ExamQuestionView {
  /** "section:position", unique inside one attempt. */
  readonly id: string;
  readonly position: number;
  readonly kind: "MCQ" | "OPEN";
  readonly passage?: { readonly title: string; readonly paragraphs: readonly string[] };
  readonly stem: string;
  readonly options: readonly { readonly id: string; readonly text: string }[];
}

export interface SavedAnswer {
  readonly position: number;
  readonly selectedLabel: string | null;
  readonly openText: string | null;
  readonly flagged: boolean;
  readonly eliminated: string[];
}

export interface AnswerOp extends SavedAnswer {
  readonly opId: string;
  readonly clientSeq: number;
  readonly sectionPosition: number;
}

export interface Lease { readonly leaseToken: string; readonly leaseEpoch: number }

export type ExamState =
  | { readonly phase: "submitted"; readonly attemptId: string }
  | { readonly phase: "closed"; readonly attemptId: string }
  | { readonly phase: "break"; readonly attemptId: string; readonly nextSection: string; readonly breakEndsAt: number; readonly serverNow: number }
  | {
    readonly phase: "question";
    readonly attemptId: string;
    readonly title: string;
    readonly section: { readonly position: number; readonly count: number; readonly name: string; readonly minutes: number };
    readonly questions: readonly ExamQuestionView[];
    readonly answers: readonly SavedAnswer[];
    readonly deadlineAt: number;
    readonly serverNow: number;
    readonly leaseEpoch: number;
    readonly lastClientSeq: number;
  };

export type SaveResult =
  | { readonly ok: false; readonly error: "lease" }
  | { readonly ok: true; readonly acked: readonly string[]; readonly refresh: boolean };

export interface Mock {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly access: "free" | "unlocked" | "included" | "locked";
  readonly status: "not_started" | "completed";
  readonly openAttempt: boolean;
  /** The running attempt a student may discard; absent while an admin holds it. */
  readonly restartableId?: string;
  /** The seeded fixture: listed last, never suggested. */
  readonly sections: readonly { readonly name: string; readonly questions: number; readonly minutes: number }[];
}

export interface AttemptSummary {
  readonly id: string;
  readonly mockId: string;
  readonly title: string;
  readonly date: string;
  readonly mathCorrect: number;
  readonly mathTotal: number;
  readonly ctCorrect: number;
  readonly ctTotal: number;
}

export interface ScoredAttempt extends AttemptSummary { readonly score: RawScore }

/** One row of the history: every attempt ever started, scored or not. */
export interface AttemptRecord {
  readonly id: string;
  readonly title: string;
  readonly date: string;
  readonly status: "Finished" | "Unfinished" | "Discarded on restart" | "Invalidated";
  readonly score: Pick<AttemptSummary, "mathCorrect" | "mathTotal" | "ctCorrect" | "ctTotal"> | null;
}

export interface Topic { readonly id: string; readonly section: SectionId; readonly name: string; readonly mastery: number; readonly answered: number }
