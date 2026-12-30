import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { admin as adminPlugin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDatabaseConnection, type DatabaseConnection } from "./client.ts";
import { getExamQuestions, getPublishedExamVersion, getExamAnswerKeys } from "./repositories/content.ts";
import { DEMO_EXAM_CODE, seedDemoExam } from "../test/seed-fixtures.ts";
import { examQuestionSets, examTemplates, examVersions, questionOptions } from "./schema/content.ts";

import {
  getAttempt, getAttemptAnswerKeys, getAttemptAnswers, getAttemptEvent, getAttemptQuestions, getDatabaseTime, getResult,
  startAttempt, withOwnedAttempt,
} from "./repositories/attempts.ts";
import { createMockOrder, listEntitlements, settleMockOrder } from "./repositories/payments.ts";
import { attemptSections } from "./schema/exam.ts";
import { outboxJobs } from "./schema/outbox.ts";
import { products } from "./schema/payments.ts";
import { account, rateLimit, session, user, verification } from "./schema/identity.ts";

async function createStudent(name: string): Promise<string> {
  assert.ok(isolated);
  const [student] = await isolated.db.insert(user).values({ name, email: `${name}@example.test` }).returning();
  assert.ok(student);
  return student.id;
}

let admin: DatabaseConnection | undefined;
let isolated: DatabaseConnection | undefined;
let created = false;
const databaseName = `elevate_test_${randomUUID().replaceAll("-", "")}`;

before(async () => {
  if (!process.env.DATABASE_TEST_URL && !process.env.DATABASE_URL) {
    try {
      loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
      loadEnvFile(fileURLToPath(new URL("../../../.env.example", import.meta.url)));
    }
  }
  const base = process.env.DATABASE_TEST_URL ?? process.env.DATABASE_URL;
  admin = createDatabaseConnection({ ...process.env, DATABASE_URL: base });
  const { rows } = await admin.db.execute<{ server_version_num: string }>(sql`show server_version_num`);
  assert.match(rows[0]?.server_version_num ?? "", /^17\d{4}$/);
  await admin.db.execute(sql`create database ${sql.identifier(databaseName)}`);
  created = true;
  const url = new URL(base!);
  url.pathname = `/${databaseName}`;
  isolated = createDatabaseConnection({ ...process.env, DATABASE_URL: url.href });
  const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));
  await migrate(isolated.db, { migrationsFolder });
  await migrate(isolated.db, { migrationsFolder });
});

after(async () => {
  try {
    await isolated?.close();
    if (created) await admin?.db.execute(sql`drop database ${sql.identifier(databaseName)}`);
  } finally {
    await admin?.close();
  }
});

test("fixture is repeatable, answer keys are private, and published snapshots are immutable", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  const versionId = await seedDemoExam(db);
  assert.equal(await seedDemoExam(db), versionId);
  const version = await getPublishedExamVersion(db, versionId);
  assert.ok(version);
  const questions = await getExamQuestions(db, versionId);
  const keys = await getExamAnswerKeys(db, versionId);
  assert.equal(questions.length, 64);
  assert.equal(keys.filter((key) => key.correctLabel !== null).length, 63);
  assert.deepEqual(version.sections.map((section) => section.durationSeconds), [3600, 3600]);
  assert.equal(questions.filter((question) => question.countsInScore).length, 63);
  const first = questions[0]!;
  assert.ok(first.options.length);
  assert.equal("isCorrect" in first.options[0]!, false);
  assert.equal("explanation" in first, false);
  await assert.rejects(db.update(questionOptions).set({ isCorrect: false })
    .where(eq(questionOptions.questionVersionId, first.questionVersionId)), (error: unknown) => error instanceof Error && /Only draft/.test(String(error.cause)));
  await assert.rejects(db.delete(examQuestionSets)
    .where(eq(examQuestionSets.examSectionId, first.sectionId)), (error: unknown) => error instanceof Error && /Only draft/.test(String(error.cause)));
  await assert.rejects(db.execute(sql`truncate exam_question_sets`),
    (error: unknown) => error instanceof Error && /cannot be truncated/.test(String(error.cause)));
});

