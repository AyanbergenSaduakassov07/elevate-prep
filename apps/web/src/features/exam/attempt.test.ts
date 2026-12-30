import { expect, test } from "vitest";
import { formatClock, newAttempt, parseAttempt, reduce, type Action, type Attempt, type Plan } from "./attempt";

const plan: Plan = { sectionMinutes: [60, 60], sectionSizes: [2, 1] };
const run = (a: Attempt, ...actions: Action[]) => actions.reduce((s, x) => reduce(s, x, plan), a);

test("eliminating the chosen option clears the answer, and choosing it restores it", () => {
  const a = run(newAttempt(plan, 0), { type: "answer", id: "m1", value: "B" }, { type: "eliminate", id: "m1", option: "B" });
  expect(a.answers.m1).toBeUndefined();
  expect(run(a, { type: "answer", id: "m1", value: "B" }).eliminated.m1).toEqual([]);
});

test("expiry closes the section, then submits once at the deadline", () => {
  const first = run(newAttempt(plan, 0), { type: "tick", now: 3_600_000 });
  expect(first.phase).toBe("break");
  expect(run(first, { type: "answer", id: "m1", value: "A" })).toBe(first);
  const done = run(first, { type: "startSection", now: 4_000_000 }, { type: "tick", now: 9_000_000 });
  expect(done.submission).toMatchObject({ reason: "DEADLINE", submittedAtMs: 7_600_000 });
  expect(run(done, { type: "finishSection", now: 9_100_000 })).toBe(done);
});

test("navigation stays inside the section", () => {
  const a = newAttempt(plan, 0);
  expect(run(a, { type: "goto", index: 2 })).toBe(a);
});

test("damaged storage is ignored", () => {
  expect(parseAttempt("{oops")).toBeNull();
  expect(parseAttempt('{"version":2}')).toBeNull();
  expect(parseAttempt(JSON.stringify(newAttempt(plan, 0)))?.section).toBe(0);
  expect(formatClock(61_000)).toBe("1:01");
});
