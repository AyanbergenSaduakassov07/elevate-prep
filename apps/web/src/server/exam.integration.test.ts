import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import { importMock, schema } from "@elevate/database";
import { seedDemoExam } from "../../../../packages/database/test/seed-fixtures.ts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase, fixtureKeys, fixtureMock } from "../../test/support";
import type { AnswerOp, ExamState, Lease } from "../data/types";
import { finishSection, getExamState, restartExam, saveExamAnswers, startExam } from "./exam";
import { getProfile, saveProfile } from "./profile";
import { getTotals } from "./progress";
import { getAnalytics, getAttemptLog, getAttempts, getMocks, getReview } from "./results";

let database: Awaited<ReturnType<typeof createTestDatabase>>;

const content = (version = 1, edit: (mock: ReturnType<typeof fixtureMock>) => void = () => {}) => {
  const mock = fixtureMock(version);
  edit(mock);
  const parsed = parseContent(mock, fileURLToPath(new URL(".", import.meta.url)));
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors.slice(0, 3)));
  return parsed.content;
};

beforeAll(async () => {
  database = await createTestDatabase();
  await importMock(database.db, content(), { isFree: true });
}, 60_000);
afterAll(() => database?.drop());

async function student(name: string) {
  const [row] = await database.db.insert(schema.user).values({ name, email: `${name}@example.test` }).returning();
  return row!.id;
}

type Question = Extract<ExamState, { phase: "question" }>;
function question(state: ExamState | { phase: "lease" } | undefined): Question {
  if (state?.phase !== "question") throw new Error(`expected a running section, got ${state?.phase}`);
  return state;
}

async function begin(userId: string) {
  const result = await startExam(database.db, userId, "fixture-mock");
  if (result.kind !== "ok") throw new Error(result.kind);
  return { lease: result.lease, state: question(result.state), attemptId: result.state.attemptId };
}

let seq = 0;
const op = (sectionPosition: number, position: number, patch: Partial<AnswerOp> = {}): AnswerOp => ({
  opId: randomUUID(), clientSeq: ++seq, sectionPosition, position,
  selectedLabel: "A", openText: null, flagged: false, eliminated: [], ...patch,
});

/** Moves the running section's clock into the past. */
const expire = (attemptId: string, secondsAgo = 1) => database.pool.query(
  `update attempt_sections set started_at = clock_timestamp() - interval '3 hours',
     deadline_at = clock_timestamp() - make_interval(secs => $2)
   where attempt_id = $1 and completed_at is null`, [attemptId, secondsAgo]);

describe("catalog and profile", () => {
  it("lists every published mock", async () => {
    await seedDemoExam(database.db);
    const mocks = await getMocks(database.db, await student("catalog"));
    expect(mocks.map((m) => m.id).toSorted()).toEqual(["fixture-mock", "test-exam-v1"]);
  });

  it("stores the preferred name and time zone", async () => {
    const userId = await student("profile");
    expect(await getProfile(database.db, userId)).toEqual({ timeZone: "Asia/Almaty", examDate: null });
    await saveProfile(database.db, userId, { displayName: "Dana", timeZone: "Asia/Oral" });
    await saveProfile(database.db, userId, { displayName: "Dana", timeZone: "Asia/Aqtau" });
    expect(await getProfile(database.db, userId)).toEqual({ timeZone: "Asia/Aqtau", examDate: null });
  });
});

describe("import", () => {
  it("is repeatable and refuses changed content under the same version", async () => {
    expect((await importMock(database.db, content(), { isFree: true })).created).toBe(false);
    await expect(importMock(database.db, content(1, (m) => { m.questions[0]!.stem = "Changed"; }), { isFree: true })).rejects.toThrow(/raise mock.version/);
  });
  it("lists the imported mock as free", async () => {
    const mock = (await getMocks(database.db, await student("lister"))).find((m) => m.id === "fixture-mock");
    expect(mock).toMatchObject({ id: "fixture-mock", access: "free", status: "not_started", openAttempt: false });
    expect(mock!.sections.map((s) => s.questions)).toEqual([30, 34]);
  });
});

