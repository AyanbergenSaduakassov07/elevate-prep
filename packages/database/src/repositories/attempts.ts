import { timingSafeEqual } from "node:crypto";
import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import type { Database } from "../client.ts";
import { examQuestionSets, examSections, examTemplates, examVersions, questionOptions, questionVersions } from "../schema/content.ts";
import { attemptAnswers, attemptEvents, attempts, attemptSections, results } from "../schema/exam.ts";
import { user } from "../schema/identity.ts";
import { entitlements } from "../schema/payments.ts";
import { outboxJobs } from "../schema/outbox.ts";
import {
  getExamAnswerKeys, getExamQuestions, getExamSnapshot, type DatabaseReader, type DatabaseTransaction,
  type ExamAnswerKey, type ExamQuestion, type ExamVersion,
} from "./content.ts";
import { awardXp, listCountedMocks, refreshStreak, XP } from "./learning.ts";
import { consumeExamCredit, hasExamCredit } from "./payments.ts";

export type Attempt = typeof attempts.$inferSelect;
export type AttemptSection = typeof attemptSections.$inferSelect;
export type AttemptAnswer = typeof attemptAnswers.$inferSelect;
export type AttemptEvent = typeof attemptEvents.$inferSelect;
export type Result = typeof results.$inferSelect;
export type ResultInput = Omit<typeof results.$inferInsert, "attemptId" | "computedAt">;
export type CompletionReason = NonNullable<Attempt["submitReason"]>;

const owner = (userId: string, attemptId: string) => and(eq(attempts.userId, userId), eq(attempts.id, attemptId));
const belongsTo = (db: DatabaseReader, userId: string, attemptId: string) =>
  db.select({ id: attempts.id }).from(attempts).where(owner(userId, attemptId));

export async function getAttempt(db: DatabaseReader, userId: string, attemptId: string): Promise<Attempt | undefined> {
  const [attempt] = await db.select().from(attempts).where(owner(userId, attemptId));
  return attempt;
}

export function listAttempts(db: DatabaseReader, userId: string): Promise<Attempt[]> {
  return db.select().from(attempts).where(eq(attempts.userId, userId)).orderBy(desc(attempts.startedAt), desc(attempts.id));
}

export async function getAttemptExamVersion(
  db: DatabaseReader, userId: string, attemptId: string,
): Promise<ExamVersion | undefined> {
  const attempt = await getAttempt(db, userId, attemptId);
  return attempt && getExamSnapshot(db, attempt.examVersionId);
}

export async function getAttemptQuestions(
  db: DatabaseReader, userId: string, attemptId: string,
): Promise<ExamQuestion[] | undefined> {
  const attempt = await getAttempt(db, userId, attemptId);
  return attempt && getExamQuestions(db, attempt.examVersionId);
}

export async function getAttemptAnswerKeys(
  db: DatabaseReader, userId: string, attemptId: string,
): Promise<ExamAnswerKey[] | undefined> {
  const attempt = await getAttempt(db, userId, attemptId);
  return attempt && getExamAnswerKeys(db, attempt.examVersionId);
}

export async function getAttemptSections(
  db: DatabaseReader, userId: string, attemptId: string,
): Promise<AttemptSection[] | undefined> {
  if (!await getAttempt(db, userId, attemptId)) return undefined;
  return db.select().from(attemptSections).where(inArray(attemptSections.attemptId, belongsTo(db, userId, attemptId)))
    .orderBy(asc(attemptSections.position));
}

export async function getAttemptAnswers(
  db: DatabaseReader, userId: string, attemptId: string,
): Promise<AttemptAnswer[] | undefined> {
  if (!await getAttempt(db, userId, attemptId)) return undefined;
  return db.select().from(attemptAnswers).where(inArray(attemptAnswers.attemptId, belongsTo(db, userId, attemptId)))
    .orderBy(asc(attemptAnswers.sectionPosition), asc(attemptAnswers.questionPosition));
}

export async function getAttemptEvent(
  db: DatabaseReader, userId: string, attemptId: string, opId: string,
): Promise<AttemptEvent | undefined> {
  const [event] = await db.select().from(attemptEvents)
    .where(and(inArray(attemptEvents.attemptId, belongsTo(db, userId, attemptId)), eq(attemptEvents.opId, opId)));
  return event;
}

export async function getResult(db: DatabaseReader, userId: string, attemptId: string): Promise<Result | undefined> {
  const [result] = await db.select().from(results).where(inArray(results.attemptId, belongsTo(db, userId, attemptId)));
  return result;
}

