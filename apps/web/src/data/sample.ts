/**
 * Invented demonstration data for the screens that have no backend yet. Every screen that renders it
 * shows <SampleNote />.
 */
export interface Topic { readonly id: string; readonly section: "MATH" | "CT"; readonly name: string }
export const TOPICS: readonly Topic[] = [
  { id: "algebra", section: "MATH", name: "Algebra" },
  { id: "equations", section: "MATH", name: "Equations" },
  { id: "functions", section: "MATH", name: "Functions" },
  { id: "geometry", section: "MATH", name: "Geometry" },
  { id: "probability", section: "MATH", name: "Probability" },
  { id: "sequences", section: "MATH", name: "Sequences" },
  { id: "logic", section: "CT", name: "Logical reasoning" },
  { id: "assumptions", section: "CT", name: "Assumption identification" },
  { id: "evaluation", section: "CT", name: "Argument evaluation" },
  { id: "inference", section: "CT", name: "Inference" },
];

/** Prices are placeholders awaiting the client's decision. */
export const PLANS = [
  { id: "free", name: "Free", priceKzt: 0, items: ["Free mock exam", "Starter practice set", "Help centre"] },
  { id: "pack", name: "Mock pack", priceKzt: 24900, items: ["Full mock exams", "Question-by-question review", "Topic analytics"] },
  { id: "season", name: "Season pass", priceKzt: 39900, items: ["Everything in Mock pack", "All practice topics", "Access until the test window ends"] },
] as const;

export const formatKzt = (n: number) => `₸${n.toLocaleString("en-US")}`;
