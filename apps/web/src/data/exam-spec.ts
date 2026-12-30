/**
 * Verified facts about the real test. Checked 2026-12-30 against the official policy PDF
 * (dated 2026-12-22, sections 5, 6, 10 and 12). Do not add a fact without that check.
 */
export const EXAM_POLICY_URL = "https://cardiff.edu.kz/documents/Entrance-Test/Scholarship%20Entrance%20Test%20Policy.pdf";

export const EXAM_SPEC = {
  sections: [
    { id: "MATH", name: "Mathematics", mcq: 30, open: 0, minutes: 60 },
    { id: "CT", name: "Critical Thinking", mcq: 33, open: 1, minutes: 60 },
  ],
  optionsPerQuestion: "4 or 5 (A–D or A–E), one correct",
  negativeMarking: false,
  calculatorsAllowed: false,
  language: "English",
  timeWarningsMinutes: [30, 15],
  order: "Mathematics first, then Critical Thinking",
  weighting: "The two papers carry equal weight",
  openQuestion: "Question 34 carries no separate mark; it is read only to break a tie",
  delivery: "The real test is taken on paper. elevate is a digital practice format.",
} as const;
