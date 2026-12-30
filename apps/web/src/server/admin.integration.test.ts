import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import {
  getAttemptAnswerKeys, getAttemptQuestions, getExamQuestions, importMock, listPublishedExams, schema, setUserRole, startAttempt,
  type Actor,
} from "@elevate/database";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, fixtureMock } from "../../test/support";
import type { QuestionInput } from "../features/admin/rules";
import * as service from "./admin";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let admin: Actor;
let editor: Actor;
let student: Actor;

async function account(name: string, role: "student" | "content_admin" | "admin"): Promise<Actor> {
  const [row] = await database.db.insert(schema.user).values({ name, email: `${name}@example.test`, role }).returning();
  return { id: row!.id, role };
}

beforeAll(async () => {
  database = await createTestDatabase();
  const parsed = parseContent(fixtureMock(), fileURLToPath(new URL(".", import.meta.url)));
  if (!parsed.ok) throw new Error("invalid fixture");
  await importMock(database.db, parsed.content);
  admin = await account("admin", "admin");
  editor = await account("editor", "content_admin");
  student = await account("student", "student");
}, 60_000);
afterAll(() => database?.drop());

const input = (patch: Partial<QuestionInput> = {}): QuestionInput => ({
  section: "MATH", kind: "MCQ", topic: "Arithmetic", difficulty: 2, passageTitle: "", passage: "",
  stem: "What is $2 + 2$?", explanation: "Add.", options: ["1", "2", "3", "4"], correct: "D", ...patch,
});

async function create(patch: Partial<QuestionInput> = {}) {
  const saved = await service.storeQuestion(database.db, editor, input(patch));
  if (!saved.ok) throw new Error(saved.error);
  return saved;
}

async function publish(versionId: string) {
  for (const step of ["submit", "publish"] as const) {
    expect(await service.reviewStep(database.db, editor, { versionId, step, note: "" })).toEqual({ ok: true });
  }
}

const bankEntry = async (questionId: string) => (await service.getQuestions(database.db, editor)).find((q) => q.questionId === questionId)!;
const audits = async (targetId: string) => (await database.pool.query(
  `select action, reason, after, actor_id as "actorId", actor_role as "actorRole" from audit_logs where target_id = $1 order by id`,
  [targetId])).rows;

const mock = (versionIds: string[], code = "admin-mock") =>
  ({ title: "Admin mock", code, isFree: false, mathMinutes: 30, ctMinutes: 20, versionIds });

describe("roles", () => {
  const nobody = "00000000-0000-4000-8000-000000000000";
  const content: Record<string, (actor: Actor) => unknown> = {
    getOverview: (a) => service.getOverview(database.db, a),
    getQuestions: (a) => service.getQuestions(database.db, a),
    storeQuestion: (a) => service.storeQuestion(database.db, a, input()),
    reviewStep: (a) => service.reviewStep(database.db, a, { versionId: nobody, step: "publish", note: "" }),
    getExamBuilder: (a) => service.getExamBuilder(database.db, a),
    publishExam: (a) => service.publishExam(database.db, a, mock([nobody])),
  };
  const adminOnly: Record<string, (actor: Actor) => unknown> = {
    getUsers: (a) => service.getUsers(database.db, a),
    grant: (a) => service.grant(database.db, a, { userId: student.id, examTemplateId: null, credits: 1, reason: "x" }),
    getOrders: (a) => service.getOrders(database.db, a),
  };
  const call = async (run: (actor: Actor) => unknown, actor: Actor) => run(actor);

  it("covers every service function", () => {
    const exported = Object.entries(service).filter(([, v]) => typeof v === "function").map(([name]) => name);
    expect(Object.keys({ ...content, ...adminOnly }).sort()).toEqual(exported.sort());
  });

  it("refuses a student everywhere and a content admin on people and money", async () => {
    const before = await database.db.$count(schema.auditLogs);
    for (const run of Object.values({ ...content, ...adminOnly })) await expect(call(run, student)).rejects.toThrow("Forbidden");
    for (const run of Object.values(adminOnly)) await expect(call(run, editor)).rejects.toThrow("Forbidden");
    expect(await database.db.$count(schema.auditLogs)).toBe(before);
    expect(await database.db.$count(schema.entitlements)).toBe(0);
    expect((await service.getOverview(database.db, editor)).people).toBeNull();
  });

  it("gives a registered account a role from the command line, with an audit record", async () => {
    const person = await account("promoted", "student");
    expect(await setUserRole(database.db, " Promoted@Example.test ", "admin")).toBe(true);
    expect(await setUserRole(database.db, "missing@example.test", "admin")).toBe(false);
    expect((await audits(person.id))[0]).toMatchObject({ actorRole: "cli", action: "user.role", after: { role: "admin" } });
  });
});

