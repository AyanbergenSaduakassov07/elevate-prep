import { expect, test } from "vitest";
import { answerOf, formatClock, newAttempt, reduce, type Action, type Attempt } from "./attempt";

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
