/** XP, streaks, achievements, practice history and mistakes, all derived from the user's own rows. */
import {
  countAnsweredToday, getProgressTotals, listCountedMocks, listMistakes, listPracticeSessions, type Database,
} from "@elevate/database";
import { DAILY_GOAL } from "../features/progress/game.ts";
import { stemOf, textOf } from "./document.ts";
import { getAttempts, topicLabel } from "./results.ts";

export type Totals = Awaited<ReturnType<typeof getProgressTotals>>;

export const getTotals = getProgressTotals;

export async function getPracticeHistory(db: Database, userId: string) {
  return (await listPracticeSessions(db, userId)).map(({ id, topic, startedAt, answered, correct }) =>
    ({ id, topic: topic ?? "Mixed set", date: startedAt.toISOString().slice(0, 10), answered, correct }));
}
export type PracticeHistory = Awaited<ReturnType<typeof getPracticeHistory>>[number];

type Counts = Totals & { mocks: number; completeMocks: number; personalBest: number };

const ACHIEVEMENTS: readonly { code: string; title: string; detail: string; target: number; value: (c: Counts) => number }[] = [
  { code: "first-mock", title: "First mock", detail: "Finish a mock exam.", target: 1, value: (c) => c.mocks },
  { code: "full-paper", title: "Full paper", detail: "Submit a mock with every question answered.", target: 1, value: (c) => c.completeMocks },
  { code: "three-mocks", title: "Three sittings", detail: "Sit a mock three times, retakes included, answering at least 10 questions each time.", target: 3, value: (c) => c.mocks },
  { code: "personal-best", title: "Personal best", detail: "Beat every earlier score of yours on a later mock.", target: 1, value: (c) => c.personalBest },
  { code: "streak-3", title: "Three days running", detail: "Finish a mock three days in a row.", target: 3, value: (c) => c.longestStreakDays },
  { code: "streak-7", title: "A full week", detail: "Finish a mock seven days in a row.", target: 7, value: (c) => c.longestStreakDays },
];

export async function getAchievements(db: Database, userId: string) {
  // First: listing attempts finalizes any whose time ran out.
  const attempts = await getAttempts(db, userId);
  const counted = await listCountedMocks(db, userId);
  // Oldest first, so the badge stays once earned. A barely answered sitting neither sets nor sets up a best.
  const scores = attempts.filter((a) => counted.some((c) => c.attemptId === a.id)).map((a) => a.score.combinedPercent).reverse();
  const counts = {
    ...await getProgressTotals(db, userId),
    mocks: counted.length,
    completeMocks: counted.filter((c) => c.complete).length,
    personalBest: scores.some((score, i) => i > 0 && score > Math.max(...scores.slice(0, i))) ? 1 : 0,
  };
  return ACHIEVEMENTS.map(({ value, ...a }) => ({ ...a, progress: Math.min(value(counts), a.target) }));
}

/** What the progress panel and the celebration show. All of it is read from the user's own rows. */
export async function getGame(db: Database, userId: string) {
  const achievements = await getAchievements(db, userId);
  const { xp, streakDays, longestStreakDays } = await getProgressTotals(db, userId);
  return {
    userId, xp, streakDays, longestStreakDays,
    answeredToday: Math.min(await countAnsweredToday(db, userId), DAILY_GOAL),
    achievements,
  };
}
export type Game = Awaited<ReturnType<typeof getGame>>;

export async function getMistakes(db: Database, userId: string) {
  const option = (o: { label: string; body: unknown }) => `${o.label}. ${textOf(o.body)}`;
  return (await listMistakes(db, userId)).map((m) => ({
    id: m.id, topic: topicLabel(m.topic), ...stemOf(m.stem),
    chosen: m.chosen ? option(m.chosen) : "", correct: option(m.correct), explanation: textOf(m.explanation),
  }));
}
