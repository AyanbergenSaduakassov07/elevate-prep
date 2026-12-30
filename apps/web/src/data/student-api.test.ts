import { describe, expect, it } from "vitest";
import { checkPractice, getMistakes, getPracticeOverview, getPracticeSet } from "../server/practice";
import { nextMock, weakestTopics } from "./student-api";
import { TOPICS } from "./sample";
import type { Mock } from "./types";

const mock = (id: string, patch: Partial<Mock> = {}): Mock =>
  ({ id, title: id, summary: "", access: "free", status: "not_started", openAttempt: false, sections: [], ...patch });

describe("student helpers", () => {
  it("lists the weakest topics first", () => {
    expect(weakestTopics(TOPICS).map((t) => t.id)).toEqual(["probability", "geometry", "assumptions"]);
  });
  it("suggests a running mock, then an unfinished one, never a locked one", () => {
    const done = mock("done", { status: "completed" });
    const locked = mock("locked", { access: "locked" });
    expect(nextMock([done, locked, mock("new")])?.id).toBe("new");
    expect(nextMock([mock("new"), mock("running", { openAttempt: true })])?.id).toBe("running");
    expect(nextMock([locked, done])?.id).toBe("done");
  });
});

describe("practice service", () => {
  it("sends practisable sets without keys", () => {
    const { topics, mixed } = getPracticeOverview();
    for (const item of [...topics, ...mixed]) {
      const set = getPracticeSet(item.id);
      expect(set?.questions.length).toBe(item.questionCount);
      expect(item.questionCount).toBeGreaterThan(0);
      for (const q of set!.questions) {
        expect(q.kind).toBe("MCQ");
        expect(q).not.toHaveProperty("correct");
        expect(q).not.toHaveProperty("explanation");
      }
    }
    expect(getPracticeSet("nope")).toBeUndefined();
  });
  it("gives the key only for a real option of a real question", () => {
    expect(checkPractice("m1", "A")?.correct).toBe("C");
    expect(checkPractice("m1", "Z")).toBeUndefined();
    expect(checkPractice("nope", "A")).toBeUndefined();
  });
  it("lists only answers that are actually wrong", () => {
    const mistakes = getMistakes();
    expect(mistakes.length).toBeGreaterThan(0);
    for (const { question, chosen, topicId } of mistakes) {
      expect(question.options.map((o) => o.id)).toContain(chosen);
      expect(chosen).not.toBe(question.correct);
      expect(topicId).toBeDefined();
    }
  });
});
