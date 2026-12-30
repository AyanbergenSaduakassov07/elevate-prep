import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import { importMock, retireDemoContent, schema, seedProducts } from "@elevate/database";
import { seedPractice } from "../../../../packages/database/test/seed-fixtures.ts";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestDatabase, fixtureKeys, fixtureMock } from "../../test/support";
import { finishSection, restartExam, startExam } from "./exam";
import { confirmMockPayment, createCheckout, getPayment, getPlans, getPurchases } from "./payments";
import { checkPractice, getPracticeOverview, getPracticeSet } from "./practice";
import { getAchievements, getGame, getMistakes, getPracticeHistory, getTotals } from "./progress";
import { getAnalytics, getMocks } from "./results";

let database: Awaited<ReturnType<typeof createTestDatabase>>;

async function addMock(code: string, isFree: boolean) {
  const mock = fixtureMock();
  Object.assign(mock.mock, { id: code, title: code });
  const parsed = parseContent(mock, fileURLToPath(new URL(".", import.meta.url)));
  if (!parsed.ok) throw new Error("invalid fixture");
  await importMock(database.db, parsed.content, { isFree });
}

beforeAll(async () => {
  vi.stubEnv("PAYMENTS_PROVIDER", "mock");
  database = await createTestDatabase();
  for (const code of ["paid-a", "paid-b"]) await addMock(code, false);
  await seedProducts(database.db);
  await seedPractice(database.db);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await database?.drop();
});

async function student() {
  const name = `s-${randomUUID()}`;
  const [row] = await database.db.insert(schema.user).values({ name, email: `${name}@example.test` }).returning();
  return row!.id;
}

/** An admin grant, as another screen inserts it. */
async function grant(userId: string, credits: number) {
  await database.db.insert(schema.entitlements)
    .values({ userId, kind: "mock_attempt", creditsTotal: credits, grantedBy: userId, reason: "test grant" });
}

async function buy(userId: string, outcome: "paid" | "failed" = "paid") {
  const order = await createCheckout(database.db, userId, "mock-unlock", randomUUID());
  await confirmMockPayment(database.db, userId, order!.orderId, outcome);
  return order!.orderId;
}

const purchases = (userId: string) => getPurchases(database.db, userId);
const creditsLeft = async (userId: string) => (await getPurchases(database.db, userId)).creditsLeft;
const start = (userId: string, code: string, confirmSpend = true) => startExam(database.db, userId, code, confirmSpend);

/** Starts, answers the first `answered` maths questions and submits. */
async function sit(userId: string, code: string, answered = 0) {
  const started = await start(userId, code);
  if (started.kind !== "ok") throw new Error(started.kind);
  const { attemptId } = started.state;
  const ops = Array.from({ length: answered }, (_, i) => ({
    opId: randomUUID(), clientSeq: i + 1, sectionPosition: 1, position: i + 1,
    selectedLabel: "A", openText: null, flagged: false, eliminated: [],
  }));
  await finishSection(database.db, userId, attemptId, started.lease, 1, ops);
  await finishSection(database.db, userId, attemptId, started.lease, 2);
  return { attemptId, lease: started.lease };
}

