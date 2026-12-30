/** The admin service. Every function takes the signed-in actor and checks the role itself. */
import {
  getAdminCounts, grantEntitlement, listExams, listOrders, listPaidTemplates, listQuestionVersions, listUsers,
  publishMock, reviewQuestion, saveQuestion, type Actor, type Database, type Grant, type NewMock,
} from "@elevate/database";
import type { z } from "zod";
import type { QuestionInput, reviewInput } from "../features/admin/rules.ts";
import { allows, type Level } from "../lib/access.ts";
import { document, stemOf, textOf } from "./document.ts";

function assertAllowed(actor: Actor, level: Level) {
  if (!allows(actor.role, level)) throw new Error("Forbidden");
}

type Row = Awaited<ReturnType<typeof listQuestionVersions>>[number];

function toQuestion(row: Row) {
  const { stem, passage } = stemOf(row.stem);
  return {
    questionId: row.questionId, versionId: row.versionId, versionNo: row.versionNo, status: row.status, note: row.note,
    section: row.subjectCode === "math" ? "MATH" as const : "CT" as const,
    kind: row.kind === "mcq" ? "MCQ" as const : "OPEN" as const,
    topic: row.topic, difficulty: row.difficulty, stem,
    passageTitle: passage?.title ?? "", passage: passage?.paragraphs.join("\n\n") ?? "",
    options: row.options.map((o) => textOf(o.body)),
    correct: row.options.find((o) => o.isCorrect)?.label ?? "",
    explanation: textOf(row.explanation),
  };
}
export type AdminQuestion = ReturnType<typeof toQuestion>;

export async function getOverview(db: Database, actor: Actor) {
  assertAllowed(actor, "staff");
  const { users, paidOrders, pendingOrders, ...content } = await getAdminCounts(db);
  return { ...content, people: allows(actor.role, "admin") ? { users, paidOrders, pendingOrders } : null };
}

export async function getQuestions(db: Database, actor: Actor) {
  assertAllowed(actor, "staff");
  return (await listQuestionVersions(db, "latest")).map(toQuestion);
}

export function storeQuestion(db: Database, actor: Actor, q: QuestionInput) {
  assertAllowed(actor, "staff");
  const stem = q.passage
    ? { ...document(q.passage, q.stem), title: q.passageTitle || "Passage" }
    : document(q.stem);
  return saveQuestion(db, actor, {
    questionId: q.questionId, baseVersionId: q.baseVersionId,
    subjectCode: q.section === "MATH" ? "math" : "critical_thinking",
    kind: q.kind === "MCQ" ? "mcq" : "open",
    topic: q.topic, difficulty: q.difficulty, stem, explanation: document(q.explanation),
    options: q.kind === "OPEN" ? [] : q.options.map((text, i) => {
      const label = "ABCDE"[i]!;
      return { label, body: document(text), isCorrect: label === q.correct };
    }),
  });
}

export function reviewStep(db: Database, actor: Actor, input: z.infer<typeof reviewInput>) {
  assertAllowed(actor, "staff");
  return reviewQuestion(db, actor, input.versionId, input.step, input.note);
}

export async function getExamBuilder(db: Database, actor: Actor) {
  assertAllowed(actor, "staff");
  return { questions: (await listQuestionVersions(db, "current")).map(toQuestion), exams: await listExams(db) };
}

export function publishExam(db: Database, actor: Actor, input: NewMock) {
  assertAllowed(actor, "staff");
  return publishMock(db, actor, input);
}

export async function getUsers(db: Database, actor: Actor) {
  assertAllowed(actor, "admin");
  return { users: await listUsers(db), mocks: await listPaidTemplates(db) };
}

export function grant(db: Database, actor: Actor, input: Grant) {
  assertAllowed(actor, "admin");
  return grantEntitlement(db, actor, input);
}

export async function getOrders(db: Database, actor: Actor) {
  assertAllowed(actor, "admin");
  // bigint does not serialize; amounts stay far below 2^53.
  return (await listOrders(db)).map((o) => ({ ...o, amountMinor: Number(o.amountMinor) }));
}
