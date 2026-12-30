import { describe, expect, it } from "vitest";
import { paperCheck, questionErrors, type QuestionInput } from "./rules";

const mcq: QuestionInput = {
  section: "MATH", kind: "MCQ", topic: "Algebra", difficulty: 3, passageTitle: "", passage: "",
  stem: "2 + 2?", explanation: "Add.", options: ["1", "2", "3", "4"], correct: "D",
};

describe("admin rules", () => {
  it("validates a question", () => {
    expect(questionErrors(mcq)).toEqual({});
    expect(Object.keys(questionErrors({ ...mcq, stem: " ", options: ["1", "2", "3"], correct: "E" })).sort())
      .toEqual(["correct", "options", "stem"]);
    expect(questionErrors({ ...mcq, kind: "OPEN", options: [], correct: "" })).toEqual({});
  });

  it("checks paper structure against the exam spec", () => {
    const paper = [
      ...Array(30).fill(mcq), ...Array(33).fill({ section: "CT", kind: "MCQ" }), { section: "CT" as const, kind: "OPEN" as const },
    ];
    expect(paperCheck(paper).map((s) => s.complete)).toEqual([true, true]);
    expect(paperCheck(paper.slice(1))[0]?.complete).toBe(false);
  });
});