test("attempt access, autosave and concurrent submit are scoped to the owner", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  const userId = await createStudent("candidate");
  const otherId = await createStudent("other");
  const versionId = await seedDemoExam(db);
  const start = await startAttempt(db, userId, { examVersionId: versionId, leaseTokenHash: Buffer.alloc(32, 1) });
  assert.equal(start.kind, "started");
  if (start.kind !== "started") return;
  const { attempt, section } = start;
  assert.equal(section.deadlineAt.getTime() - section.startedAt.getTime(), 3_600_000);
  const forged = await withOwnedAttempt(db, otherId, attempt.id, () => assert.fail("foreign owner got a writer"));
  assert.equal(forged, undefined);
  assert.equal(await getAttempt(db, otherId, attempt.id), undefined);
  assert.equal(await getAttemptQuestions(db, otherId, attempt.id), undefined);
  assert.equal(await getAttemptAnswerKeys(db, otherId, attempt.id), undefined);
  assert.equal(await getResult(db, otherId, attempt.id), undefined);

  const op = {
    opId: randomUUID(), leaseEpoch: 1, leaseTokenHash: Buffer.alloc(32, 1), clientSeq: 2n,
    sectionPosition: 1, questionPosition: 1, selectedLabel: "A", openText: null, flagged: true, eliminated: [],
  };
  const write = (input: typeof op) => withOwnedAttempt(db, userId, attempt.id, (writer) => writer.saveAnswer(input));
  const batch = await withOwnedAttempt(db, userId, attempt.id, (writer) => Promise.all([
    writer.saveAnswer(op),
    writer.saveAnswer({ ...op, selectedLabel: "B" }),
    writer.saveAnswer({ ...op, opId: randomUUID(), clientSeq: 1n }),
  ]));
  assert.deepEqual(batch, [
    { outcome: "applied", replayed: false },
    { outcome: "applied", replayed: true },
    { outcome: "stale", replayed: false },
  ]);
  assert.equal((await write({ ...op, opId: randomUUID(), leaseEpoch: 2 }))?.outcome, "rejected_lease");
  assert.equal((await getAttemptAnswers(db, userId, attempt.id))?.[0]?.selectedLabel, "A");
  assert.equal(await getAttemptAnswers(db, otherId, attempt.id), undefined);

  const score = {
    scoringSpecVersion: 1, mathCorrect: 1, mathTotal: 30, ctCorrect: 0, ctTotal: 33,
    mathPct: "3.33", ctPct: "0", combinedPct: "1.67", perTopic: {},
  };
  const submit = (mathCorrect: number) => withOwnedAttempt(db, userId, attempt.id,
    (writer) => writer.finalize("timeout", { ...score, mathCorrect }));
  assert.equal(await submit(1), undefined);
  await db.update(attemptSections).set({
    startedAt: sql`clock_timestamp() - interval '2 hours'`,
    deadlineAt: sql`clock_timestamp() - interval '1 hour'`,
  }).where(eq(attemptSections.attemptId, attempt.id));
  assert.equal((await write({ ...op, opId: randomUUID(), clientSeq: 3n }))?.outcome, "rejected_expired");
  const [first, second] = await Promise.all([submit(1), submit(2)]);
  assert.ok(first);
  assert.deepEqual(first, second);
  assert.equal((await getAttempt(db, userId, attempt.id))?.status, "submitted");
  assert.equal(await getResult(db, otherId, attempt.id), undefined);
  const jobs = await db.select().from(outboxJobs).where(eq(outboxJobs.attemptId, attempt.id));
  assert.equal(jobs.length, 1);
});

