/**
 * The two sitting dates the client gave. No official start time is known (open question), so the
 * countdown targets 00:00 in Asia/Almaty, which has been UTC+5 with no daylight saving since March 2024.
 */
export const EXAM_DATES = ["2027-02-06", "2027-02-13"] as const;
export type ExamDate = (typeof EXAM_DATES)[number];

const DAY = 86_400_000;
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const formatExamDate = (date: ExamDate) => longDate.format(new Date(date));

export type Countdown =
  | { phase: "today" | "passed" }
  | { phase: "upcoming"; days: number; hours: number; minutes: number; seconds: number };

export function countdown(date: ExamDate, now: number): Countdown {
  const left = Date.parse(`${date}T00:00:00+05:00`) - now;
  if (left <= -DAY) return { phase: "passed" };
  if (left <= 0) return { phase: "today" };
  const s = Math.ceil(left / 1000);
  return { phase: "upcoming", days: Math.floor(s / 86_400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