describe("paid mocks", () => {
  it("cannot be started without an entitlement", async () => {
    const userId = await student();
    expect(await start(userId, "paid-a")).toEqual({ kind: "locked" });
    expect((await getMocks(database.db, userId)).map((m) => m.access)).toEqual(["locked", "locked"]);
  });

  it("grants once however often checkout and confirmation are repeated", async () => {
    const userId = await student();
    const key = randomUUID();
    const [first, second] = await Promise.all([1, 2].map(() => createCheckout(database.db, userId, "mock-unlock", key)));
    expect(second).toEqual(first);
    await Promise.all([1, 2, 3].map(() => confirmMockPayment(database.db, userId, first!.orderId, "paid")));
    await confirmMockPayment(database.db, userId, first!.orderId, "failed");
    expect(await purchases(userId)).toMatchObject({ unlocked: true, creditsLeft: 0 });
    const { orders } = await getPurchases(database.db, userId);
    expect(orders).toMatchObject([{ status: "paid", amountKzt: 24_900 }]);
  });

  it("unlocks unlimited retakes with one purchase and sells no second one", async () => {
    const userId = await student();
    await grant(userId, 1);
    await buy(userId);
    for (let i = 0; i < 3; i++) await sit(userId, "paid-a");
    expect((await start(userId, "paid-b", false)).kind).toBe("ok");
    expect((await getMocks(database.db, userId)).map((m) => m.access)).toEqual(["unlocked", "unlocked"]);
    // A hand-granted credit is not spent while the unlock covers the attempt.
    expect(await creditsLeft(userId)).toBe(1);
    expect(await createCheckout(database.db, userId, "mock-unlock", randomUUID())).toBeUndefined();
  });

  it("restarts an unlocked mock without spending a granted credit", async () => {
    const userId = await student();
    await grant(userId, 1);
    await buy(userId);
    await start(userId, "paid-a", false);
    const open = (await getMocks(database.db, userId)).find((m) => m.id === "paid-a")!.restartableId!;
    expect(await restartExam(database.db, userId, open)).toEqual({ kind: "ok" });
    expect(await creditsLeft(userId)).toBe(1);
  });

  it("grants nothing on a decline", async () => {
    const userId = await student();
    await buy(userId, "failed");
    expect(await creditsLeft(userId)).toBe(0);
    expect(await start(userId, "paid-a")).toEqual({ kind: "locked" });
  });

  it("is closed to another user's order and purchases", async () => {
    const owner = await student();
    const other = await student();
    const order = await createCheckout(database.db, owner, "mock-unlock", randomUUID());
    expect(await confirmMockPayment(database.db, other, order!.orderId, "paid")).toBeUndefined();
    await buy(owner);
    expect((await getPurchases(database.db, other)).orders).toEqual([]);
    expect(await start(other, "paid-a")).toEqual({ kind: "locked" });
  });

  it("times out an unpaid order and grants nothing for a late confirmation", async () => {
    const userId = await student();
    const { orderId } = (await createCheckout(database.db, userId, "mock-unlock", randomUUID()))!;
    expect(await getPayment(database.db, userId, orderId)).toMatchObject({ status: "pending", kaspiLink: null });
    expect(await getPayment(database.db, await student(), orderId)).toBeUndefined();
    await database.pool.query("update orders set created_at = created_at - interval '11 minutes' where id = $1", [orderId]);
    expect(await confirmMockPayment(database.db, userId, orderId, "paid")).toEqual({ status: "cancelled" });
    expect(await getPayment(database.db, userId, orderId)).toMatchObject({ status: "cancelled" });
    expect((await getPurchases(database.db, userId)).orders).toMatchObject([{ status: "cancelled" }]);
    expect(await purchases(userId)).toMatchObject({ unlocked: false, creditsLeft: 0 });
  });

  it("sells nothing unless the mock provider is switched on", async () => {
    const userId = await student();
    const order = await createCheckout(database.db, userId, "mock-unlock", randomUUID());
    vi.stubEnv("PAYMENTS_PROVIDER", "");
    try {
      expect(await getPlans(database.db)).toMatchObject({ enabled: false, products: [] });
      expect(await createCheckout(database.db, userId, "mock-unlock", randomUUID())).toBeUndefined();
      expect(await confirmMockPayment(database.db, userId, order!.orderId, "paid")).toBeUndefined();
      expect(await getPayment(database.db, userId, order!.orderId)).toBeUndefined();
      expect(await creditsLeft(userId)).toBe(0);
    } finally {
      vi.stubEnv("PAYMENTS_PROVIDER", "mock");
    }
  });

  it("spends one credit for a start and nothing for a resume", async () => {
    const userId = await student();
    await grant(userId, 2);
    const starts = await Promise.all([1, 2, 3].map(() => start(userId, "paid-a")));
    expect(starts.map((s) => s.kind)).toEqual(["ok", "ok", "ok"]);
    expect((await start(userId, "paid-a")).kind).toBe("ok");
    expect(await creditsLeft(userId)).toBe(1);
  });

  it("spends nothing until the student confirms, also after an attempt is submitted", async () => {
    const userId = await student();
    expect(await start(userId, "paid-a", false)).toEqual({ kind: "locked" });
    await grant(userId, 2);
    expect(await start(userId, "paid-a", false)).toEqual({ kind: "confirm" });
    expect(await creditsLeft(userId)).toBe(2);
    await sit(userId, "paid-a");
    // A stale tab taking over asks again instead of buying a new attempt.
    expect(await start(userId, "paid-a", false)).toEqual({ kind: "confirm" });
    expect(await creditsLeft(userId)).toBe(1);
    await start(userId, "paid-a");
    expect((await start(userId, "paid-a", false)).kind).toBe("ok");
    expect(await creditsLeft(userId)).toBe(0);
  });

  it("restarts on the same entitlement without a second purchase, unless it was revoked", async () => {
    const userId = await student();
    await grant(userId, 1);
    await start(userId, "paid-a");
    const open = async () => (await getMocks(database.db, userId)).find((m) => m.id === "paid-a")!.restartableId!;
    const first = await open();
    expect(await restartExam(database.db, userId, first)).toEqual({ kind: "ok" });
    const second = await open();
    expect(second).not.toBe(first);
    expect(await creditsLeft(userId)).toBe(0);
    await database.pool.query("update entitlements set revoked_at = now() where user_id = $1", [userId]);
    expect(await restartExam(database.db, userId, second)).toEqual({ kind: "locked" });
    expect(await restartExam(database.db, userId, second, true)).toEqual({ kind: "locked" });
    expect(await open()).toBe(second);
    // A new credit is spent only once the student confirms.
    await grant(userId, 2);
    expect(await restartExam(database.db, userId, second)).toEqual({ kind: "confirm" });
    expect(await creditsLeft(userId)).toBe(2);
    expect(await open()).toBe(second);
    expect(await restartExam(database.db, userId, second, true)).toEqual({ kind: "ok" });
    expect(await creditsLeft(userId)).toBe(1);
  });

  it("cannot overspend with concurrent starts of different mocks", async () => {
    const userId = await student();
    await grant(userId, 1);
    const starts = await Promise.all(["paid-a", "paid-b"].map((code) => start(userId, code)));
    expect(starts.map((s) => s.kind).sort()).toEqual(["locked", "ok"]);
    expect(await creditsLeft(userId)).toBe(0);
  });
});