test("mock checkout snapshots purchases and grants credits once", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  const userId = await createStudent("buyer");
  const otherId = await createStudent("another_buyer");
  const [product] = await db.insert(products).values({
    sku: "test-mock-credits", title: "Fictional credits", priceMinor: 500n, grants: { mock_credits: 2 },
  }).returning();
  assert.ok(product);
  const create = () => createMockOrder(db, userId, product.sku, "test-checkout");
  const [order, retry] = await Promise.all([create(), create()]);
  assert.ok(order);
  assert.equal(retry?.id, order.id);
  await db.update(products).set({ priceMinor: 1000n, grants: { mock_credits: 3 } }).where(eq(products.id, product.id));
  assert.equal(await settleMockOrder(db, otherId, order.id, "fake-event", "paid"), undefined);
  const settle = () => settleMockOrder(db, userId, order.id, "fake-event", "paid");
  const [paid, repeated] = await Promise.all([settle(), settle()]);
  assert.equal(paid?.status, "paid");
  assert.deepEqual(paid, repeated);
  const credits = await listEntitlements(db, userId);
  assert.equal(credits.length, 1);
  assert.equal(credits[0]?.creditsTotal, 2);
  assert.equal(paid?.amountMinor, 500n);
  assert.deepEqual(await listEntitlements(db, otherId), []);
  const versionId = await seedDemoExam(db);
  const demo = eq(examTemplates.code, DEMO_EXAM_CODE);
  await db.update(examTemplates).set({ isFree: false }).where(demo);
  try {
    assert.deepEqual(await startAttempt(db, otherId, { examVersionId: versionId }), { kind: "entitlement_unavailable" });
    const starts = await Promise.all([1, 2].map(() => startAttempt(db, userId, { examVersionId: versionId })));
    assert.deepEqual(starts.map((result) => result.kind).sort(), ["already_open", "started"]);
    assert.equal((await listEntitlements(db, userId))[0]?.creditsUsed, 1);
  } finally {
    await db.update(examTemplates).set({ isFree: true }).where(demo);
  }
});

const zeroScore = {
  scoringSpecVersion: 1, mathCorrect: 0, mathTotal: 30, ctCorrect: 0, ctTotal: 33,
  mathPct: "0", ctPct: "0", combinedPct: "0", perTopic: {},
};

test("a candidate or admin can finalize before the deadline", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  const versionId = await seedDemoExam(db);
  for (const reason of ["candidate", "admin"] as const) {
    const userId = await createStudent(`ontime_${reason}`);
    const start = await startAttempt(db, userId, { examVersionId: versionId });
    assert.ok(start.kind === "started");
    const result = await withOwnedAttempt(db, userId, start.attempt.id, (writer) => writer.finalize(reason, zeroScore));
    assert.ok(result);
    const stored = await getAttempt(db, userId, start.attempt.id);
    assert.equal(stored?.submitReason, reason);
    assert.ok(stored?.submittedAt instanceof Date);
    assert.ok(stored.submittedAt < start.section.deadlineAt);
  }
  assert.ok(await getDatabaseTime(db) instanceof Date);
});

test("a save rejected for lease or closed section is re-evaluated on retry", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  const userId = await createStudent("retry");
  const start = await startAttempt(db, userId, {
    examVersionId: await seedDemoExam(db), leaseTokenHash: Buffer.alloc(32, 1),
  });
  assert.ok(start.kind === "started");
  const attemptId = start.attempt.id;
  const op = {
    opId: randomUUID(), leaseEpoch: 1, leaseTokenHash: Buffer.alloc(32, 9), clientSeq: 1n,
    sectionPosition: 1, questionPosition: 1, selectedLabel: "A", openText: null, flagged: false, eliminated: [],
  };
  const save = (input: typeof op) => withOwnedAttempt(db, userId, attemptId, (writer) => writer.saveAnswer(input));
  const good = { ...op, leaseTokenHash: Buffer.alloc(32, 1) };
  assert.deepEqual(await save(op), { outcome: "rejected_lease", replayed: false });
  await withOwnedAttempt(db, userId, attemptId, (writer) => writer.updateState({ status: "suspended" }));
  assert.deepEqual(await save(good), { outcome: "rejected_closed", replayed: false });
  await withOwnedAttempt(db, userId, attemptId, (writer) => writer.updateState({ status: "in_progress" }));
  assert.deepEqual(await save(good), { outcome: "applied", replayed: false });
  assert.deepEqual(await save(good), { outcome: "applied", replayed: true });
  assert.equal((await getAttemptEvent(db, userId, attemptId, op.opId))?.outcome, "applied");
  assert.equal((await getAttemptAnswers(db, userId, attemptId))?.[0]?.selectedLabel, "A");
});

