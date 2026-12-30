/** The exam service. Every function takes the session's user id and only ever touches that user's attempts. */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import {
  getAttemptQuestions, hasExamCredit, hasMockUnlock, listAttemptSummaries, listPublishedExams, restartAttempt, startAttempt, withOwnedAttempt,
  type CompletionReason, type Database, type ExamVersion, type OwnedAttemptWriter,
} from "@elevate/database";
import { scoreAttempt, type ScorableQuestion } from "@elevate/domain";
import type { AnswerOp, ExamState, Lease, SaveResult } from "../data/types.ts";
import { stemOf, textOf } from "./document.ts";

const hashToken = (token: string) => createHash("sha256").update(token).digest();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (value: string) => UUID.test(value);
export const isOpen = (status: string) => status === "in_progress" || status === "section_break" || status === "suspended";

const owned = <T>(db: Database, userId: string, attemptId: string, work: (writer: OwnedAttemptWriter) => Promise<T>) =>
  isUuid(attemptId) ? withOwnedAttempt(db, userId, attemptId, work) : Promise.resolve(undefined);

async function score(writer: OwnedAttemptWriter, version: ExamVersion) {
  const keys = (await writer.getAnswerKeys())!;
  const stored = (await writer.getAnswers())!;
  const answers = Object.fromEntries(stored.map((a) => [`${a.sectionPosition}:${a.questionPosition}`, a.selectedLabel ?? a.openText]));
  const questions: ScorableQuestion[] = keys.map((key) => {
    const id = `${key.sectionPosition}:${key.questionPosition}`;
    const section = key.subjectCode === "math" ? "MATH" : "CT";
    return key.kind === "mcq" && key.countsInScore
      ? { id, section, kind: "MCQ", correctOptionId: key.correctLabel! }
      : { id, section, kind: "OPEN" };
  });
  const spec = version.scoringSpec as { version: number; mathTotal: number; ctTotal: number };
  const total = scoreAttempt(questions, answers, spec);
  const perTopic: Record<string, { correct: number; total: number }> = {};
  for (const [i, question] of questions.entries()) {
    if (question.kind !== "MCQ") continue;
    const topic = (perTopic[keys[i]!.topicId] ??= { correct: 0, total: 0 });
    topic.total += 1;
    if (answers[question.id] === question.correctOptionId) topic.correct += 1;
  }
  return {
    scoringSpecVersion: spec.version, mathCorrect: total.mathCorrect, mathTotal: total.mathTotal,
    ctCorrect: total.ctCorrect, ctTotal: total.ctTotal, mathPct: total.mathPercent.toFixed(2),
    ctPct: total.ctPercent.toFixed(2), combinedPct: total.combinedPercent.toFixed(2), perTopic,
  };
}

/** Closes section `position`: the next one opens (or waits for its break), the last one submits and scores. */
async function advance(writer: OwnedAttemptWriter, version: ExamVersion, position: number, reason: CompletionReason) {
  const section = version.sections[position - 1]!;
  if (position === version.sections.length) {
    if (!await writer.finalize(reason, await score(writer, version))) throw new Error("The attempt could not be finalized");
    return { status: "submitted" as const, breakEndsAt: null };
  }
  // After a timeout everything follows from the missed deadline, so staying away gains no time.
  const expired = reason === "timeout" ? (await writer.getSections())!.find((s) => s.position === position)!.deadlineAt : undefined;
  await writer.completeSection(position, reason);
  const rest = section.breakAfterSeconds;
  const next = { currentSection: position + 1 };
  const breakEndsAt = rest > 0 ? new Date((expired ?? await writer.now()).getTime() + rest * 1000) : null;
  await writer.updateState(breakEndsAt ? { ...next, status: "section_break", breakEndsAt } : next);
  await writer.openSection(position + 1, breakEndsAt ?? expired);
  return { status: breakEndsAt ? "section_break" as const : "in_progress" as const, breakEndsAt };
}

