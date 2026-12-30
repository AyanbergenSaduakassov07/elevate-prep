/**
 * Version-aware answer reconciliation (DIRECTIVE sections 4 and 9).
 *
 * Policy (optimistic concurrency per question):
 * - An update carries the server version it was based on (baseVersion).
 * - baseVersion === current version: applied, version + 1.
 * - updateId equal to the last applied updateId: idempotent duplicate, no change.
 * - baseVersion < current: STALE_VERSION conflict (another tab or a delayed request won).
 * - baseVersion > current: VERSION_AHEAD conflict (client state is inconsistent).
 * - Writes after the deadline or to unknown questions: rejected.
 * Every incoming update lands in exactly one of applied, duplicates, conflicts, rejected,
 * so the caller can surface it to the student. Nothing is silently discarded.
 * Within a batch, updates for a question are applied in baseVersion order to tolerate
 * out-of-order delivery.
 */

export type AnswerValue = string | null;

export interface StoredAnswer {
  readonly value: AnswerValue;
  readonly version: number;
  readonly lastUpdateId: string;
}

export type ServerAnswers = Readonly<Record<string, StoredAnswer>>;

export interface AnswerUpdate {
  readonly updateId: string;
  readonly questionId: string;
  readonly value: AnswerValue;
  readonly baseVersion: number;
}

export interface AppliedUpdate {
  readonly updateId: string;
  readonly questionId: string;
  readonly version: number;
}

export interface Conflict {
  readonly update: AnswerUpdate;
  readonly reason: 'STALE_VERSION' | 'VERSION_AHEAD';
  readonly serverValue: AnswerValue;
  readonly serverVersion: number;
}

export interface Rejection {
  readonly update: AnswerUpdate;
  readonly reason: 'DEADLINE_PASSED' | 'UNKNOWN_QUESTION';
}

export interface ReconcileContext {
  readonly acceptsWrites: boolean;
  readonly questionIds?: ReadonlySet<string>;
}

export interface ReconcileResult {
  readonly answers: ServerAnswers;
  readonly applied: readonly AppliedUpdate[];
  readonly duplicates: readonly AppliedUpdate[];
  readonly conflicts: readonly Conflict[];
  readonly rejected: readonly Rejection[];
}

export function reconcileAnswers(
  server: ServerAnswers,
  updates: readonly AnswerUpdate[],
  ctx: ReconcileContext,
): ReconcileResult {
  const answers: Record<string, StoredAnswer> = { ...server };
  const applied: AppliedUpdate[] = [];
  const duplicates: AppliedUpdate[] = [];
  const conflicts: Conflict[] = [];
  const rejected: Rejection[] = [];

  // Stable sort by baseVersion so a batch delivered out of order still chains.
  const ordered = updates
    .map((u, i) => ({ u, i }))
    .sort((a, b) => a.u.baseVersion - b.u.baseVersion || a.i - b.i)
    .map(({ u }) => u);

  for (const update of ordered) {
    if (!ctx.acceptsWrites) {
      rejected.push({ update, reason: 'DEADLINE_PASSED' });
      continue;
    }
    if (ctx.questionIds && !ctx.questionIds.has(update.questionId)) {
      rejected.push({ update, reason: 'UNKNOWN_QUESTION' });
      continue;
    }

    const current = answers[update.questionId];
    const currentVersion = current?.version ?? 0;

    if (current && current.lastUpdateId === update.updateId) {
      duplicates.push({ updateId: update.updateId, questionId: update.questionId, version: current.version });
      continue;
    }
    if (update.baseVersion === currentVersion) {
      const version = currentVersion + 1;
      answers[update.questionId] = { value: update.value, version, lastUpdateId: update.updateId };
      applied.push({ updateId: update.updateId, questionId: update.questionId, version });
      continue;
    }
    conflicts.push({
      update,
      reason: update.baseVersion < currentVersion ? 'STALE_VERSION' : 'VERSION_AHEAD',
      serverValue: current?.value ?? null,
      serverVersion: currentVersion,
    });
  }

  return { answers, applied, duplicates, conflicts, rejected };
}
