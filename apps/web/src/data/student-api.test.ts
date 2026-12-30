import { describe, expect, it } from "vitest";
import { TOPICS } from "./sample";
import { countCorrect, getMistakes, getMock, getMocks, getPracticeOverview, getPracticeSet, nextMock, weakestTopics } from "./student-api";

describe("student api", () => {
  it("lists the weakest topics first", () => {
    expect(weakestTopics(TOPICS).map((t) => t.id)).toEqual(["probability", "geometry", "assumptions"]);
  });
  it("suggests an unfinished included mock, never a locked one", async () => {
    const mocks = await getMocks();
    expect(nextMock(mocks)?.id).toBe("full-2");
    expect(nextMock(mocks.filter((m) => m.id !== "full-2"))?.id).toBe("demo");
  });
  it("returns nothing for an unknown mock", async () => {
    expect(await getMock("nope")).toBeUndefined();
  });
  it("has a practisable set behind every topic on the practice page", async () => {
    const { topics, mixed } = await getPracticeOverview();
    for (const item of [...topics, ...mixed]) {
      const set = await getPracticeSet(item.id);
      expect(set?.questions.length).toBe(item.questionCount);
      expect(item.questionCount).toBeGreaterThan(0);
      expect(set?.questions.every((q) => q.kind === "MCQ" && q.section === item.section)).toBe(true);
    }
    expect(await getPracticeSet("nope")).toBeUndefined();
  });
  it("counts only right answers", async () => {
    const questions = (await getPracticeSet("mixed-math"))!.questions;
    expect(countCorrect(questions, { m1: "C", m2: "A" })).toBe(1);
  });
  it("lists only answers that are actually wrong", async () => {
    const mistakes = await getMistakes();
    expect(mistakes.length).toBeGreaterThan(0);
    for (const { question, chosen, topicId } of mistakes) {
      expect(question.options.map((o) => o.id)).toContain(chosen);
      expect(chosen).not.toBe(question.correct);
      expect(topicId).toBeDefined();
    }
  });
});
