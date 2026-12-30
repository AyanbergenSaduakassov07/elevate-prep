import { describe, expect, it } from "vitest";
import { getAttempts, getReview, outcomeOf, weakestTopics } from "./data";

describe("results data", () => {
  it("returns attempts newest first, scored", async () => {
    const [latest] = await getAttempts();
    expect(latest?.id).toBe("a3");
    expect(latest?.score.combinedPercent).toBeCloseTo((21 / 30 + 22 / 33) * 50);
  });

  it("classifies every outcome and returns null for an unknown attempt", async () => {
    const review = await getReview("a3");
    expect(new Set(review?.items.map(outcomeOf))).toEqual(new Set(["correct", "incorrect", "unanswered", "open"]));
    expect(await getReview("nope")).toBeNull();
  });

  it("picks the lowest mastery topics", () => {
    const topic = (id: string, mastery: number) => ({ id, mastery, section: "MATH" as const, name: id, answered: 1 });
    expect(weakestTopics([topic("a", 80), topic("b", 10), topic("c", 40)], 2).map((t) => t.id)).toEqual(["b", "c"]);
  });
});