async function practiceQuestion(userId: string) {
  const set = (await getPracticeSet(database.db, "mixed-math"))!;
  const questionId = set.questions[0]!.id;
  const { rows } = await database.pool.query(
    "select label from question_options where question_version_id = $1 order by is_correct desc, sort", [questionId]);
  const [right, wrong] = rows.map((r: { label: string }) => r.label);
  const answer = (chosen: string, sessionId: string = randomUUID(), by = userId) =>
    checkPractice(database.db, by, { sessionId, setId: "mixed-math", questionId, chosen });
  return { set, right: right!, wrong: wrong!, answer };
}

describe("practice and XP", () => {
  it("serves practice without keys and never from a mock", async () => {
    const userId = await student();
    const { set } = await practiceQuestion(userId);
    expect(set.questions).toHaveLength(30);
    expect(JSON.stringify(set)).not.toMatch(/"(correct|isCorrect|explanation)":/);
    const { rows } = await database.pool.query(
      `select 1 from exam_question_sets q join exam_sections s on s.id = q.exam_section_id
       join exam_versions v on v.id = s.exam_version_id join exam_templates t on t.id = v.template_id
       where t.mode = 'cardiff_mock' and q.question_version_id = any($1::uuid[])`, [set.questions.map((q) => q.id)]);
    expect(rows).toEqual([]);
    const { topics, mixed } = await getPracticeOverview(database.db);
    for (const item of [...topics, ...mixed]) {
      expect((await getPracticeSet(database.db, item.id))?.questions).toHaveLength(item.questionCount);
    }
    expect(await getPracticeSet(database.db, "nope")).toBeUndefined();
    const ask = (questionId: string, chosen: string) =>
      checkPractice(database.db, userId, { sessionId: randomUUID(), setId: "mixed-math", questionId, chosen });
    expect(await ask(set.questions[0]!.id, "Z")).toBeUndefined();
    expect(await ask(randomUUID(), "A")).toBeUndefined();
    expect((await getMocks(database.db, userId)).map((m) => m.id)).toEqual(["paid-a", "paid-b"]);
  });

  it("pays XP once per question and keeps the first answer of a session", async () => {
    const userId = await student();
    const { right, wrong, answer } = await practiceQuestion(userId);
    const session = randomUUID();
    expect(await answer(wrong, session)).toMatchObject({ isCorrect: false, correct: right });
    expect(await answer(right, session)).toMatchObject({ isCorrect: false });
    expect((await getTotals(database.db, userId)).xp).toBe(0);
    expect(await getMistakes(database.db, userId)).toHaveLength(1);

    await Promise.all([1, 2, 3].map(() => answer(right)));
    expect(await getTotals(database.db, userId)).toMatchObject({ xp: 10, streakDays: 1, practiceAnswered: 1, practiceCorrect: 1 });
    expect(await getMistakes(database.db, userId)).toEqual([]);
    expect(await getPracticeHistory(database.db, userId)).toHaveLength(4);
  });

  it("keeps one student's session and progress away from another", async () => {
    const owner = await student();
    const other = await student();
    const { right, answer } = await practiceQuestion(owner);
    const session = randomUUID();
    await answer(right, session);
    expect(await answer(right, session, other)).toBeUndefined();
    expect(await getTotals(database.db, other)).toMatchObject({ xp: 0, streakDays: 0 });
    expect(await getPracticeHistory(database.db, other)).toEqual([]);
    expect(await getMistakes(database.db, other)).toEqual([]);
  });

  it("pays a submitted mock once and collects its misses", async () => {
    const userId = await student();
    await grant(userId, 1);
    const { attemptId, lease } = await sit(userId, "paid-a", 10);
    await finishSection(database.db, userId, attemptId, lease, 2);
    expect(await getTotals(database.db, userId)).toMatchObject({ xp: 100, streakDays: 1 });
    expect(await getMistakes(database.db, userId)).toHaveLength(50);
    const earned = (await getAchievements(database.db, userId)).filter((a) => a.progress >= a.target);
    expect(earned.map((a) => a.code)).toEqual(["first-mock"]);
    expect(await getGame(database.db, userId)).toMatchObject({ xp: 100, streakDays: 1, answeredToday: 10 });
  });

  it("gives nothing for a barely answered mock and pays each exam once", async () => {
    const userId = await student();
    await grant(userId, 3);
    await sit(userId, "paid-a", 9);
    expect(await getTotals(database.db, userId)).toMatchObject({ xp: 0, streakDays: 0 });
    expect((await getAchievements(database.db, userId)).filter((a) => a.progress > 0)).toEqual([]);
    await sit(userId, "paid-a", 10);
    await sit(userId, "paid-a", 10);
    expect(await getTotals(database.db, userId)).toMatchObject({ xp: 100, streakDays: 1 });
    expect((await getAchievements(database.db, userId)).find((a) => a.code === "three-mocks")!.progress).toBe(2);
  });

  it("awards a full paper and a personal best from real sittings, and keeps the best once earned", async () => {
    const userId = await student();
    await grant(userId, 3);
    const keys = fixtureKeys();
    const sitAll = async (right: number) => {
      const started = await start(userId, "paid-a");
      if (started.kind !== "ok") throw new Error(started.kind);
      const { attemptId } = started.state;
      let clientSeq = 0;
      for (const [index, size] of [30, 34].entries()) {
        const ops = Array.from({ length: size }, (_, i) => {
          const open = index === 1 && i === 33;
          const key = keys[index]![i]!;
          const chosen = index === 0 && i < right ? key : key === "A" ? "B" : "A";
          return {
            opId: randomUUID(), clientSeq: ++clientSeq, sectionPosition: index + 1, position: i + 1,
            selectedLabel: open ? null : chosen, openText: open ? "An answer." : null, flagged: false, eliminated: [],
          };
        });
        await finishSection(database.db, userId, attemptId, started.lease, index + 1, ops);
      }
    };
    const badges = async () => Object.fromEntries((await getAchievements(database.db, userId)).map((a) => [a.code, a.progress]));
    await sitAll(5);
    expect(await badges()).toMatchObject({ "full-paper": 1, "personal-best": 0 });
    await sitAll(20);
    await sitAll(1);
    // Topic mastery reads the latest sitting only, not the sum of all three.
    const { topics } = await getAnalytics(database.db, userId);
    expect(topics.reduce((sum, t) => sum + t.answered, 0)).toBe(63);
    expect(topics.reduce((sum, t) => sum + Math.round((t.mastery / 100) * t.answered), 0)).toBe(1);
    expect(await badges()).toMatchObject({ "personal-best": 1, "three-mocks": 3 });
    expect(await getTotals(database.db, userId)).toMatchObject({ xp: 100 });
  });

  it("counts streak days in the student's time zone and ends a stale one", async () => {
    const userId = await student();
    const { right, answer } = await practiceQuestion(userId);
    await database.pool.query("insert into profiles (user_id, display_name, timezone) values ($1, 'S', 'Asia/Oral')", [userId]);
    await answer(right);
    const move = (days: number) => database.pool.query(
      `update practice_answers set answered_at = answered_at - make_interval(days => $2)
       where practice_session_id in (select id from practice_sessions where user_id = $1)`, [userId, days]);
    await move(1);
    await answer(right);
    expect(await getTotals(database.db, userId)).toMatchObject({ streakDays: 2, longestStreakDays: 2 });
    await move(5);
    await database.pool.query("update streaks set last_active_date = last_active_date - 5 where user_id = $1", [userId]);
    expect(await getTotals(database.db, userId)).toMatchObject({ streakDays: 0, longestStreakDays: 2 });
  });
});

// Last: it retires the practice fixture the tests above rely on.
describe("practice without demo content", () => {
  it("never offers a mock's questions or keys, before or after the fixtures are retired", async () => {
    const userId = await student();
    const [mockQuestion] = (await database.pool.query(`
      select q.question_version_id as id from exam_question_sets q
      join exam_sections s on s.id = q.exam_section_id join exam_versions v on v.id = s.exam_version_id
      join exam_templates t on t.id = v.template_id where t.code = 'paid-a' and s.position = 1 and q.position = 1`)).rows;
    const ask = () => checkPractice(database.db, userId, {
      sessionId: randomUUID(), setId: "mixed-math", questionId: String(mockQuestion!.id), chosen: "A",
    });
    expect(await ask()).toBeUndefined();

    await database.pool.query("update exam_templates set code = 'practice-demo-v1' where code = 'test-practice-v1'");
    await retireDemoContent(database.db);
    await retireDemoContent(database.db);
    expect(await getPracticeOverview(database.db)).toEqual({ topics: [], mixed: [] });
    expect(await getPracticeSet(database.db, "mixed-math")).toBeUndefined();
    expect(await ask()).toBeUndefined();
  });
});