/** Applies everything the server clock says has already happened, then reports where the attempt is. */
async function settle(writer: OwnedAttemptWriter) {
  const version = (await writer.getExamVersion())!;
  let { status, currentSection: position, breakEndsAt } = writer.attempt;
  while (status === "in_progress" || status === "section_break") {
    const now = await writer.now();
    const sections = (await writer.getSections())!;
    const active = sections.find((s) => !s.completedAt);
    if (status === "section_break") {
      if (breakEndsAt && now < breakEndsAt) break;
      await writer.updateState({ status: "in_progress" });
      status = "in_progress";
    } else if (active && now >= active.deadlineAt) {
      ({ status, breakEndsAt } = await advance(writer, version, position, "timeout"));
      if (status !== "submitted") position += 1;
    } else break;
  }
  return { version, status, position, breakEndsAt };
}

async function snapshot(writer: OwnedAttemptWriter) {
  const live = await settle(writer);
  const sections = (await writer.getSections())!;
  return {
    ...live,
    active: sections.find((s) => s.position === live.position),
    answers: (await writer.getAnswers())!,
    now: await writer.now(),
    attempt: writer.attempt,
  };
}

async function view(db: Database, userId: string, attemptId: string, title: string, s: Awaited<ReturnType<typeof snapshot>>): Promise<ExamState> {
  if (s.status === "submitted") return { phase: "submitted", attemptId };
  const section = s.version.sections[s.position - 1]!;
  if (s.status === "section_break") {
    return { phase: "break", attemptId, nextSection: section.title, breakEndsAt: s.breakEndsAt!.getTime(), serverNow: s.now.getTime() };
  }
  if (s.status !== "in_progress" || !s.active) return { phase: "closed", attemptId };
  // Only the current section leaves the server, and never with a key.
  const questions = (await getAttemptQuestions(db, userId, attemptId))!.filter((q) => q.sectionPosition === s.position);
  const fresh = (await listAttemptSummaries(db, userId)).find((a) => a.id === attemptId);
  return {
    phase: "question",
    attemptId,
    title: title || fresh?.title || "",
    section: { position: s.position, count: s.version.sections.length, name: section.title, minutes: Math.round(section.durationSeconds / 60) },
    questions: questions.map((q) => ({
      id: `${s.position}:${q.questionPosition}`,
      position: q.questionPosition,
      kind: q.kind === "mcq" ? "MCQ" : "OPEN",
      ...stemOf(q.stem),
      options: q.options.map((o) => ({ id: o.label, text: textOf(o.body) })),
    })),
    answers: s.answers.filter((a) => a.sectionPosition === s.position).map((a) => ({
      position: a.questionPosition, selectedLabel: a.selectedLabel, openText: a.openText, flagged: a.flagged, eliminated: a.eliminated,
    })),
    deadlineAt: s.active.deadlineAt.getTime(),
    serverNow: s.now.getTime(),
    leaseEpoch: s.attempt.leaseEpoch,
    lastClientSeq: Number(s.attempt.lastClientSeq),
  };
}

export async function getExamState(db: Database, userId: string, attemptId: string): Promise<ExamState | undefined> {
  const result = await owned(db, userId, attemptId, snapshot);
  return result && view(db, userId, attemptId, "", result);
}

/** Takes over as the only writer: earlier tabs and devices lose their lease. */
async function attach(db: Database, userId: string, attemptId: string, title: string) {
  const leaseToken = randomBytes(32).toString("base64url");
  const result = await owned(db, userId, attemptId, async (writer) => {
    const attached = await writer.attachLease(hashToken(leaseToken));
    const state = await snapshot(writer);
    return { ...state, attempt: { ...state.attempt, leaseEpoch: attached?.leaseEpoch ?? state.attempt.leaseEpoch } };
  });
  if (!result) return undefined;
  return { lease: { leaseToken, leaseEpoch: result.attempt.leaseEpoch }, state: await view(db, userId, attemptId, title, result) };
}

export type StartResult = { kind: "not_found" | "locked" | "confirm" } | { kind: "ok"; lease: Lease; state: ExamState };

