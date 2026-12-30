/**
 * Idempotent final submission (DIRECTIVE sections 4 and 9).
 * The server decides the submission time. A submit after the deadline still finalizes
 * the attempt, stamped at the deadline with reason DEADLINE. A second submit, with any
 * key, never changes an already submitted attempt.
 */
import type { AttemptState } from './attempt-state.js';

export interface Submission {
  readonly idempotencyKey: string;
  readonly submittedAtMs: number;
  readonly reason: 'STUDENT' | 'DEADLINE';
}

export interface SubmittableAttempt {
  readonly state: AttemptState;
  readonly deadlineMs: number;
  readonly submission: Submission | null;
}

export interface SubmitRequest {
  readonly idempotencyKey: string;
  readonly serverNowMs: number;
}

export type SubmitResult =
  | { readonly kind: 'SUBMITTED'; readonly attempt: SubmittableAttempt }
  | { readonly kind: 'ALREADY_SUBMITTED'; readonly sameKey: boolean; readonly attempt: SubmittableAttempt }
  | { readonly kind: 'REJECTED'; readonly reason: 'NOT_STARTED' | 'INVALIDATED' | 'MISSING_IDEMPOTENCY_KEY' };

export function submitAttempt(attempt: SubmittableAttempt, req: SubmitRequest): SubmitResult {
  if (req.idempotencyKey.trim() === '') return { kind: 'REJECTED', reason: 'MISSING_IDEMPOTENCY_KEY' };

  switch (attempt.state) {
    case 'SUBMITTED':
    case 'SCORED':
      return {
        kind: 'ALREADY_SUBMITTED',
        sameKey: attempt.submission?.idempotencyKey === req.idempotencyKey,
        attempt,
      };
    case 'NOT_STARTED':
      return { kind: 'REJECTED', reason: 'NOT_STARTED' };
    case 'INVALIDATED':
      return { kind: 'REJECTED', reason: 'INVALIDATED' };
    case 'IN_PROGRESS':
    case 'SECTION_COMPLETED':
    case 'INTERRUPTED':
    case 'TIMED_OUT': {
      const late = attempt.state === 'TIMED_OUT' || req.serverNowMs >= attempt.deadlineMs;
      const submission: Submission = late
        ? { idempotencyKey: req.idempotencyKey, submittedAtMs: attempt.deadlineMs, reason: 'DEADLINE' }
        : { idempotencyKey: req.idempotencyKey, submittedAtMs: req.serverNowMs, reason: 'STUDENT' };
      return { kind: 'SUBMITTED', attempt: { ...attempt, state: 'SUBMITTED', submission } };
    }
  }
}