test("an archived snapshot is resumable, and late resume keeps the scheduled section deadline", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  const userId = await createStudent("resume");
  const versionId = await seedDemoExam(db);
  const start = await startAttempt(db, userId, { examVersionId: versionId });
  assert.equal(start.kind, "started");
  assert.ok(start.kind === "started");
  const attemptId = start.attempt.id;
  await db.update(examVersions).set({ status: "archived" }).where(eq(examVersions.id, versionId));
  assert.equal(await getPublishedExamVersion(db, versionId), undefined);
  assert.equal((await getAttemptQuestions(db, userId, attemptId))?.length, 64);
  assert.equal((await getAttemptAnswerKeys(db, userId, attemptId))?.length, 64);
  assert.deepEqual(await startAttempt(db, await createStudent("new_candidate"), { examVersionId: versionId }),
    { kind: "unavailable" });

  const breakEnd = new Date(start.attempt.startedAt.getTime() - 60_000);
  const second = await withOwnedAttempt(db, userId, attemptId, async (writer) => {
    await writer.completeSection(1, "candidate");
    await writer.updateState({ currentSection: 2, status: "section_break", breakEndsAt: breakEnd });
    return writer.openSection(2);
  });
  assert.equal(second?.startedAt.getTime(), breakEnd.getTime());
  assert.equal(second?.deadlineAt.getTime(), breakEnd.getTime() + 3_600_000);
});

test("Better Auth can register, verify email, create a session and reset a password", async () => {
  assert.ok(isolated);
  const { db } = isolated;
  let verificationToken = "";
  let resetToken = "";
  const baseURL = "http://localhost:3000";
  const auth = betterAuth({
    baseURL,
    secret: randomUUID() + randomUUID(),
    database: drizzleAdapter(db, {
      provider: "pg", transaction: true, schema: { user, session, account, verification, rateLimit },
    }),
    advanced: { database: { generateId: "uuid" } },
    plugins: [adminPlugin({ defaultRole: "student", roles: { student: userAc, content_admin: userAc, admin: adminAc } })],
    rateLimit: { enabled: true, storage: "database" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ token }) => { resetToken = token; },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ token }) => { verificationToken = token; },
    },
  });
  const credentials = { email: "auth-schema@example.test", password: randomUUID() };
  const signedUp = await auth.api.signUpEmail({ body: { ...credentials, name: "Fixture student" } });
  assert.equal(signedUp.user.role, "student");
  await assert.rejects(auth.api.signInEmail({ body: credentials }), /email not verified/i);
  assert.ok(verificationToken);
  await auth.api.verifyEmail({ query: { token: verificationToken } });
  const signedIn = await auth.api.signInEmail({ body: credentials });
  assert.equal(signedIn.user.id, signedUp.user.id);
  assert.equal((await db.select().from(session).where(eq(session.userId, signedUp.user.id))).length, 1);

  await auth.api.requestPasswordReset({ body: { email: credentials.email, redirectTo: `${baseURL}/reset` } });
  assert.ok(resetToken);
  assert.equal((await db.select().from(verification)).length, 1);
  const newPassword = randomUUID();
  await auth.api.resetPassword({ body: { token: resetToken, newPassword } });
  assert.equal((await db.select().from(session).where(eq(session.userId, signedUp.user.id))).length, 0);
  await assert.rejects(auth.api.signInEmail({ body: credentials }), /invalid email or password/i);

  const response = await auth.handler(new Request(`${baseURL}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseURL, "x-forwarded-for": "192.0.2.1" },
    body: JSON.stringify({ ...credentials, password: newPassword }),
  }));
  assert.equal(response.status, 200);
  assert.equal((await db.select().from(rateLimit)).length, 1);
});

test("a connection lost while idle is logged, not thrown at the process", async () => {
  const connection = createDatabaseConnection({ ...process.env });
  assert.ok(connection.pool.listenerCount("error") > 0);
  await connection.close();
});
