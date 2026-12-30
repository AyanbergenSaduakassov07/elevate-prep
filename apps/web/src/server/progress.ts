/** XP, streaks, achievements, practice history and mistakes, all derived from the user's own rows. */
import {
  getProgressTotals, listCountedMocks, listMistakes, listPracticeSessions, type Database,
} from "@elevate/database";
import { stemOf, textOf } from "./document.ts";
import { topicLabel } from "./results.ts";

export type Totals = Awaited<ReturnType<typeof getProgressTotals>>;

export const getTotals = getProgressTotals;

export async function getPracticeHistory(db: Database, userId: string) {
  return (await listPracticeSessions(db, userId)).map(({ id, topic, startedAt, answered, correct }) =>
    ({ id, topic: topic ?? "Mixed set", date: startedAt.toISOString().slice(0, 10), answered, correct }));
}
export type PracticeHistory = Awaited<ReturnType<typeof getPracticeHistory>>[number];

type Counts = Totals & { mocks: number };

const ACHIEVEMENTS: readonly { code: string; title: string; detail: string; target: number; value: (c: Counts) => number }[] = [
  { code: "first-mock", title: "First mock", detail: "Finish a mock exam.", target: 1, value: (c) => c.mocks },
  { code: "three-mocks", title: "Three mocks", detail: "Finish three mock exams.", target: 3, value: (c) => c.mocks },
  { code: "first-practice", title: "Warming up", detail: "Answer a practice question.", target: 1, value: (c) => c.practiceAnswered },
  { code: "ten-correct", title: "Ten right", detail: "Answer 10 different practice questions correctly.", target: 10, value: (c) => c.practiceCorrect },
  { code: "fifty-correct", title: "Fifty right", detail: "Answer 50 different practice questions correctly.", target: 50, value: (c) => c.practiceCorrect },
  { code: "streak-3", title: "Three days running", detail: "Be active three days in a row.", target: 3, value: (c) => c.longestStreakDays },
  { code: "streak-7", title: "A full week", detail: "Be active seven days in a row.", target: 7, value: (c) => c.longestStreakDays },
];

export async function getAchievements(db: Database, userId: string) {
  const mocks = (await listCountedMocks(db, userId)).length;
  const counts = { ...await getProgressTotals(db, userId), mocks };
  return ACHIEVEMENTS.map(({ value, ...a }) => ({ ...a, progress: Math.min(value(counts), a.target) }));
}

export async function getMistakes(db: Database, userId: string) {
  const option = (o: { label: string; body: unknown }) => `${o.label}. ${textOf(o.body)}`;
  return (await listMistakes(db, userId)).map((m) => ({
    id: m.id, topic: topicLabel(m.topic), ...stemOf(m.stem),
    chosen: m.chosen ? option(m.chosen) : "", correct: option(m.correct), explanation: textOf(m.explanation),
  }));
}
