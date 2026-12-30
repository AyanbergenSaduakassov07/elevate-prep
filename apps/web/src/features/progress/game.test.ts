import { describe, expect, it } from "vitest";
import { levelOf, whatIsNew } from "./game";

describe("levelOf", () => {
  it("follows the 100 (L-1)^2 thresholds", () => {
    expect([0, 99, 100, 399, 400].map((xp) => levelOf(xp).level)).toEqual([1, 1, 2, 2, 3]);
    expect(levelOf(337)).toEqual({ level: 2, next: 400, percent: 79 });
  });
});

describe("whatIsNew", () => {
  const now = { xp: 100, streakDays: 1, earned: ["first-mock"] };
  it("celebrates a first sitting once", () => {
    expect(whatIsNew(null, now)).toEqual({ xp: 100, level: 2, streakDays: 1, earned: ["first-mock"] });
    expect(whatIsNew(now, now)).toBeNull();
  });
  it("says nothing for a new account or a lapsed streak", () => {
    expect(whatIsNew(null, { xp: 0, streakDays: 0, earned: [] })).toBeNull();
    expect(whatIsNew(now, { ...now, streakDays: 0 })).toBeNull();
  });
});
