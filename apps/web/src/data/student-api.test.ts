import { describe, expect, it } from "vitest";
import { TOPICS } from "./sample";
import { getMock, getMocks, nextMock, weakestTopics } from "./student-api";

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
});