export async function getDatabaseTime(db: DatabaseReader): Promise<Date> {
  // Raw execute returns timestamptz unparsed, so ask for epoch milliseconds instead.
  const response = await db.execute<{ ms: string }>(sql`select extract(epoch from clock_timestamp()) * 1000 as ms`);
  return new Date(Number(response.rows[0]!.ms));
}

export interface StartAttemptInput {
  examVersionId: string;
  leaseTokenHash?: Buffer;
}

export type StartAttemptResult =
  | { kind: "started"; attempt: Attempt; section: AttemptSection }
  | { kind: "already_open"; attempt: Attempt }
  | { kind: "unavailable" | "entitlement_unavailable" };

/** A mock that is not free costs one credit, spent in the same transaction that creates the attempt. */
export async function startAttempt(db: Database, userId: string, input: StartAttemptInput): Promise<StartAttemptResult> {
  return db.transaction(async (tx) => {
    const [account] = await tx.select({ id: user.id }).from(user).where(and(eq(user.id, userId), eq(user.banned, false))).for("no key update");
    if (!account) return { kind: "unavailable" };
    const [existing] = await tx.select().from(attempts).where(and(
      eq(attempts.userId, userId), eq(attempts.examVersionId, input.examVersionId),
      inArray(attempts.status, ["in_progress", "section_break", "suspended"]),
    ));
    if (existing) return { kind: "already_open", attempt: existing };
    const [version] = await tx.select().from(examVersions)
      .where(and(eq(examVersions.id, input.examVersionId), eq(examVersions.status, "published"))).for("share");
    if (!version) return { kind: "unavailable" };
    const [template] = await tx.select({ isFree: examTemplates.isFree }).from(examTemplates)
      .where(eq(examTemplates.id, version.templateId));
    const entitlementId = template!.isFree ? undefined : await consumeExamCredit(tx, userId, version.templateId);
    if (!template!.isFree && !entitlementId) return { kind: "entitlement_unavailable" };
    return { kind: "started", ...await createAttempt(tx, userId, version.id, entitlementId, input.leaseTokenHash) };
  });
}

async function createAttempt(
  tx: DatabaseTransaction, userId: string, examVersionId: string, entitlementId?: string | null, leaseTokenHash?: Buffer,
) {
  const [attempt] = await tx.insert(attempts).values({
    userId, examVersionId, entitlementId,
    status: "in_progress", currentSection: 1, leaseEpoch: leaseTokenHash ? 1 : 0,
    leaseTokenHash, startedAt: sql`statement_timestamp()`,
  }).returning();
  const section = await openSection(tx, userId, attempt!.id, 1, attempt!.startedAt);
  if (!section) throw new Error("Published exam has no first section");
  return { attempt: attempt!, section };
}

export type RestartAttemptResult = "restarted" | "not_open" | "unavailable" | "entitlement_unavailable" | "confirm";

/**
 * Closes a running attempt (kept, never deleted) and opens a fresh one in the same transaction. The new attempt
 * rides on the old one's entitlement, so a restart never costs a second purchase; if that one is gone, another
 * credit is spent only with `confirmSpend`. Naming the attempt being replaced makes a repeated request harmless.
 */
export async function restartAttempt(
  db: Database, userId: string, attemptId: string, examVersionId: string, confirmSpend = false,
): Promise<RestartAttemptResult> {
  return db.transaction(async (tx) => {
    // Attempt before user: the lock order finalize takes.
    const [old] = await tx.select().from(attempts).where(owner(userId, attemptId)).for("update");
    if (!old) return "unavailable";
    // A suspended attempt is held by an admin and cannot be restarted out of.
    if (old.status !== "in_progress" && old.status !== "section_break") return "not_open";
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");
    const [version] = await tx.select({ isFree: examTemplates.isFree, templateId: examVersions.templateId })
      .from(examVersions).innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
      .where(and(eq(examVersions.id, examVersionId), eq(examVersions.status, "published"))).for("share");
    if (!version) return "unavailable";
    let entitlementId: string | undefined;
    if (!version.isFree) {
      // Its credit is already spent, so only revocation and expiry matter.
      const [kept] = old.entitlementId ? await tx.select({ id: entitlements.id }).from(entitlements).where(and(
        eq(entitlements.id, old.entitlementId), isNull(entitlements.revokedAt),
        or(isNull(entitlements.validUntil), gt(entitlements.validUntil, sql`clock_timestamp()`)),
      )) : [];
      if (!kept && !confirmSpend) {
        return await hasExamCredit(tx, userId, version.templateId) ? "confirm" : "entitlement_unavailable";
      }
      entitlementId = kept?.id ?? await consumeExamCredit(tx, userId, version.templateId);
      if (!entitlementId) return "entitlement_unavailable";
    }
    await tx.update(attemptSections).set({ completedAt: sql`clock_timestamp()`, completedReason: "candidate" })
      .where(and(eq(attemptSections.attemptId, attemptId), isNull(attemptSections.completedAt)));
    await tx.update(attempts).set({
      status: "invalidated", invalidatedAt: sql`clock_timestamp()`, invalidatedReason: "restarted",
      updatedAt: sql`clock_timestamp()`,
    }).where(owner(userId, attemptId));
    await createAttempt(tx, userId, examVersionId, entitlementId);
    return "restarted";
  });
}

