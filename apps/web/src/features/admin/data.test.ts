import { describe, expect, it } from "vitest";
import { BANK } from "../../server/demo-bank";
import { QUESTIONS } from "../../server/demo-questions";
import { applyReview, paperCheck, questionErrors } from "./data";

const mcq = QUESTIONS[0]!;

describe("admin rules", () => {
  it("validates a multiple-choice question", () => {
    expect(questionErrors(mcq)).toEqual({});
    expect(Object.keys(questionErrors({ ...mcq, stem: " ", options: mcq.options.slice(0, 3), correct: "E" }))).toEqual(["stem", "options", "correct"]);
  });

  it("publishes only from review and needs a reason to return", () => {
    const draft = { ...BANK[0]!, status: "draft" as const };
    expect(applyReview(draft, "publish").status).toBe("draft");
    const inReview = applyReview(draft, "submit");
    expect(applyReview(inReview, "return", "  ").status).toBe("in_review");
    expect(applyReview(inReview, "return", "Typo")).toMatchObject({ status: "draft", note: "Typo" });
    expect(applyReview(inReview, "publish").status).toBe("published");
  });

  it("checks paper structure against the exam spec", () => {
    const paper = [...Array(30).fill(mcq), ...Array(33).fill({ ...mcq, section: "CT" }), { ...mcq, section: "CT", kind: "OPEN" }];
    expect(paperCheck(paper).map((s) => s.complete)).toEqual([true, true]);
    expect(paperCheck(paper.slice(1))[0]?.complete).toBe(false);
  });
});