describe("question versions", () => {
  it("moves draft, review, published, with a reason to go back", async () => {
    const { questionId, versionId } = await create();
    const step = (s: "submit" | "publish" | "return", note = "") => service.reviewStep(database.db, editor, { versionId, step: s, note });

    expect((await step("publish")).ok).toBe(false);
    expect(await step("submit")).toEqual({ ok: true });
    expect((await service.storeQuestion(database.db, editor, input({ questionId, baseVersionId: versionId }))).ok).toBe(false);
    expect((await step("return", "  ")).ok).toBe(false);
    expect(await step("return", "Typo")).toEqual({ ok: true });
    expect(await bankEntry(questionId)).toMatchObject({ status: "draft", note: "Typo", versionNo: 1 });

    const edited = await service.storeQuestion(database.db, editor, input({ questionId, baseVersionId: versionId, stem: "Fixed?" }));
    expect(edited).toMatchObject({ ok: true, versionId });
    await publish(versionId);
    expect(await bankEntry(questionId)).toMatchObject({ status: "published", stem: "Fixed?", note: null, correct: "D" });
    expect((await audits(versionId)).map((a) => a.action))
      .toEqual(["question.submit", "question.return", "question.submit", "question.publish"]);
  });

  it("round-trips a passage and an open question", async () => {
    const { questionId, versionId } = await create({
      section: "CT", kind: "OPEN", passageTitle: "Notice", passage: "Read this.", options: [], correct: "",
    });
    await publish(versionId);
    expect(await bankEntry(questionId)).toMatchObject({ kind: "OPEN", passageTitle: "Notice", passage: "Read this.", options: [] });
  });

  it("edits a published question as a new version and leaves exams and attempts alone", async () => {
    const [exam] = await listPublishedExams(database.db, "fixture-mock");
    const started = await startAttempt(database.db, student.id, { examVersionId: exam!.versionId });
    if (started.kind !== "started") throw new Error(started.kind);
    const snapshot = () => Promise.all([
      getAttemptQuestions(database.db, student.id, started.attempt.id),
      getAttemptAnswerKeys(database.db, student.id, started.attempt.id),
      getExamQuestions(database.db, exam!.versionId),
    ]);
    const before = await snapshot();
    const target = before[2][0]!;
    const current = (await service.getQuestions(database.db, editor)).find((q) => q.versionId === target.questionVersionId)!;
    const { versionId: baseVersionId, versionNo: _, status: __, note: ___, ...fields } = current;
    const change = { ...fields, baseVersionId, stem: "Entirely new wording", correct: current.correct === "A" ? "B" : "A" };

    const saved = await service.storeQuestion(database.db, editor, change);
    if (!saved.ok) throw new Error(saved.error);
    expect(saved.versionId).not.toBe(baseVersionId);
    expect(await bankEntry(current.questionId)).toMatchObject({ status: "draft", versionNo: 2 });
    // The published version stays on offer to the exam builder until the draft is published.
    const offered = async () => (await service.getExamBuilder(database.db, editor)).questions.map((q) => q.versionId);
    expect(await offered()).toContain(baseVersionId);
    await publish(saved.versionId);
    expect(await offered()).not.toContain(baseVersionId);
    expect(await snapshot()).toEqual(before);

    expect((await service.storeQuestion(database.db, editor, change)).ok).toBe(false);
    await expect(database.pool.query("update question_versions set difficulty = 5 where id = $1", [baseVersionId]))
      .rejects.toThrow("immutable");
  });
});

