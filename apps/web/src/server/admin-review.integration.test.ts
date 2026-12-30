/** Regressions for the admin backend review findings 1-7 and 9. */
import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import {
  hasExamCredit, importMock, listPublishedExams, publishMock, schema, startAttempt, type Actor,
} from "@elevate/database";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, fixtureMock } from "../../test/support";
import * as service from "./admin";
import { getMocks } from "./results";

let database: Awaited<ReturnType<typeof createTestDatabase>>;
let admin: Actor;

async function account(name: string, role: "student" | "admin" = "student"): Promise<Actor> {
  const [row] = await database.db.insert(schema.user).values({ name, email: `${name}@example.test`, role }).returning();
  return { id: row!.id, role };
}

function content(code: string, version = 1) {
  const mock = fixtureMock(version);
  Object.assign(mock.mock, { id: code, title: code });
  const parsed = parseContent(mock, fileURLToPath(new URL(".", import.meta.url)));
  if (!parsed.ok) throw new Error("invalid fixture");
  return parsed.content;
}

const load = (code: string, isFree = false, version = 1) => importMock(database.db, content(code, version), { isFree });
const exam = async (code: string) => (await listPublishedExams(database.db, code))[0]!;
const archive = async (code: string) => service.archiveExam(database.db, admin, { versionId: (await exam(code)).versionId });
const template = async (code: string) => (await service.getUsers(database.db, admin)).mocks.find((m) => m.code === code)!;
const entitlements = async (userId: string) =>
  (await database.pool.query("select id, revoked_at from entitlements where user_id = $1", [userId])).rows;
const audits = async (action: string, targetId: string) => (await database.pool.query(
  `select actor_role as "actorRole", before, after from audit_logs where action = $1 and target_id = $2 order by id`,
  [action, targetId])).rows;

beforeAll(async () => {
  database = await createTestDatabase();
  admin = await account("admin", "admin");
}, 60_000);
afterAll(() => database?.drop());

