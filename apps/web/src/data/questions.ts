/** A question with its key: sent only after the answer is in (review, practice feedback) or to staff. */
export type SectionId = "MATH" | "CT";

export interface Question {
  readonly id: string;
  readonly section: SectionId;
  readonly kind: "MCQ" | "OPEN";
  readonly topic: string;
  readonly stimulus?: { readonly title: string; readonly paragraphs: readonly string[] };
  readonly stem: string;
  readonly options: readonly { readonly id: string; readonly text: string }[];
  /** Empty for OPEN. */
  readonly correct: string;
  readonly explanation: string;
}
