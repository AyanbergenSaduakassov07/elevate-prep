/** Levels, the daily goal and what is new since the student last looked. Pure, used by server and screens. */

/** Product choice: distinct questions a day. It pays no XP, so retaking cannot farm it. */
export const DAILY_GOAL = 10;

/** docs/research/gamification-system.md §3: level L starts at 100 (L-1)^2 XP. */
export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 100)) + 1;
  const floor = 100 * (level - 1) ** 2;
  const next = 100 * level ** 2;
  return { level, next, percent: Math.floor(((xp - floor) / (next - floor)) * 100) };
}

export interface Seen {
  readonly xp: number;
  readonly streakDays: number;
  readonly earned: readonly string[];
}

export const seenOf = (game: { xp: number; streakDays: number; achievements: readonly { code: string; progress: number; target: number }[] }): Seen => ({
  xp: game.xp,
  streakDays: game.streakDays,
  earned: game.achievements.filter((a) => a.progress >= a.target).map((a) => a.code),
});

/** Nothing to celebrate gives null. `before` is null the first time on this browser. */
export function whatIsNew(before: Seen | null, now: Seen) {
  const old = before ?? { xp: 0, streakDays: 0, earned: [] };
  const news = {
    xp: Math.max(0, now.xp - old.xp),
    level: levelOf(now.xp).level > levelOf(old.xp).level ? levelOf(now.xp).level : null,
    streakDays: now.streakDays > old.streakDays ? now.streakDays : null,
    earned: now.earned.filter((code) => !old.earned.includes(code)),
  };
  return news.xp || news.level || news.streakDays || news.earned.length ? news : null;
}
export type News = NonNullable<ReturnType<typeof whatIsNew>>;
