import { describe, expect, it } from 'vitest';
import { submitAttempt, type SubmittableAttempt } from './submit.js';

const base: SubmittableAttempt = {
  state: 'IN_PROGRESS',
  deadlineMs: 100_000,
  submission: null,
};

describe('submitAttempt', () => {
  it('submits an in-progress attempt before the deadline', () => {
    const r = submitAttempt(base, { idempotencyKey: 'k1', serverNowMs: 50_000 });
    expect(r).toEqual({
      kind: 'SUBMITTED',
      attempt: {
        state: 'SUBMITTED',
        deadlineMs: 100_000,
        submission: { idempotencyKey: 'k1', submittedAtMs: 50_000, reason: 'STUDENT' },
      },
    });
  });

  it('is idempotent: the same key returns the original submission unchanged', () => {
    const first = submitAttempt(base, { idempotencyKey: 'k1', serverNowMs: 50_000 });
    if (first.kind !== 'SUBMITTED') throw new Error('expected submit');
    const again = submitAttempt(first.attempt, { idempotencyKey: 'k1', serverNowMs: 60_000 });
    expect(again).toEqual({ kind: 'ALREADY_SUBMITTED', sameKey: true, attempt: first.attempt });
  });

  it('never double-submits with a different key', () => {
    const first = submitAttempt(base, { idempotencyKey: 'k1', serverNowMs: 50_000 });
    if (first.kind !== 'SUBMITTED') throw new Error('expected submit');
    const other = submitAttempt(first.attempt, { idempotencyKey: 'k2', serverNowMs: 60_000 });
    expect(other).toEqual({ kind: 'ALREADY_SUBMITTED', sameKey: false, attempt: first.attempt });
  });

  it('is still ALREADY_SUBMITTED once scored', () => {
    const scored: SubmittableAttempt = {
      state: 'SCORED',
      deadlineMs: 100_000,
      submission: { idempotencyKey: 'k1', submittedAtMs: 50_000, reason: 'STUDENT' },
    };
    expect(submitAttempt(scored, { idempotencyKey: 'k1', serverNowMs: 1 }).kind).toBe('ALREADY_SUBMITTED');
  });

  it('finalizes a late submit with reason DEADLINE, stamped at the deadline', () => {
    const r = submitAttempt(base, { idempotencyKey: 'k1', serverNowMs: 150_000 });
    expect(r.kind).toBe('SUBMITTED');
    if (r.kind === 'SUBMITTED') {
      expect(r.attempt.submission).toEqual({ idempotencyKey: 'k1', submittedAtMs: 100_000, reason: 'DEADLINE' });
    }
  });

  it('finalizes a timed-out attempt with reason DEADLINE', () => {
    const r = submitAttempt({ ...base, state: 'TIMED_OUT' }, { idempotencyKey: 'sys', serverNowMs: 100_500 });
    expect(r.kind).toBe('SUBMITTED');
    if (r.kind === 'SUBMITTED') expect(r.attempt.submission?.reason).toBe('DEADLINE');
  });

  it('submits from SECTION_COMPLETED and INTERRUPTED', () => {
    for (const state of ['SECTION_COMPLETED', 'INTERRUPTED'] as const) {
      expect(submitAttempt({ ...base, state }, { idempotencyKey: 'k', serverNowMs: 1 }).kind).toBe('SUBMITTED');
    }
  });

  it('rejects submit for NOT_STARTED and INVALIDATED', () => {
    expect(submitAttempt({ ...base, state: 'NOT_STARTED' }, { idempotencyKey: 'k', serverNowMs: 1 })).toEqual({
      kind: 'REJECTED',
      reason: 'NOT_STARTED',
    });
    expect(submitAttempt({ ...base, state: 'INVALIDATED' }, { idempotencyKey: 'k', serverNowMs: 1 })).toEqual({
      kind: 'REJECTED',
      reason: 'INVALIDATED',
    });
  });

  it('rejects an empty idempotency key', () => {
    expect(submitAttempt(base, { idempotencyKey: '', serverNowMs: 1 })).toEqual({
      kind: 'REJECTED',
      reason: 'MISSING_IDEMPOTENCY_KEY',
    });
  });

  it('does not mutate the input attempt', () => {
    const copy = JSON.parse(JSON.stringify(base)) as SubmittableAttempt;
    submitAttempt(base, { idempotencyKey: 'k1', serverNowMs: 1 });
    expect(base).toEqual(copy);
  });
});