export interface SaveAnswerInput {
  opId: string;
  leaseEpoch: number;
  leaseTokenHash: Buffer;
  clientSeq: bigint;
  sectionPosition: number;
  questionPosition: number;
  selectedLabel: string | null;
  openText: string | null;
  flagged: boolean;
  eliminated: string[];
}

export type SaveAnswerResult = { outcome: AttemptEvent["outcome"] | "invalid_answer"; replayed: boolean };
type AttemptStatePatch = Partial<Pick<Attempt, "currentSection" | "breakEndsAt" |
  "invalidatedAt" | "invalidatedReason" | "pausedAt" | "timeExtensionSeconds">> & {
    status?: Exclude<Attempt["status"], "submitted">;
  };

export interface OwnedAttemptWriter {
  attempt: Attempt;
  saveAnswer(input: SaveAnswerInput): Promise<SaveAnswerResult>;
  attachLease(tokenHash: Buffer): Promise<Attempt | undefined>;
  updateState(patch: AttemptStatePatch): Promise<Attempt | undefined>;
  completeSection(position: number, reason: CompletionReason): Promise<AttemptSection | undefined>;
  /** Without `startedAt` the section starts now, or at the end of a scheduled break. */
  openSection(position: number, startedAt?: Date): Promise<AttemptSection | undefined>;
  getExamVersion(): Promise<ExamVersion | undefined>;
  getSections(): Promise<AttemptSection[] | undefined>;
  getAnswers(): Promise<AttemptAnswer[] | undefined>;
  getAnswerKeys(): Promise<ExamAnswerKey[] | undefined>;
  getEvent(opId: string): Promise<AttemptEvent | undefined>;
  now(): Promise<Date>;
  finalize(reason: CompletionReason, score: ResultInput): Promise<Result | undefined>;
}

/** Locks the owned attempt before invoking a server-side operation. Keep the operation inside the callback. */
export function withOwnedAttempt<T>(
  db: Database, userId: string, attemptId: string, operation: (writer: OwnedAttemptWriter) => Promise<T> | T,
): Promise<T | undefined> {
  return db.transaction(async (tx) => {
    const ownedAttempt = owner(userId, attemptId);
    const [attempt] = await tx.select().from(attempts).where(ownedAttempt).for("update");
    if (!attempt) return undefined;
    const mutable = and(ownedAttempt, inArray(attempts.status, ["in_progress", "section_break", "suspended"]));
    let pending: Promise<unknown> = Promise.resolve();
    let closed = false;
    // A row lock serializes transactions. The queue serializes calls sharing this transaction.
    const run = <R>(work: () => Promise<R>): Promise<R> => {
      if (closed) throw new Error("The owned attempt operation has ended");
      const next = pending.then(work);
      pending = next;
      void next.catch(() => undefined);
      return next;
    };

    try {
      return await operation({
        attempt,
        saveAnswer: (input) => run(() => saveAnswer(tx, userId, attemptId, input)),
        attachLease: (leaseTokenHash) => run(async () => (await tx.update(attempts).set({
          leaseTokenHash, leaseEpoch: sql`${attempts.leaseEpoch} + 1`, updatedAt: sql`clock_timestamp()`,
        }).where(mutable).returning())[0]),
        updateState: (patch) => run(async () => (await tx.update(attempts).set({
          ...patch, updatedAt: sql`clock_timestamp()`,
        }).where(mutable).returning())[0]),
        completeSection: (position, reason) => run(() => completeSection(tx, userId, attemptId, position, reason)),
        openSection: (position, startedAt) => run(() => openSection(tx, userId, attemptId, position, startedAt)),
        getExamVersion: () => run(() => getAttemptExamVersion(tx, userId, attemptId)),
        getSections: () => run(() => getAttemptSections(tx, userId, attemptId)),
        getAnswers: () => run(() => getAttemptAnswers(tx, userId, attemptId)),
        getAnswerKeys: () => run(() => getAttemptAnswerKeys(tx, userId, attemptId)),
        getEvent: (opId) => run(() => getAttemptEvent(tx, userId, attemptId, opId)),
        now: () => run(() => getDatabaseTime(tx)),
        finalize: (reason, score) => run(() => finalize(tx, userId, attemptId, reason, score)),
      });
    } finally {
      closed = true;
      await pending;
    }
  });
}

