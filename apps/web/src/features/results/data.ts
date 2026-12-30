/** Client-safe results types and helpers. The data comes from the server (data/api). */
import type { Question } from "../../data/questions.ts";
import type { ScoredAttempt, Topic } from "../../data/types.ts";

export type { ScoredAttempt };

export interface ReviewItem { readonly question: Question; readonly number: number; readonly chosen: string }
export type Outcome = "correct" | "incorrect" | "unanswered" | "open";

export const outcomeOf = ({ question, chosen }: ReviewItem): Outcome =>
  question.kind === "OPEN" ? "open" : !chosen ? "unanswered" : chosen === question.correct ? "correct" : "incorrect";

export const weakestTopics = (topics: readonly Topic[], count = 3) => [...topics].sort((a, b) => a.mastery - b.mastery).slice(0, count);
