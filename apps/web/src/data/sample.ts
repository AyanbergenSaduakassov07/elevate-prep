/**
 * Invented demonstration data for the screens that have no backend yet. Every screen that renders it
 * shows <SampleNote />.
 */
export const STUDENT = { firstName: "Student", fullName: "Sample Student", email: "student@example.com", city: "Astana", level: 6, xp: 1420, xpForNext: 1800, streakDays: 5, testWindow: "1–12 February 2027" } as const;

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

/** Prices are placeholders awaiting the client's decision. */
export const PLANS = [
  { id: "free", name: "Free", priceKzt: 0, items: ["Demo mock", "Starter practice set", "Help centre"] },
  { id: "pack", name: "Mock pack", priceKzt: 24900, items: ["Full mock exams", "Question-by-question review", "Topic analytics"] },
  { id: "season", name: "Season pass", priceKzt: 39900, items: ["Everything in Mock pack", "All practice topics", "Access until the test window ends"] },
] as const;

export const formatKzt = (n: number) => `₸${n.toLocaleString("en-US")}`;