describe("admin review regressions", () => {
  it("1: keeps an archived exam listed for the student whose attempt is still running", async () => {
    await load("running");
    const student = await account("running");
    const other = await account("bystander");
    await service.grant(database.db, admin, { userId: student.id, examTemplateId: null, credits: 1, reason: "x" });
    expect((await startAttempt(database.db, student.id, { examVersionId: (await exam("running")).versionId })).kind).toBe("started");
    await archive("running");
    expect((await getMocks(database.db, student.id)).filter((m) => m.id === "running"))
      .toMatchObject([{ openAttempt: true, access: "included" }]);
    expect((await getMocks(database.db, other.id)).filter((m) => m.id === "running")).toEqual([]);
    await load("running", false, 2);
    expect((await getMocks(database.db, student.id)).filter((m) => m.id === "running")).toMatchObject([{ openAttempt: true }]);
  });

  it("2: says that an archived version needs a higher number", async () => {
    await load("gone");
    await archive("gone");
    await expect(load("gone")).rejects.toThrow("Version 1 is archived: raise mock.version");
  });

  it("3: records what the import command changed", async () => {
    const { versionId } = await load("audited");
    const templateId = (await exam("audited")).templateId;
    expect(await audits("exam.publish", versionId)).toMatchObject([{ actorRole: "cli", after: { isFree: false } }]);
    await load("audited", true);
    expect(await audits("exam.access", templateId)).toMatchObject([{ before: { isFree: false }, after: { isFree: true } }]);
    await load("audited", true);
    expect(await audits("exam.access", templateId)).toHaveLength(1);
    await load("audited", true, 2);
    expect(await audits("exam.archive", versionId)).toMatchObject([{ actorRole: "cli" }]);
  });

  it("4: grants no credit for a mock nobody can start", async () => {
    await load("unsold");
    const { id } = await template("unsold");
    await archive("unsold");
    const student = await account("unsold");
    expect((await service.grant(database.db, admin, { userId: student.id, examTemplateId: id, credits: 1, reason: "x" })).ok).toBe(false);
    expect(await template("unsold")).toMatchObject({ available: false });
  });

  it("5: grants once per request and lets an administrator revoke it", async () => {
    await load("revocable");
    const student = await account("revocable");
    const { templateId } = await exam("revocable");
    const grant = { requestId: crypto.randomUUID(), userId: student.id, examTemplateId: templateId, credits: 2, reason: "Cash" };
    const first = await service.grant(database.db, admin, grant);
    expect(await service.grant(database.db, admin, grant)).toEqual(first);
    expect((await service.grant(database.db, admin, { ...grant, credits: 5 })).ok).toBe(false);
    expect(await entitlements(student.id)).toHaveLength(1);
    expect(await audits("entitlement.grant", grant.requestId)).toHaveLength(1);

    const revoke = () => service.revoke(database.db, admin, { entitlementId: grant.requestId, reason: "Twice" });
    expect(await revoke()).toEqual({ ok: true });
    expect((await revoke()).ok).toBe(false);
    expect(await hasExamCredit(database.db, student.id, templateId)).toBe(false);
    expect(await audits("entitlement.revoke", grant.requestId)).toMatchObject([{ actorRole: "admin" }]);
  });

  it("6: refuses to save or review a question archived while it was open", async () => {
    const draft = {
      section: "MATH" as const, kind: "MCQ" as const, topic: "Arithmetic", difficulty: 2, passageTitle: "", passage: "",
      stem: "1 + 1?", explanation: "Add.", options: ["1", "2", "3", "4"], correct: "B",
    };
    const saved = await service.storeQuestion(database.db, admin, draft);
    if (!saved.ok) throw new Error(saved.error);
    const open = (await service.getQuestions(database.db, admin)).find((q) => q.versionId === saved.versionId)!;
    await database.pool.query("update questions set archived_at = now() where id = $1", [saved.questionId]);
    const edit = { ...draft, questionId: saved.questionId, baseVersionId: saved.versionId, baseHash: open.contentHash };
    expect((await service.storeQuestion(database.db, admin, edit)).ok).toBe(false);
    const submit = { versionId: saved.versionId, contentHash: open.contentHash, step: "submit" as const, note: "" };
    expect((await service.reviewStep(database.db, admin, submit)).ok).toBe(false);
  });

  it("7: checks the paper inside the publishing transaction", async () => {
    await load("source", true);
    const ids = (await service.getExamBuilder(database.db, admin)).questions.filter((q) => q.kind === "MCQ");
    const versionIds = [ids.find((q) => q.section === "MATH")!.versionId, ids.find((q) => q.section === "CT")!.versionId];
    const short = { title: "Short", code: "short", isFree: false, mathMinutes: 1, ctMinutes: 1, versionIds };
    expect(await publishMock(database.db, admin, short, () => "Too short")).toEqual({ ok: false, error: "Too short" });
    expect(await listPublishedExams(database.db, "short")).toEqual([]);
  });

  it("9: finds accounts and orders older than the newest thousand", async () => {
    const early = await database.db.insert(schema.user)
      .values({ name: "Early 100%", email: "early@example.test", createdAt: new Date("2020-01-01") }).returning();
    const [product] = await database.db.insert(schema.products)
      .values({ sku: "pack", title: "Pack", priceMinor: 1n, grants: { mock_credits: 1 } }).returning();
    const order = (userId: string, i: number, createdAt?: Date) =>
      ({ userId, productId: product!.id, amountMinor: 1n, grants: { mock_credits: 1 }, idempotencyKey: `k${i}`, createdAt });
    const crowd = await database.db.insert(schema.user)
      .values(Array.from({ length: 1001 }, (_, i) => ({ name: `Crowd ${i}`, email: `crowd-${i}@example.test` }))).returning();
    await database.db.insert(schema.orders).values(crowd.map((u, i) => order(u.id, i)));
    await database.db.insert(schema.orders).values(order(early[0]!.id, 9999, new Date("2020-01-01")));

    const all = await service.getUsers(database.db, admin);
    expect(all.users).toHaveLength(1000);
    expect(all.total).toBeGreaterThan(1001);
    for (const search of ["EARLY@", "100%"]) {
      const found = await service.getUsers(database.db, admin, { search });
      expect(found).toMatchObject({ total: 1, users: [{ email: "early@example.test" }] });
    }
    expect((await service.getUsers(database.db, admin, { role: "admin" })).users.map((u) => u.role)).toEqual(["admin"]);
    expect((await service.getOrders(database.db, admin)).total).toBe(1002);
    expect(await service.getOrders(database.db, admin, { search: "early@" })).toMatchObject({ total: 1, orders: [{ email: "early@example.test" }] });
    expect(await service.getOrders(database.db, admin, { status: "paid" })).toEqual({ total: 0, orders: [] });
  });
});