async function openSection(
  tx: DatabaseTransaction, userId: string, attemptId: string, position: number, start?: Date,
): Promise<AttemptSection | undefined> {
  const [section] = await tx.select({
    duration: examSections.durationSeconds, status: attempts.status, breakEndsAt: attempts.breakEndsAt,
  }).from(attempts).innerJoin(examSections, eq(examSections.examVersionId, attempts.examVersionId))
    .where(and(owner(userId, attemptId), eq(examSections.position, position),
      inArray(attempts.status, ["in_progress", "section_break"])));
  if (!section) return undefined;
  const scheduledStart = start ?? (section.status === "section_break" ? section.breakEndsAt : null);
  const startedAt = scheduledStart ? sql`${scheduledStart.toISOString()}::timestamptz` : sql`statement_timestamp()`;
  const [opened] = await tx.insert(attemptSections).values({
    attemptId, position, startedAt, deadlineAt: sql`${startedAt} + ${section.duration} * interval '1 second'`,
  }).onConflictDoNothing({ target: [attemptSections.attemptId, attemptSections.position] }).returning();
  return opened;
}

async function completeSection(
  tx: DatabaseTransaction, userId: string, attemptId: string, position: number, reason: CompletionReason,
): Promise<AttemptSection | undefined> {
  const mutableOwner = tx.select({ id: attempts.id }).from(attempts)
    .where(and(owner(userId, attemptId), inArray(attempts.status, ["in_progress", "section_break", "suspended"])));
  const [completed] = await tx.update(attemptSections).set({
    completedAt: sql`clock_timestamp()`, completedReason: reason,
  }).where(and(inArray(attemptSections.attemptId, mutableOwner),
    eq(attemptSections.position, position), isNull(attemptSections.completedAt))).returning();
  return completed;
}

async function answerOutcome(
  tx: DatabaseTransaction, userId: string, attemptId: string, input: SaveAnswerInput,
): Promise<SaveAnswerResult["outcome"]> {
  const [row] = await tx.select({
    status: attempts.status, currentSection: attempts.currentSection, leaseEpoch: attempts.leaseEpoch,
    tokenHash: attempts.leaseTokenHash, lastSeq: attempts.lastClientSeq, sectionStarted: attemptSections.startedAt,
    expired: sql<boolean>`clock_timestamp() >= ${attemptSections.deadlineAt}`,
    waiting: sql<boolean>`clock_timestamp() < ${attemptSections.startedAt}`,
  }).from(attempts).leftJoin(attemptSections, and(
    eq(attemptSections.attemptId, attempts.id), eq(attemptSections.position, input.sectionPosition),
    isNull(attemptSections.completedAt),
  )).where(owner(userId, attemptId));
  if (!row || row.status !== "in_progress" || row.currentSection !== input.sectionPosition || !row.sectionStarted || row.waiting) {
    return "rejected_closed";
  }
  if (row.leaseEpoch !== input.leaseEpoch || !row.tokenHash || row.tokenHash.length !== input.leaseTokenHash.length
    || !timingSafeEqual(row.tokenHash, input.leaseTokenHash)) return "rejected_lease";
  if (row.expired) return "rejected_expired";
  if (input.clientSeq <= row.lastSeq) return "stale";
  return await legalAnswer(tx, userId, attemptId, input) ? "applied" : "invalid_answer";
}

async function legalAnswer(tx: DatabaseTransaction, userId: string, attemptId: string, input: SaveAnswerInput): Promise<boolean> {
  const rows = await tx.select({ kind: questionVersions.kind, label: questionOptions.label }).from(attempts)
    .innerJoin(examSections, eq(examSections.examVersionId, attempts.examVersionId))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .leftJoin(questionOptions, eq(questionOptions.questionVersionId, questionVersions.id))
    .where(and(owner(userId, attemptId), eq(examSections.position, input.sectionPosition),
      eq(examQuestionSets.position, input.questionPosition)));
  const [question] = rows;
  if (!question) return false;
  if (question.kind === "open") {
    return input.selectedLabel === null && input.eliminated.length === 0
      && (input.openText === null || Array.from(input.openText).length <= 20_000);
  }
  const labels = new Set(rows.map((option) => option.label));
  return input.openText === null && (input.selectedLabel === null || labels.has(input.selectedLabel))
    && input.eliminated.every((label) => labels.has(label));
}

