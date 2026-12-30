/** Data access for results screens. Swap the bodies for API calls; keep the signatures. */
import { scoreRaw, type RawScore } from "@elevate/domain";
import { QUESTIONS, type Question } from "../../data/questions";
import { ATTEMPTS, TOPICS, type AttemptSummary, type Topic } from "../../data/sample";

export interface ScoredAttempt extends AttemptSummary { readonly score: RawScore }

export interface ReviewItem { readonly question: Question; readonly number: number; readonly chosen: string }
export type Outcome = "correct" | "incorrect" | "unanswered" | "open";

export const outcomeOf = ({ question, chosen }: ReviewItem): Outcome =>
  question.kind === "OPEN" ? "open" : !chosen ? "unanswered" : chosen === question.correct ? "correct" : "incorrect";

export const scoreAttempts = (attempts: readonly AttemptSummary[]): ScoredAttempt[] =>
  [...attempts].sort((a, b) => b.date.localeCompare(a.date)).map((a) => ({ ...a, score: scoreRaw(a) }));

export const weakestTopics = (topics: readonly Topic[], count = 3) => [...topics].sort((a, b) => a.mastery - b.mastery).slice(0, count);

/** Invented choices over the demonstration questions; "" is unanswered. */
const SAMPLE_CHOICES: Readonly<Record<string, string>> = { m1: "C", m2: "C", m3: "A", m4: "B", m5: "", m6: "A", c1: "B", c2: "C", c3: "C", c4: "B" };

export async function getAttempts(): Promise<ScoredAttempt[]> {
  return scoreAttempts(ATTEMPTS);
}

export async function getReview(attemptId: string): Promise<{ attempt: ScoredAttempt; items: ReviewItem[] } | null> {
  const attempt = scoreAttempts(ATTEMPTS).find((a) => a.id === attemptId);
  if (!attempt) return null;
  return { attempt, items: QUESTIONS.map((question, i) => ({ question, number: i + 1, chosen: SAMPLE_CHOICES[question.id] ?? "" })) };
}

export async function getAnalytics(): Promise<{ attempts: ScoredAttempt[]; topics: readonly Topic[] }> {
  return { attempts: scoreAttempts(ATTEMPTS), topics: TOPICS };
}
