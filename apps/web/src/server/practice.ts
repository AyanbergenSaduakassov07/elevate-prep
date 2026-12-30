/** Practice: questions come from "practice" templates only; keys stay here until an answer is recorded. */
import { listPracticeQuestions, recordPracticeAnswer, type Database } from "@elevate/database";
import { EXAM_SPEC } from "../data/exam-spec.ts";
import type { PracticeOverview, PracticeSet, SectionId } from "../data/student-api.ts";
import { stemOf, textOf } from "./document.ts";

type Row = Awaited<ReturnType<typeof listPracticeQuestions>>[number];

const sectionOf = (subjectCode: string): SectionId => (subjectCode === "math" ? "MATH" : "CT");
const MIXED = EXAM_SPEC.sections.map((s) => ({ id: `mixed-${s.id.toLowerCase()}`, section: s.id, name: `Mixed ${s.name}` }));

export async function getPracticeOverview(db: Database): Promise<PracticeOverview> {
  const rows = await listPracticeQuestions(db);
  const topics = new Map(rows.map((r) => [r.topicId, { id: r.topicId, section: sectionOf(r.subjectCode), name: r.topic }]));
  return {
    topics: [...topics.values()].map((t) => ({ ...t, questionCount: rows.filter((r) => r.topicId === t.id).length })),
    mixed: rows.length === 0 ? [] : MIXED.map((m) => ({ ...m, questionCount: rows.filter((r) => sectionOf(r.subjectCode) === m.section).length })),
  };
}

async function setOf(db: Database, setId: string) {
  const rows = await listPracticeQuestions(db);
  const mixed = MIXED.find((m) => m.id === setId);
  const own = rows.filter((r) => (mixed ? sectionOf(r.subjectCode) === mixed.section : r.topicId === setId));
  const first = own[0];
  if (!first) return undefined;
  return { topicId: mixed ? null : first.topicId, name: mixed?.name ?? first.topic, section: sectionOf(first.subjectCode), rows: own };
}

function questionView(row: Row) {
  const { stem, passage } = stemOf(row.stem);
  return {
    id: row.questionVersionId, section: sectionOf(row.subjectCode), kind: "MCQ" as const, topic: row.topic, stem,
    ...(passage && { stimulus: passage }),
    options: row.options.map((o) => ({ id: o.label, text: textOf(o.body) })),
  };
}

export async function getPracticeSet(db: Database, setId: string): Promise<PracticeSet | undefined> {
  const set = await setOf(db, setId);
  return set && { id: setId, name: set.name, section: set.section, questions: set.rows.map(questionView) };
}

/** Records the answer, then reveals the key. Only questions of the named practice set can be asked about. */
export async function checkPractice(
  db: Database, userId: string, input: { sessionId: string; setId: string; questionId: string; chosen: string },
) {
  const set = await setOf(db, input.setId);
  const row = set?.rows.find((r) => r.questionVersionId === input.questionId);
  if (!row) return undefined;
  const stored = await recordPracticeAnswer(db, userId, {
    sessionId: input.sessionId, topicId: set!.topicId, questionVersionId: input.questionId, label: input.chosen,
  });
  return stored && {
    correct: row.options.find((o) => o.isCorrect)!.label, explanation: textOf(row.explanation), isCorrect: stored.isCorrect,
  };
}
