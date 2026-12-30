/** Server functions: the only route from a screen to the services. Each one authenticates first. */
import { getDb } from "@elevate/database";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { notFound, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { EXAM_DATES } from "./exam-date";
import { TIME_ZONES } from "../features/account/data";
import { getAuth } from "../server/auth";
import * as exam from "../server/exam";
import * as payments from "../server/payments";
import * as practice from "../server/practice";
import * as profile from "../server/profile";
import * as progress from "../server/progress";
import * as results from "../server/results";
import { requireUser } from "../server/session";

const found = <T>(value: T | undefined): T => {
  if (value === undefined) throw notFound();
  return value;
};

const label = z.string().regex(/^[A-E]$/);
const position = z.number().int().min(1).max(500);
const op = z.strictObject({
  opId: z.uuid(), clientSeq: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER), sectionPosition: position, position,
  selectedLabel: label.nullable(), openText: z.string().max(20_000).nullable(), flagged: z.boolean(), eliminated: z.array(label).max(5),
});
const id = z.string().min(1).max(100);
const attempt = z.object({ attemptId: id });
const lease = attempt.extend({ leaseToken: z.string().min(1).max(100), leaseEpoch: z.number().int().min(1) });
const ops = z.array(op).max(100);

export const guard = createServerFn({ method: "GET" })
  .validator(z.object({ level: z.enum(["student", "staff", "admin"]), dated: z.boolean() }))
  .handler(async ({ data }) => {
    const user = await requireUser(data.level);
    // Staff accounts are not candidates, so they are never asked for a date.
    if (data.dated && user.role === "student" && !(await profile.getProfile(getDb(), user.id)).examDate) throw redirect({ to: "/onboarding" });
  });

export const getMe = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  return { name: user.name, email: user.email };
});

export const getSettings = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  return { fullName: user.name, email: user.email, ...await profile.getProfile(getDb(), user.id) };
});

export const storeProfile = createServerFn({ method: "POST" })
  .validator(z.object({ displayName: z.string().trim().min(1).max(100), timeZone: z.enum(TIME_ZONES) }))
  .handler(async ({ data }) => profile.saveProfile(getDb(), (await requireUser()).id, data));

export const storeExamDate = createServerFn({ method: "POST" })
  .validator(z.enum(EXAM_DATES))
  .handler(async ({ data }) => profile.saveExamDate(getDb(), await requireUser(), data));

export const removeAccount = createServerFn({ method: "POST" })
  .validator(z.strictObject({ password: z.string().min(1).max(200) }))
  .handler(async ({ data }) => profile.deleteAccount(getAuth(), getDb(), getRequestHeaders(), data.password));

export const startExam = createServerFn({ method: "POST" })
  .validator(z.object({ mockId: id, confirmSpend: z.boolean().optional() }))
  .handler(async ({ data }) => exam.startExam(getDb(), (await requireUser()).id, data.mockId, data.confirmSpend));

export const restartExam = createServerFn({ method: "POST" })
  .validator(attempt.extend({ confirmSpend: z.boolean().optional() }))
  .handler(async ({ data }) => exam.restartExam(getDb(), (await requireUser()).id, data.attemptId, data.confirmSpend));

export const getExamState = createServerFn({ method: "POST" })
  .validator(attempt)
  .handler(async ({ data }) => found(await exam.getExamState(getDb(), (await requireUser()).id, data.attemptId)));

export const saveExamAnswers = createServerFn({ method: "POST" })
  .validator(lease.extend({ ops }))
  .handler(async ({ data }) => found(await exam.saveExamAnswers(getDb(), (await requireUser()).id, data.attemptId, data, data.ops)));

export const finishExamSection = createServerFn({ method: "POST" })
  .validator(lease.extend({ position, ops }))
  .handler(async ({ data }) =>
    found(await exam.finishSection(getDb(), (await requireUser()).id, data.attemptId, data, data.position, data.ops)));

export const getMocks = createServerFn({ method: "GET" }).handler(async () => results.getMocks(getDb(), (await requireUser()).id));

export const getMock = createServerFn({ method: "GET" })
  .validator(id)
  .handler(async ({ data }) => (await results.getMocks(getDb(), (await requireUser()).id)).find((m) => m.id === data) ?? null);

export const getAttempts = createServerFn({ method: "GET" }).handler(async () => results.getAttempts(getDb(), (await requireUser()).id));

export const getReview = createServerFn({ method: "GET" })
  .validator(id)
  .handler(async ({ data }) => results.getReview(getDb(), (await requireUser()).id, data));

export const getAnalytics = createServerFn({ method: "GET" }).handler(async () => results.getAnalytics(getDb(), (await requireUser()).id));

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  const db = getDb();
  const { attempts, topics } = await results.getAnalytics(db, user.id);
  return {
    firstName: user.name.split(" ")[0] ?? user.name, attempts, topics,
    mocks: await results.getMocks(db, user.id), totals: await progress.getTotals(db, user.id),
    examDate: (await profile.getProfile(db, user.id)).examDate,
    game: await progress.getGame(db, user.id), skills: await results.getSkillMap(db, topics),
  };
});

export const getHistory = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireUser();
  const db = getDb();
  return {
    log: await results.getAttemptLog(db, user.id), mocks: await results.getMocks(db, user.id),
    practice: await progress.getPracticeHistory(db, user.id),
  };
});

export const getAchievements = createServerFn({ method: "GET" })
  .handler(async () => progress.getAchievements(getDb(), (await requireUser()).id));

export const getGame = createServerFn({ method: "GET" })
  .handler(async () => progress.getGame(getDb(), (await requireUser()).id));

export const getMistakes = createServerFn({ method: "GET" })
  .handler(async () => progress.getMistakes(getDb(), (await requireUser()).id));

export const getPracticeOverview = createServerFn({ method: "GET" }).handler(async () => {
  await requireUser();
  return practice.getPracticeOverview(getDb());
});

export const getPracticeSet = createServerFn({ method: "GET" })
  .validator(id)
  .handler(async ({ data }) => {
    await requireUser();
    return await practice.getPracticeSet(getDb(), data) ?? null;
  });

export const checkPractice = createServerFn({ method: "POST" })
  .validator(z.object({ sessionId: z.uuid(), setId: id, questionId: z.uuid(), chosen: label }))
  .handler(async ({ data }) => found(await practice.checkPractice(getDb(), (await requireUser()).id, data)));

/** Public: the price list. */
export const getPlans = createServerFn({ method: "GET" }).handler(async () => payments.getPlans(getDb()));

export const getCheckout = createServerFn({ method: "GET" }).handler(async () => {
  return payments.getCheckout(getDb(), (await requireUser()).id);
});

export const getPayment = createServerFn({ method: "GET" })
  .validator(z.uuid())
  .handler(async ({ data }) => await payments.getPayment(getDb(), (await requireUser()).id, data) ?? null);

export const getPurchases = createServerFn({ method: "GET" })
  .handler(async () => payments.getPurchases(getDb(), (await requireUser()).id));

export const createCheckout = createServerFn({ method: "POST" })
  .validator(z.strictObject({ sku: id, idempotencyKey: z.uuid() }))
  .handler(async ({ data }) => found(await payments.createCheckout(getDb(), (await requireUser()).id, data.sku, data.idempotencyKey)));

export const confirmMockPayment = createServerFn({ method: "POST" })
  .validator(z.strictObject({ orderId: z.uuid(), outcome: z.enum(["paid", "failed"]) }))
  .handler(async ({ data }) => found(await payments.confirmMockPayment(getDb(), (await requireUser()).id, data.orderId, data.outcome)));
