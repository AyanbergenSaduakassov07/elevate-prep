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
  it("suggests a running mock, then an unfinished one, never a locked one", () => {
    const done = mock("done", { status: "completed" });
    const locked = mock("locked", { access: "locked" });
    expect(nextMock([done, locked, mock("new")])?.id).toBe("new");
    expect(nextMock([mock("new"), mock("running", { openAttempt: true })])?.id).toBe("running");
  });
  // Walkthrough bug 5: the dashboard kept saying "prepare" a mock that was already finished.
  it("offers a finished mock again only when nothing unfinished is open to the student", () => {
    expect(nextMock([mock("done", { status: "completed" }), mock("locked", { access: "locked" })])?.id).toBe("done");
  });
});