/** Starts a mock (a paid one without an unlock costs a credit, only once confirmed), or resumes the user's open attempt at it for nothing. */
export async function startExam(db: Database, userId: string, code: string, confirmSpend = false): Promise<StartResult> {
  let attemptId = (await listAttemptSummaries(db, userId)).find((a) => a.code === code && isOpen(a.status))?.id;
  let title = "";
  if (!attemptId) {
    const [exam] = await listPublishedExams(db, code);
    if (!exam) return { kind: "not_found" };
    title = exam.title;
    if (!exam.isFree && !confirmSpend && !await hasMockUnlock(db, userId)) {
      return { kind: await hasExamCredit(db, userId, exam.templateId) ? "confirm" : "locked" };
    }
    const started = await startAttempt(db, userId, { examVersionId: exam.versionId });
    if (started.kind !== "started" && started.kind !== "already_open") {
      return { kind: started.kind === "entitlement_unavailable" ? "locked" : "not_found" };
    }
    attemptId = started.attempt.id;
  }
  const attached = await attach(db, userId, attemptId, title);
  return attached ? { kind: "ok", ...attached } : { kind: "not_found" };
}

/** Discards the running attempt `attemptId` and opens a fresh one; the caller then resumes it through startExam. */
export async function restartExam(
  db: Database, userId: string, attemptId: string, confirmSpend = false,
): Promise<{ kind: "ok" | "locked" | "confirm" | "not_open" | "not_found" }> {
  // Settles first: an attempt whose time has already run out is scored, not discarded.
  if (!await getExamState(db, userId, attemptId)) return { kind: "not_found" };
  const { code } = (await listAttemptSummaries(db, userId)).find((a) => a.id === attemptId)!;
  const [exam] = await listPublishedExams(db, code);
  if (!exam) return { kind: "not_found" };
  const outcome = await restartAttempt(db, userId, attemptId, exam.versionId, confirmSpend);
  const kinds = { restarted: "ok", not_open: "not_open", confirm: "confirm", entitlement_unavailable: "locked", unavailable: "not_found" } as const;
  return { kind: kinds[outcome] };
}

function holdsLease(writer: OwnedAttemptWriter, lease: Lease) {
  const stored = writer.attempt.leaseTokenHash;
  const given = hashToken(lease.leaseToken);
  return writer.attempt.leaseEpoch === lease.leaseEpoch && !!stored && stored.length === given.length && timingSafeEqual(stored, given);
}

async function apply(writer: OwnedAttemptWriter, lease: Lease, ops: readonly AnswerOp[]) {
  const acked: string[] = [];
  let refresh = false;
  for (const op of ops.toSorted((a, b) => a.clientSeq - b.clientSeq)) {
    const { outcome } = await writer.saveAnswer({
      opId: op.opId, clientSeq: BigInt(op.clientSeq), sectionPosition: op.sectionPosition, questionPosition: op.position,
      selectedLabel: op.selectedLabel, openText: op.openText, flagged: op.flagged, eliminated: [...op.eliminated],
      leaseEpoch: lease.leaseEpoch, leaseTokenHash: hashToken(lease.leaseToken),
    });
    if (outcome !== "rejected_lease") acked.push(op.opId);
    if (outcome !== "applied") refresh = true;
  }
  return { acked, refresh };
}

export function saveExamAnswers(
  db: Database, userId: string, attemptId: string, lease: Lease, ops: readonly AnswerOp[],
): Promise<SaveResult | undefined> {
  return owned(db, userId, attemptId, async (writer): Promise<SaveResult> => {
    const { status } = await settle(writer);
    if (isOpen(status) && !holdsLease(writer, lease)) return { ok: false, error: "lease" };
    return { ok: true, ...await apply(writer, lease, ops) };
  });
}

/**
 * Finishes section `position`; finishing the last one submits. Safe to repeat: a finished section or a
 * submitted attempt just reports the current state.
 */
export async function finishSection(
  db: Database, userId: string, attemptId: string, lease: Lease, position: number, ops: readonly AnswerOp[] = [],
): Promise<ExamState | { phase: "lease"; attemptId: string } | undefined> {
  const result = await owned(db, userId, attemptId, async (writer) => {
    const live = await settle(writer);
    if (live.status === "in_progress" && live.position === position) {
      if (!holdsLease(writer, lease)) return "lease" as const;
      await apply(writer, lease, ops);
      await advance(writer, live.version, position, "candidate");
      // writer.attempt is the pre-advance row, so the state is read in a new transaction below.
    }
    return "done" as const;
  });
  if (result === "lease") return { phase: "lease", attemptId };
  return result && getExamState(db, userId, attemptId);
}
