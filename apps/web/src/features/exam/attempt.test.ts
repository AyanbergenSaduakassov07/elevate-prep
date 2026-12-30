import { expect, test } from "vitest";
import { answerOf, formatClock, newAttempt, reduce, reissue, type Action, type Attempt, restorePlace } from "./attempt";

const run = (a: Attempt, ...actions: Action[]) => actions.reduce((s, x) => reduce(s, x, 2), a);
const saved = { position: 1, selectedLabel: "B", openText: null, flagged: true, eliminated: ["C"] };

test("eliminating the chosen option clears the answer, and choosing it restores it", () => {
  const a = run(newAttempt(1, [], []), { type: "answer", id: "1:1", value: "B" }, { type: "eliminate", id: "1:1", option: "B" });
  expect(a.answers["1:1"]).toBeUndefined();
  expect(run(a, { type: "answer", id: "1:1", value: "B" }).eliminated["1:1"]).toEqual([]);
});

test("unacknowledged ops win over server answers, for their own section only", () => {
  const op = { ...saved, selectedLabel: "D", opId: "x", clientSeq: 2, sectionPosition: 1 };
  expect(newAttempt(1, [saved], [op]).answers["1:1"]).toBe("D");
  expect(newAttempt(2, [], [op]).answers).toEqual({});
});

test("an open question saves text, a choice question a label", () => {
  const a = newAttempt(1, [saved], []);
  const question = { id: "1:1", position: 1, stem: "", options: [] };
  expect(answerOf(a, 1, { ...question, kind: "MCQ" })).toEqual(saved);
  expect(answerOf(a, 1, { ...question, kind: "OPEN" })).toMatchObject({ selectedLabel: null, openText: "B" });
});

test("navigation stays inside the section", () => {
  const a = newAttempt(1, [], []);
  expect(run(a, { type: "goto", index: 2 })).toBe(a);
  expect(formatClock(61_000)).toBe("1:01");
});

test("after a takeover only ops the other device did not answer are resent, as new writes", () => {
  const op = (position: number, sectionPosition = 1) => ({ ...saved, position, sectionPosition, opId: `old-${position}`, clientSeq: position });
  const server = [saved, { ...saved, position: 2, selectedLabel: null }];
  const resent = reissue([op(1), op(2), op(3), op(4, 2)], 1, server, 10);
  expect(resent.map((o) => [o.position, o.clientSeq])).toEqual([[2, 11], [3, 12]]);
  expect(resent.some((o) => o.opId.startsWith("old-"))).toBe(false);
});

test("a reload returns to the question the candidate was on", () => {
  const fresh = newAttempt(1, [], []);
  expect(restorePlace(fresh, { index: 4, phase: "question" }, 10)).toMatchObject({ index: 4, phase: "question" });
  expect(restorePlace(fresh, { index: 9, phase: "review" }, 10)).toMatchObject({ index: 9, phase: "review" });
});

test("a missing or out-of-range place is ignored", () => {
  const fresh = newAttempt(1, [], []);
  for (const index of [10, -1, 1.5]) expect(restorePlace(fresh, { index, phase: "question" }, 10)).toBe(fresh);
  expect(restorePlace(fresh, null, 10)).toBe(fresh);
});