async function saveAnswer(
  tx: DatabaseTransaction, userId: string, attemptId: string, input: SaveAnswerInput,
): Promise<SaveAnswerResult> {
  const prior = await getAttemptEvent(tx, userId, attemptId, input.opId);
  // A lease or closed-section rejection can stop applying, so only final outcomes are replayed.
  if (prior && prior.outcome !== "rejected_lease" && prior.outcome !== "rejected_closed") {
    return { outcome: prior.outcome, replayed: true };
  }
  const outcome = await answerOutcome(tx, userId, attemptId, input);
  if (outcome === "invalid_answer") return { outcome, replayed: false };
  const { sectionPosition, questionPosition, selectedLabel, openText, flagged, eliminated, clientSeq } = input;
  if (outcome === "applied") {
    const value = { selectedLabel, openText, flagged, eliminated, clientSeq };
    await tx.insert(attemptAnswers).values({ ...value, attemptId, sectionPosition, questionPosition, serverRev: 1 })
      .onConflictDoUpdate({
        target: [attemptAnswers.attemptId, attemptAnswers.sectionPosition, attemptAnswers.questionPosition],
        set: { ...value, serverRev: sql`${attemptAnswers.serverRev} + 1`, updatedAt: sql`clock_timestamp()` },
        setWhere: inArray(attemptAnswers.attemptId, belongsTo(tx, userId, attemptId)),
      });
    await tx.update(attempts).set({ lastClientSeq: clientSeq, updatedAt: sql`clock_timestamp()` })
      .where(owner(userId, attemptId));
  }
  const event = { outcome, leaseEpoch: input.leaseEpoch, clientSeq, payload: { sectionPosition, questionPosition } };
  await tx.insert(attemptEvents).values({ ...event, attemptId, opId: input.opId, type: "answer" })
    .onConflictDoUpdate({
      target: [attemptEvents.attemptId, attemptEvents.opId],
      set: { ...event, receivedAt: sql`clock_timestamp()` },
      setWhere: inArray(attemptEvents.attemptId, belongsTo(tx, userId, attemptId)),
    });
  return { outcome, replayed: false };
}

async function finalize(
  tx: DatabaseTransaction, userId: string, attemptId: string, reason: CompletionReason, score: ResultInput,
): Promise<Result | undefined> {
  const attempt = await getAttempt(tx, userId, attemptId);
  if (!attempt || attempt.status === "invalidated") return undefined;
  if (attempt.status === "submitted") return getResult(tx, userId, attemptId);
  if (attempt.status === "suspended" && reason !== "admin") return undefined;
  const [active] = await tx.select({
    position: attemptSections.position, deadline: attemptSections.deadlineAt,
    expired: sql<boolean>`clock_timestamp() >= ${attemptSections.deadlineAt}`,
  }).from(attemptSections).where(and(inArray(attemptSections.attemptId, belongsTo(tx, userId, attemptId)),
    isNull(attemptSections.completedAt)));
  if (reason === "timeout" && !active?.expired) return undefined;
  const submitReason = reason === "candidate" && active?.expired ? "timeout" : reason;
  const submittedAt = submitReason === "timeout" && active?.expired ? active.deadline : await getDatabaseTime(tx);
  if (active) await completeSection(tx, userId, attemptId, active.position, submitReason);
  const [result] = await tx.insert(results).values({ ...score, attemptId })
    .onConflictDoNothing({ target: results.attemptId }).returning();
  await tx.update(attempts).set({
    status: "submitted", submitReason, submittedAt, scoredAt: submittedAt, updatedAt: sql`clock_timestamp()`,
  }).where(owner(userId, attemptId));
  // Same user lock as startAttempt and practice, so streak recounts cannot miss each other.
  await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("no key update");
  const counted = (await listCountedMocks(tx, userId)).find((m) => m.attemptId === attemptId);
  if (counted) await awardXp(tx, userId, "exam_submit", counted.templateId, XP.examSubmit);
  await refreshStreak(tx, userId);
  await tx.insert(outboxJobs).values({ attemptId, type: "attempt_scored" }).onConflictDoNothing();
  return result ?? getResult(tx, userId, attemptId);
}
