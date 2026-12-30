/**
 * The single source of invented demonstration data. Every screen that renders any of it
 * shows <SampleNote />. Replace with server data when the backend exists.
 */
export const STUDENT = { firstName: "Student", fullName: "Sample Student", email: "student@example.com", city: "Astana", level: 6, xp: 1420, xpForNext: 1800, streakDays: 5, testWindow: "1–12 February 2027" } as const;

export interface Mock { readonly id: string; readonly title: string; readonly summary: string; readonly access: "free" | "included" | "locked"; readonly status: "not_started" | "completed" }
export const MOCKS: readonly Mock[] = [
  { id: "demo", title: "Demo mock", summary: "Short walk-through of the exam workspace with original demonstration questions.", access: "free", status: "not_started" },
  { id: "full-1", title: "Full mock 1", summary: "Full-length Mathematics and Critical Thinking papers.", access: "included", status: "completed" },
  { id: "full-2", title: "Full mock 2", summary: "Full-length Mathematics and Critical Thinking papers.", access: "included", status: "not_started" },
  { id: "full-3", title: "Full mock 3", summary: "Full-length Mathematics and Critical Thinking papers.", access: "locked", status: "not_started" },
];

export interface AttemptSummary { readonly id: string; readonly mockId: string; readonly title: string; readonly date: string; readonly mathCorrect: number; readonly ctCorrect: number }
/** Totals are 30 (Mathematics) and 33 (Critical Thinking). */
export const ATTEMPTS: readonly AttemptSummary[] = [
  { id: "a3", mockId: "full-1", title: "Full mock 1", date: "2026-12-20", mathCorrect: 21, ctCorrect: 22 },
  { id: "a2", mockId: "diagnostic", title: "Diagnostic", date: "2026-12-06", mathCorrect: 18, ctCorrect: 20 },
  { id: "a1", mockId: "diagnostic", title: "First diagnostic", date: "2026-11-22", mathCorrect: 15, ctCorrect: 17 },
];

export interface Topic { readonly id: string; readonly section: "MATH" | "CT"; readonly name: string; readonly mastery: number; readonly answered: number }
export const TOPICS: readonly Topic[] = [
  { id: "algebra", section: "MATH", name: "Algebra", mastery: 78, answered: 64 },
  { id: "equations", section: "MATH", name: "Equations", mastery: 71, answered: 48 },
  { id: "functions", section: "MATH", name: "Functions", mastery: 55, answered: 31 },
  { id: "geometry", section: "MATH", name: "Geometry", mastery: 42, answered: 26 },
  { id: "probability", section: "MATH", name: "Probability", mastery: 38, answered: 19 },
  { id: "sequences", section: "MATH", name: "Sequences", mastery: 66, answered: 22 },
  { id: "logic", section: "CT", name: "Logical reasoning", mastery: 74, answered: 40 },
  { id: "assumptions", section: "CT", name: "Assumption identification", mastery: 49, answered: 33 },
  { id: "evaluation", section: "CT", name: "Argument evaluation", mastery: 61, answered: 29 },
  { id: "inference", section: "CT", name: "Inference", mastery: 69, answered: 35 },
];

export const WEEK_ACTIVITY = [
  { day: "Mon", minutes: 35 }, { day: "Tue", minutes: 50 }, { day: "Wed", minutes: 0 }, { day: "Thu", minutes: 25 },
  { day: "Fri", minutes: 45 }, { day: "Sat", minutes: 90 }, { day: "Sun", minutes: 20 },
] as const;

export const ACHIEVEMENTS = [
  { id: "first-mock", name: "First mock", detail: "Complete one mock exam.", earned: "2026-11-22" },
  { id: "math-explorer", name: "Mathematics explorer", detail: "Practise five Mathematics topics.", earned: "2026-12-02" },
  { id: "seven-days", name: "Seven-day streak", detail: "Study on seven days in a row.", earned: null },
  { id: "critical", name: "Critical thinker", detail: "Reach 70% mastery in three reasoning skills.", earned: null },
  { id: "personal-best", name: "Personal best", detail: "Beat your previous mock result.", earned: "2026-12-20" },
  { id: "perfect-set", name: "Perfect set", detail: "Answer a full practice set correctly.", earned: null },
] as const;

/** Wrong answers from earlier sample practice. `questionId` and `chosen` refer to data/questions.ts. */
export const MISTAKES = [
  { questionId: "m3", chosen: "A", date: "2026-12-28" },
  { questionId: "c1", chosen: "A", date: "2026-12-26" },
  { questionId: "m4", chosen: "A", date: "2026-12-21" },
  { questionId: "c2", chosen: "B", date: "2026-12-18" },
] as const;

export const PRACTICE_LOG = [
  { id: "p3", topicId: "probability", date: "2026-12-28", correct: 3, total: 6 },
  { id: "p2", topicId: "assumptions", date: "2026-12-26", correct: 4, total: 8 },
  { id: "p1", topicId: "geometry", date: "2026-12-21", correct: 5, total: 10 },
] as const;

/** Prices are placeholders awaiting the client's decision. */
export const PLANS = [
  { id: "free", name: "Free", priceKzt: 0, items: ["Demo mock", "Starter practice set", "Help centre"] },
  { id: "pack", name: "Mock pack", priceKzt: 24900, items: ["Full mock exams", "Question-by-question review", "Topic analytics"] },
  { id: "season", name: "Season pass", priceKzt: 39900, items: ["Everything in Mock pack", "All practice topics", "Access until the test window ends"] },
] as const;

export const formatKzt = (n: number) => `₸${n.toLocaleString("en-US")}`;
