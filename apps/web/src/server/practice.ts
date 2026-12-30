/** Practice and mistakes still run on the demonstration set; keys stay here until an answer is checked. */
import { EXAM_SPEC } from "../data/exam-spec.ts";
import { MISTAKES, TOPICS } from "../data/sample.ts";
import type { Mistake, PracticeOverview, PracticeSet } from "../data/student-api.ts";
import { QUESTIONS } from "./demo-questions.ts";

/** Only multiple-choice questions can be practised: open answers are not scored. */
const PRACTICE_QUESTIONS = QUESTIONS.filter((q) => q.kind === "MCQ");

const MIXED = EXAM_SPEC.sections.map((s) => ({ id: `mixed-${s.id.toLowerCase()}`, section: s.id, name: `Mixed ${s.name}` }));

const questionsFor = (name: string) => PRACTICE_QUESTIONS.filter((q) => q.topic === name);

export function getPracticeOverview(): PracticeOverview {
  return {
    topics: TOPICS.map((t) => ({ ...t, questionCount: questionsFor(t.name).length })),
    mixed: MIXED.map((m) => ({ ...m, questionCount: PRACTICE_QUESTIONS.filter((q) => q.section === m.section).length })),
  };
}

export function getPracticeSet(id: string): PracticeSet | undefined {
  const mixed = MIXED.find((m) => m.id === id);
  const topic = TOPICS.find((t) => t.id === id);
  const set = mixed
    ? { ...mixed, questions: PRACTICE_QUESTIONS.filter((q) => q.section === mixed.section) }
    : topic && { id, name: topic.name, section: topic.section, questions: questionsFor(topic.name) };
  return set && { ...set, questions: set.questions.map(({ correct: _, explanation: __, ...question }) => question) };
}

export function checkPractice(questionId: string, chosen: string) {
  const question = PRACTICE_QUESTIONS.find((q) => q.id === questionId);
  if (!question?.options.some((o) => o.id === chosen)) return undefined;
  return { correct: question.correct, explanation: question.explanation };
}

/** Newest first. */
export function getMistakes(): Mistake[] {
  return MISTAKES.flatMap(({ questionId, chosen, date }) => {
    const question = QUESTIONS.find((q) => q.id === questionId);
    return question ? [{ question, chosen, date, topicId: TOPICS.find((t) => t.name === question.topic)?.id }] : [];
  });
}
