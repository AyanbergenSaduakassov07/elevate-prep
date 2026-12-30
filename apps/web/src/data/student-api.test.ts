import { describe, expect, it } from "vitest";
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
    expect(nextMock([demo, mock("real")])?.id).toBe("real");
    expect(nextMock([mock("demo", { demo: true, openAttempt: true })])?.id).toBe("demo");
  });
  it("suggests a running mock, then an unfinished one, never a locked one", () => {
    const done = mock("done", { status: "completed" });
    const locked = mock("locked", { access: "locked" });
    expect(nextMock([done, locked, mock("new")])?.id).toBe("new");
    expect(nextMock([mock("new"), mock("running", { openAttempt: true })])?.id).toBe("running");
  });
  // Walkthrough bug 5: the dashboard kept saying "prepare" a mock that was already finished.
  it("suggests no mock to prepare once every open one is finished", () => {
    expect(nextMock([mock("done", { status: "completed" }), mock("locked", { access: "locked" })])).toBeUndefined();
  });
});
