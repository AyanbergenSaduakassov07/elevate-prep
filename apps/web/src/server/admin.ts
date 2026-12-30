/** The admin service. Every function takes the signed-in actor and checks the role itself. */
import {
  archiveExam as archiveExamVersion, getAdminCounts, grantEntitlement, listExams, listAllOrders, listPaidTemplates, listQuestionVersions, listUsers,
  publishMock, reviewQuestion, revokeEntitlement, saveQuestion, type Actor, type Database, type Grant, type NewMock, type OrderFilter, type UserFilter,
} from "@elevate/database";
import type { z } from "zod";
import { paperCheck, type archiveInput, type QuestionInput, type reviewInput, type revokeInput } from "../features/admin/rules.ts";
import { allows, type Level } from "../lib/access.ts";
import { document, stemOf, textOf } from "./document.ts";

function assertAllowed(actor: Actor, level: Level) {
  if (!allows(actor.role, level)) throw new Error("Forbidden");
}

type Row = Awaited<ReturnType<typeof listQuestionVersions>>[number];

function toQuestion(row: Row) {
  const { stem, passage } = stemOf(row.stem);
  return {
    questionId: row.questionId, versionId: row.versionId, contentHash: row.contentHash, versionNo: row.versionNo, status: row.status, note: row.note,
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
    questionId: q.questionId, baseVersionId: q.baseVersionId, baseHash: q.baseHash,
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
  return reviewQuestion(db, actor, input);
}

export async function getExamBuilder(db: Database, actor: Actor) {
  assertAllowed(actor, "staff");
  return {
    questions: (await listQuestionVersions(db, "current")).map(toQuestion), exams: await listExams(db),
    isAdmin: allows(actor.role, "admin"),
  };
}

export async function publishExam(db: Database, actor: Actor, input: NewMock) {
  assertAllowed(actor, "staff");
  if (input.isFree && !allows(actor.role, "admin")) {
    return { ok: false as const, error: "Only an administrator can publish a free exam." };
  }
  return publishMock(db, actor, input, (picked) => {
    const short = paperCheck(picked.map((q) => ({ section: q.subjectCode === "math" ? "MATH" : "CT", kind: q.kind === "mcq" ? "MCQ" : "OPEN" })))
      .filter((s) => !s.complete);
    const counts = short.map((s) => `${s.name}: ${s.mcq} of ${s.needMcq} multiple choice, ${s.open} of ${s.needOpen} open`);
    return short.length ? `The paper is not complete. ${counts.join(". ")}.` : null;
  });
}

export function archiveExam(db: Database, actor: Actor, input: z.infer<typeof archiveInput>) {
  assertAllowed(actor, "admin");
  return archiveExamVersion(db, actor, input.versionId);
}

export async function getUsers(db: Database, actor: Actor, filter: UserFilter = {}) {
  assertAllowed(actor, "admin");
  return { ...await listUsers(db, filter), mocks: await listPaidTemplates(db) };
}

export function grant(db: Database, actor: Actor, input: Grant) {
  assertAllowed(actor, "admin");
  return grantEntitlement(db, actor, input);
}

export function revoke(db: Database, actor: Actor, input: z.infer<typeof revokeInput>) {
  assertAllowed(actor, "admin");
  return revokeEntitlement(db, actor, input);
}

export async function getOrders(db: Database, actor: Actor, filter: OrderFilter = {}) {
  assertAllowed(actor, "admin");
  const { orders, total } = await listAllOrders(db, filter);
  // bigint does not serialize; amounts stay far below 2^53.
  return { orders: orders.map((o) => ({ ...o, amountMinor: Number(o.amountMinor) })), total };
}
