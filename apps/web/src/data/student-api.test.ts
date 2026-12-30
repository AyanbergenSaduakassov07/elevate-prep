import { describe, expect, it } from "vitest";
import { checkPractice, getPracticeOverview, getPracticeSet } from "../server/practice";
import { nextMock, weakestTopics } from "./student-api";
import type { Mock, Topic } from "./types";

const mock = (id: string, patch: Partial<Mock> = {}): Mock =>
  ({ id, title: id, summary: "", access: "free", status: "not_started", openAttempt: false, sections: [], ...patch });

describe("student helpers", () => {
  it("lists the weakest topics first", () => {
    const topics: Topic[] = [["a", 70], ["b", 10], ["c", 40], ["d", 20]].map(([id, mastery]) => ({ id: String(id), section: "MATH", name: String(id), mastery: Number(mastery), answered: 1 }));
    expect(weakestTopics(topics).map((t) => t.id)).toEqual(["b", "d", "c"]);
  });
  it("never suggests the demo fixture unless it is already running", () => {
    const demo = mock("demo", { demo: true });
    expect(nextMock([demo])).toBeUndefined();
    expect(nextMock([demo, mock("real", { status: "completed" })])?.id).toBe("real");
    expect(nextMock([mock("demo", { demo: true, openAttempt: true })])?.id).toBe("demo");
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
});
