/** Original demonstration questions written for elevate. Not taken from any exam paper. */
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

const opts = (...texts: string[]) => texts.map((text, i) => ({ id: "ABCDE"[i] ?? String(i), text }));

function mcq(id: string, section: SectionId, topic: string, stem: string, texts: string[], correct: string, explanation: string, stimulus?: Question["stimulus"]): Question {
  return { id, section, kind: "MCQ", topic, stem, options: opts(...texts), correct, explanation, stimulus };
}

const LIBRARY = {
  title: "Opening hours at a town library",
  paragraphs: [
    "A town library moved its closing time from 18:00 to 21:00 in September. Between September and November it recorded 30% more visits than in the same months a year earlier.",
    "The librarian concluded that the longer hours caused the increase and proposed the same change for the other two branches.",
    "In August of the same year, a secondary school 200 metres from the library closed its own study room for refurbishment.",
  ],
} as const;

export const QUESTIONS: readonly Question[] = [
  mcq("m1", "MATH", "Equations", "If 3x − 7 = 2x + 5, what is the value of x² − 100?", ["12", "22", "44", "144", "−88"], "C", "x = 12, so x² − 100 = 144 − 100 = 44."),
  mcq("m2", "MATH", "Functions", "f(x) = 2x² − 3x + 1. What is f(−2)?", ["3", "11", "15", "−1", "7"], "C", "f(−2) = 8 + 6 + 1 = 15."),
  mcq("m3", "MATH", "Probability", "A bag holds 3 red and 5 blue counters. Two are drawn without replacement. What is the probability that both are red?", ["9/64", "3/28", "3/8", "1/4", "6/56 + 1/8"], "B", "(3/8) × (2/7) = 6/56 = 3/28."),
  mcq("m4", "MATH", "Geometry", "A right triangle has legs of 9 cm and 12 cm. What is the length of the altitude to the hypotenuse?", ["6.4 cm", "7.2 cm", "7.5 cm", "10.5 cm", "15 cm"], "B", "The hypotenuse is 15. Altitude = 9 × 12 / 15 = 7.2 cm."),
  mcq("m5", "MATH", "Sequences", "An arithmetic sequence has first term 4 and tenth term 31. What is the sum of the first ten terms?", ["155", "160", "175", "310", "350"], "C", "Sum = 10 × (4 + 31) / 2 = 175."),
  mcq("m6", "MATH", "Algebra", "Which expression equals (x² − 9) / (x² − x − 6), for x ≠ 3 and x ≠ −2?", ["(x + 3)/(x + 2)", "(x − 3)/(x − 2)", "(x + 3)/(x − 2)", "3/(x + 2)", "1"], "A", "(x − 3)(x + 3) / ((x − 3)(x + 2)) = (x + 3)/(x + 2)."),
  mcq("c1", "CT", "Assumption identification", "Which assumption does the librarian's conclusion depend on?", ["Visitors prefer evenings to mornings.", "No other change in the same period explains the extra visits.", "The other branches are the same size.", "Staff are willing to work later."], "B", "A causal claim from a before-and-after comparison assumes no other cause.", LIBRARY),
  mcq("c2", "CT", "Argument evaluation", "Which finding would most weaken the conclusion?", ["Most of the extra visits were between 14:00 and 17:00.", "Evening visitors said they liked the new hours.", "Visits also rose slightly in August.", "The library bought new chairs in June."], "A", "Extra visits before the old closing time cannot be explained by later closing.", LIBRARY),
  mcq("c3", "CT", "Logical reasoning", "All members of the debate club study economics. Some economics students also study law. Which statement must be true?", ["Some debate club members study law.", "All economics students are in the debate club.", "Anyone who does not study economics is not in the debate club.", "No law student is in the debate club."], "C", "This is the contrapositive of the first statement."),
  mcq("c4", "CT", "Inference", "A shop sold 40 umbrellas on Monday and 10 on Tuesday. It rained on Monday only. What can be concluded?", ["Rain causes umbrella sales.", "More umbrellas were sold on the rainy day than on the dry day.", "Tuesday had fewer customers.", "Umbrellas are cheaper on rainy days."], "B", "Only the comparison is supported; two days cannot establish a cause."),
  {
    id: "c5", section: "CT", kind: "OPEN", topic: "Extended argument", options: [], correct: "",
    stem: "Should the other two branches adopt the 21:00 closing time now? Give your decision, the strongest reason for it, one objection, and what evidence would change your mind. About 220 words.",
    explanation: "Open questions are not scored automatically.", stimulus: LIBRARY,
  },
];