describe("exam builder", () => {
  it("publishes only current published questions from both papers", async () => {
    const math = await create({ stem: "Math one" });
    const ct = await create({ section: "CT", stem: "CT one" });
    const open = await create({ section: "CT", kind: "OPEN", stem: "Argue.", options: [], correct: "" });
    const draft = await create({ stem: "Not ready" });
    for (const q of [math, ct, open]) await publish(q.versionId);
    const tryPublish = (ids: string[], code?: string) => service.publishExam(database.db, editor, mock(ids, code));

    expect((await tryPublish([math.versionId, ct.versionId, draft.versionId])).ok).toBe(false);
    expect((await tryPublish([math.versionId, open.versionId])).ok).toBe(false);
    expect((await tryPublish([ct.versionId])).ok).toBe(false);
    expect((await tryPublish([math.versionId, ct.versionId], "fixture-mock")).ok).toBe(false);
    expect(await listPublishedExams(database.db, "admin-mock")).toEqual([]);

    const made = await tryPublish([open.versionId, ct.versionId, math.versionId]);
    if (!made.ok) throw new Error(made.error);
    const [exam] = await listPublishedExams(database.db, "admin-mock");
    expect(exam).toMatchObject({ isFree: false, sections: [
      { subjectCode: "math", questions: 1, durationSeconds: 1800 }, { subjectCode: "critical_thinking", questions: 2, durationSeconds: 1200 },
    ] });
    expect((await getExamQuestions(database.db, made.versionId)).map((q) => [q.questionVersionId, q.countsInScore]))
      .toEqual([[math.versionId, true], [ct.versionId, true], [open.versionId, false]]);
    expect((await audits(made.versionId))[0]).toMatchObject({ actorId: editor.id, action: "exam.publish" });
  });
});

describe("people and money", () => {
  it("grants attempts with who and why, and records it", async () => {
    const templates = (await service.getUsers(database.db, admin)).mocks;
    const paid = templates.find((t) => t.code === "admin-mock")!;
    const [free] = (await database.pool.query<{ id: string }>("select id from exam_templates where is_free")).rows;
    const give = (examTemplateId: string | null, userId = student.id) =>
      service.grant(database.db, admin, { userId, examTemplateId, credits: 3, reason: "Paid in cash" });

    expect((await give(free!.id)).ok).toBe(false);
    expect((await give(null, "00000000-0000-4000-8000-000000000000")).ok).toBe(false);
    const any = await give(null);
    const one = await give(paid.id);
    if (!any.ok || !one.ok) throw new Error("not granted");

    const owned = (await service.getUsers(database.db, admin)).users.find((u) => u.id === student.id)!.entitlements;
    expect(owned).toHaveLength(2);
    expect(owned.find((e) => e.id === any.entitlementId)).toMatchObject({
      kind: "mock_attempt", examTemplateId: null, creditsTotal: 3, creditsUsed: 0, grantedBy: admin.id, reason: "Paid in cash",
    });
    expect((await audits(any.entitlementId))[0])
      .toMatchObject({ actorId: admin.id, actorRole: "admin", action: "entitlement.grant", reason: "Paid in cash" });
  });

  it("lists real orders with the buyer", async () => {
    const [product] = await database.db.insert(schema.products)
      .values({ sku: "pack", title: "Mock pack", priceMinor: 500_000n, grants: { mock_credits: 1 } }).returning();
    await database.db.insert(schema.orders).values({
      userId: student.id, productId: product!.id, amountMinor: 500_000n, grants: { mock_credits: 1 }, idempotencyKey: "k",
    });
    expect(await service.getOrders(database.db, admin)).toMatchObject([
      { email: "student@example.test", product: "Mock pack", amountMinor: 500_000, status: "pending" },
    ]);
    expect((await service.getOverview(database.db, admin)).people).toMatchObject({ pendingOrders: 1, paidOrders: 0 });
  });
});
