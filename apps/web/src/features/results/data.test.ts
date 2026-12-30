import { describe, expect, it } from "vitest";
import { outcomeOf, weakestTopics, type ReviewItem } from "./data";

describe("results data", () => {
  it("classifies every outcome", () => {
    const item = (chosen: string, kind: "MCQ" | "OPEN" = "MCQ"): ReviewItem =>
      ({ number: 1, chosen, question: { id: "q", section: "MATH", kind, topic: "t", stem: "s", options: [], correct: "A", explanation: "" } });
    expect([item("A"), item("B"), item(""), item("text", "OPEN")].map(outcomeOf)).toEqual(["correct", "incorrect", "unanswered", "open"]);
  });

  it("picks the lowest mastery topics", () => {
    const topic = (id: string, mastery: number) => ({ id, mastery, section: "MATH" as const, name: id, answered: 1 });
    expect(weakestTopics([topic("a", 80), topic("b", 10), topic("c", 40)], 2).map((t) => t.id)).toEqual(["b", "c"]);
  });
});