describe("attempt", () => {
  it("sends only the current section, without keys or explanations", async () => {
    const { state } = await begin(await student("payload"));
    expect(state.questions).toHaveLength(30);
    const wire = JSON.stringify(state);
    expect(wire).not.toMatch(/"(correct|correctLabel|isCorrect|explanation|answer)":/);
    for (const q of fixtureMock().questions) expect(wire).not.toContain(q.explanation);
    expect(state.deadlineAt - state.serverNow).toBeLessThanOrEqual(3_600_000);
  });

  it("hides another student's attempt from every read and write", async () => {
    const owner = await student("owner");
    const other = await student("intruder");
    const { attemptId, lease } = await begin(owner);
    await saveExamAnswers(database.db, owner, attemptId, lease, [op(1, 1, { selectedLabel: "B" })]);

    expect(await getExamState(database.db, other, attemptId)).toBeUndefined();
    expect(await saveExamAnswers(database.db, other, attemptId, lease, [op(1, 1, { selectedLabel: "C" })])).toBeUndefined();
    expect(await finishSection(database.db, other, attemptId, lease, 1)).toBeUndefined();
    expect(await getReview(database.db, other, attemptId)).toBeNull();
    expect(await getAttempts(database.db, other)).toEqual([]);
    // Starting the same mock gives the intruder their own attempt.
    expect((await begin(other)).attemptId).not.toBe(attemptId);

    const state = question(await getExamState(database.db, owner, attemptId));
    expect(state.section.position).toBe(1);
    expect(state.answers).toMatchObject([{ position: 1, selectedLabel: "B" }]);
  });

  it("treats a malformed id as not found", async () => {
    expect(await getExamState(database.db, await student("malformed"), "1 or 1=1")).toBeUndefined();
  });

  it("gives the newest tab the only lease", async () => {
    const userId = await student("tabs");
    const first = await begin(userId);
    const second = await begin(userId);
    expect(second.attemptId).toBe(first.attemptId);
    const write = (lease: Lease, label: string) =>
      saveExamAnswers(database.db, userId, first.attemptId, lease, [op(1, 2, { selectedLabel: label })]);
    expect(await write(first.lease, "B")).toEqual({ ok: false, error: "lease" });
    expect(await finishSection(database.db, userId, first.attemptId, first.lease, 1)).toMatchObject({ phase: "lease" });
    expect(await write(second.lease, "C")).toMatchObject({ ok: true, refresh: false });
    expect(question(await getExamState(database.db, userId, first.attemptId)).answers).toMatchObject([{ selectedLabel: "C" }]);
  });

  it("scores once on submit, never scores the open question and reveals keys only afterwards", async () => {
    const userId = await student("submitter");
    const { attemptId, lease } = await begin(userId);
    const [math, ct] = fixtureKeys() as [string[], string[]];
    expect(await getReview(database.db, userId, attemptId)).toBeNull();

    const second = question(await finishSection(database.db, userId, attemptId, lease, 1,
      [op(1, 1, { selectedLabel: math[0]! }), op(1, 2, { selectedLabel: math[1]! })]));
    expect(second.section.position).toBe(2);
    expect(second.questions).toHaveLength(34);
    // Repeating the finished section changes nothing.
    expect(question(await finishSection(database.db, userId, attemptId, lease, 1)).section.position).toBe(2);

    const finals = [op(2, 1, { selectedLabel: ct[0]! }), op(2, 34, { selectedLabel: null, openText: "My essay" })];
    const submits = await Promise.all([1, 2].map(() => finishSection(database.db, userId, attemptId, lease, 2, finals)));
    expect(submits.map((s) => s?.phase)).toEqual(["submitted", "submitted"]);

    const attempts = await getAttempts(database.db, userId);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ mathCorrect: 2, mathTotal: 30, ctCorrect: 1, ctTotal: 33 });

    const review = (await getReview(database.db, userId, attemptId))!;
    expect(review.items).toHaveLength(64);
    expect(review.items[0]!.question.correct).toBe(math[0]);
    const open = review.items.at(-1)!;
    expect(open).toMatchObject({ chosen: "My essay", question: { kind: "OPEN", correct: "" } });
    expect(open.question.explanation).not.toBe("");
    const { topics } = await getAnalytics(database.db, userId);
    // Only 4 answers: too few to count towards mastery.
    expect(topics.reduce((sum, t) => sum + t.answered, 0)).toBe(0);

    expect(await saveExamAnswers(database.db, userId, attemptId, lease, [op(2, 1)])).toMatchObject({ ok: true, refresh: true });
    expect((await getReview(database.db, userId, attemptId))!.items[30]!.chosen).toBe(ct[0]);
  });

  it("closes sections by the server clock and ignores answers that arrive late", async () => {
    const userId = await student("late");
    const { attemptId, lease } = await begin(userId);
    await expire(attemptId);
    expect(question(await getExamState(database.db, userId, attemptId)).section.position).toBe(2);
    await expire(attemptId);
    expect(await saveExamAnswers(database.db, userId, attemptId, lease, [op(2, 1)])).toMatchObject({ ok: true, refresh: true });
    expect(await getExamState(database.db, userId, attemptId)).toMatchObject({ phase: "submitted" });
    expect(await getAttempts(database.db, userId)).toMatchObject([{ mathCorrect: 0, ctCorrect: 0 }]);
  });

  it("times the next section from the expired deadline, not from when the candidate came back", async () => {
    const userId = await student("away");
    const { attemptId } = await begin(userId);
    await expire(attemptId, 600);
    const second = question(await getExamState(database.db, userId, attemptId));
    const { rows } = await database.pool.query(
      "select position, started_at, deadline_at from attempt_sections where attempt_id = $1 order by position", [attemptId]);
    expect(rows[1].started_at).toEqual(rows[0].deadline_at);
    expect(second.deadlineAt - second.serverNow).toBeLessThanOrEqual(3_000_000);
  });

  it("submits in one step when every section's time passed while away", async () => {
    const userId = await student("gone");
    const { attemptId } = await begin(userId);
    await expire(attemptId, 4000);
    expect(await getExamState(database.db, userId, attemptId)).toMatchObject({ phase: "submitted" });
  });

  it("keeps a running attempt on its version when a new one is imported", async () => {
    const userId = await student("versions");
    const { attemptId } = await begin(userId);
    const next = content(2, (m) => { m.questions[0]!.stem = "Changed in version two"; });
    expect((await importMock(database.db, next, { isFree: true })).created).toBe(true);
    const resumed = await begin(userId);
    expect(resumed.attemptId).toBe(attemptId);
    expect(resumed.state.questions[0]!.stem).not.toBe("Changed in version two");
    expect((await begin(await student("newcomer"))).state.questions[0]!.stem).toBe("Changed in version two");
  });

  it("restarts once however often asked, keeping the discarded attempt", async () => {
    const userId = await student("restart");
    const first = await begin(userId);
    await saveExamAnswers(database.db, userId, first.attemptId, first.lease, [op(1, 1)]);
    expect(await restartExam(database.db, await student("meddler"), first.attemptId)).toEqual({ kind: "not_found" });
    const replies = await Promise.all([1, 2].map(() => restartExam(database.db, userId, first.attemptId)));
    expect(replies.map((r) => r.kind).toSorted()).toEqual(["not_open", "ok"]);
    const log = await getAttemptLog(database.db, userId);
    expect(log.map((a) => a.status).toSorted()).toEqual(["Discarded on restart", "Unfinished"]);
    const second = await begin(userId);
    expect(second.attemptId).not.toBe(first.attemptId);
    expect(second.state.answers).toEqual([]);
    expect((await getExamState(database.db, userId, first.attemptId))?.phase).toBe("closed");
    expect(await getAttempts(database.db, userId)).toEqual([]);
  });

  it("scores a timed-out attempt instead of discarding it, and pays retake XP only once", async () => {
    const userId = await student("retaker");
    const sit = async () => {
      const { attemptId, lease } = await begin(userId);
      for (const section of [1, 2]) {
        await finishSection(database.db, userId, attemptId, lease, section,
          Array.from({ length: 12 }, (_, i) => op(section, i + 1)));
      }
    };
    await sit();
    const { xp } = await getTotals(database.db, userId);
    expect(xp).toBeGreaterThan(0);
    await sit();
    expect((await getTotals(database.db, userId)).xp).toBe(xp);

    const late = await begin(userId);
    await expire(late.attemptId, 10_000);
    expect(await restartExam(database.db, userId, late.attemptId)).toEqual({ kind: "not_open" });
    expect((await getAttemptLog(database.db, userId)).map((a) => a.status)).toEqual(["Finished", "Finished", "Finished"]);
  });

  it("waits out a configured break", async () => {
    const userId = await student("breaker");
    const { attemptId, lease } = await begin(userId);
    // Published versions are immutable, so the test bypasses the trigger to configure a break.
    const client = await database.pool.connect();
    await client.query("set session_replication_role = replica");
    await client.query("update exam_sections set break_after_seconds = 600 where position = 1");
    await client.query("set session_replication_role = origin");
    client.release();
    await expire(attemptId, 100);
    const paused = await finishSection(database.db, userId, attemptId, lease, 1);
    expect(paused).toMatchObject({ phase: "break", nextSection: "Critical Thinking" });
    // The break counts from the expired deadline, 100 s ago.
    if (paused?.phase === "break") expect(paused.breakEndsAt - paused.serverNow).toBeLessThanOrEqual(500_000);
    await database.pool.query("update attempts set break_ends_at = clock_timestamp() - interval '1 second' where id = $1", [attemptId]);
    expect(question(await getExamState(database.db, userId, attemptId)).section.position).toBe(2);
  });

  it("refuses a mock that is not free", async () => {
    await database.pool.query("update exam_templates set is_free = false");
    expect(await startExam(database.db, await student("unpaid"), "fixture-mock")).toEqual({ kind: "locked" });
    expect((await startExam(database.db, await student("lost"), "nope")).kind).toBe("not_found");
  });
});
