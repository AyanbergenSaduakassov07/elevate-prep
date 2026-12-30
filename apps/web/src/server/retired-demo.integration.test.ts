import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import { importMock, retireDemoContent } from "@elevate/database";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedPractice } from "../../../../packages/database/test/seed-fixtures.ts";
import { createTestDatabase, fixtureKeys, fixtureMock } from "../../test/support";
import { finishSection, saveExamAnswers, startExam } from "./exam";
import { checkPractice, getPracticeSet } from "./practice";
import { getAchievements, getMistakes, getPracticeHistory, getTotals } from "./progress";
import { getAnalytics, getAttempts, getMocks } from "./results";

let database: Awaited<ReturnType<typeof createTestDatabase>>;

beforeAll(async () => {
  database = await createTestDatabase();
  const parsed = parseContent(fixtureMock(), fileURLToPath(new URL(".", import.meta.url)));
  if (!parsed.ok) throw new Error("invalid fixture");
  await importMock(database.db, parsed.content, { isFree: true });
  await seedPractice(database.db);
}, 60_000);
afterAll(() => database?.drop());

async function student() {
  const id = randomUUID();
  await database.pool.query('insert into "user" (id, name, email, email_verified) values ($1, $2, $3, true)', [id, "Student", `${id}@example.test`]);
  return { id };
}

/** A submitted mock with right answers, plus one right and one wrong practice answer. */
async function study(userId: string) {
  const started = await startExam(database.db, userId, "fixture-mock");
  if (started.kind !== "ok" || started.state.phase !== "question") throw new Error("not started");
  const { attemptId } = started.state;
  await saveExamAnswers(database.db, userId, attemptId, started.lease, fixtureKeys()[0]!.slice(0, 12).map((key, i) => ({
    opId: randomUUID(), clientSeq: i + 1, sectionPosition: 1, position: i + 1, selectedLabel: key, openText: null, flagged: false, eliminated: [],
  })));
  await finishSection(database.db, userId, attemptId, started.lease, 1);
  await finishSection(database.db, userId, attemptId, started.lease, 2);
  const set = (await getPracticeSet(database.db, "mixed-math"))!;
  const sessionId = randomUUID();
  for (const question of set.questions.slice(0, 2)) {
    await checkPractice(database.db, userId, { sessionId, setId: "mixed-math", questionId: question.id, chosen: "A" });
  }
}

const visible = async (userId: string) => ({
  attempts: (await getAttempts(database.db, userId)).length,
  history: (await getPracticeHistory(database.db, userId)).length,
  mistakes: (await getMistakes(database.db, userId)).length,
  topics: (await getAnalytics(database.db, userId)).topics.length,
  earned: (await getAchievements(database.db, userId)).filter((a) => a.progress > 0).length,
  ...await getTotals(database.db, userId),
});

describe("retired demo content", () => {
  it("disappears from an existing account before db:seed has run", async () => {
    const { id } = await student();
    await study(id);
    const before = await visible(id);
    for (const key of ["attempts", "history", "mistakes", "topics", "earned", "xp", "practiceAnswered"] as const) {
      expect([key, before[key] > 0]).toEqual([key, true]);
    }
    await database.pool.query("update exam_templates set code = 'fictional-fixture-v1' where code = 'fixture-mock'");
    await database.pool.query("update exam_templates set code = 'practice-demo-v1' where code = 'test-practice-v1'");
    expect(await visible(id)).toMatchObject({ attempts: 0, history: 0, mistakes: 0, topics: 0, xp: 0, practiceAnswered: 0 });
    expect(await getMocks(database.db, id)).toEqual([]);
    expect(await getPracticeSet(database.db, "mixed-math")).toBeUndefined();

    // The stored streak is recounted by db:seed.
    await retireDemoContent(database.db);
    expect(await visible(id)).toMatchObject({ earned: 0, streakDays: 0, longestStreakDays: 0 });
  });
});
