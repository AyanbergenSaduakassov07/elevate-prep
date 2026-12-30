import { describe, expect, it } from 'vitest';
import { reconcileAnswers, type AnswerUpdate, type ServerAnswers } from './reconcile.js';

const open = { acceptsWrites: true };

function outcomeCount(r: ReturnType<typeof reconcileAnswers>): number {
  return r.applied.length + r.duplicates.length + r.conflicts.length + r.rejected.length;
}

describe('reconcileAnswers', () => {
  it('applies a fresh answer at version 1', () => {
    const r = reconcileAnswers({}, [{ updateId: 'u1', questionId: 'q1', value: 'a', baseVersion: 0 }], open);
    expect(r.answers).toEqual({ q1: { value: 'a', version: 1, lastUpdateId: 'u1' } });
    expect(r.applied).toEqual([{ updateId: 'u1', questionId: 'q1', version: 1 }]);
  });

  it('applies sequential updates in a batch and bumps the version each time', () => {
    const r = reconcileAnswers(
      {},
      [
        { updateId: 'u1', questionId: 'q1', value: 'a', baseVersion: 0 },
        { updateId: 'u2', questionId: 'q1', value: 'b', baseVersion: 1 },
      ],
      open,
    );
    expect(r.answers['q1']).toEqual({ value: 'b', version: 2, lastUpdateId: 'u2' });
  });

  it('orders a batch by baseVersion so out-of-order delivery still applies', () => {
    const r = reconcileAnswers(
      {},
      [
        { updateId: 'u2', questionId: 'q1', value: 'b', baseVersion: 1 },
        { updateId: 'u1', questionId: 'q1', value: 'a', baseVersion: 0 },
      ],
      open,
    );
    expect(r.answers['q1']?.value).toBe('b');
    expect(r.conflicts).toEqual([]);
  });

  it('reports a stale write as a conflict with both values instead of dropping it', () => {
    const server: ServerAnswers = { q1: { value: 'b', version: 2, lastUpdateId: 'u2' } };
    const stale: AnswerUpdate = { updateId: 'tab2-1', questionId: 'q1', value: 'c', baseVersion: 1 };
    const r = reconcileAnswers(server, [stale], open);
    expect(r.answers).toEqual(server);
    expect(r.conflicts).toEqual([
      { update: stale, reason: 'STALE_VERSION', serverValue: 'b', serverVersion: 2 },
    ]);
  });

  it('reports a write from the future as a conflict', () => {
    const r = reconcileAnswers({}, [{ updateId: 'x', questionId: 'q1', value: 'a', baseVersion: 5 }], open);
    expect(r.conflicts[0]?.reason).toBe('VERSION_AHEAD');
    expect(r.answers).toEqual({});
  });

  it('treats a replayed updateId as an idempotent duplicate', () => {
    const server: ServerAnswers = { q1: { value: 'a', version: 1, lastUpdateId: 'u1' } };
    const r = reconcileAnswers(server, [{ updateId: 'u1', questionId: 'q1', value: 'a', baseVersion: 0 }], open);
    expect(r.duplicates).toEqual([{ updateId: 'u1', questionId: 'q1', version: 1 }]);
    expect(r.answers).toEqual(server);
  });

  it('rejects writes after the deadline but returns every one of them', () => {
    const updates: AnswerUpdate[] = [
      { updateId: 'u1', questionId: 'q1', value: 'a', baseVersion: 0 },
      { updateId: 'u2', questionId: 'q2', value: 'b', baseVersion: 0 },
    ];
    const r = reconcileAnswers({}, updates, { acceptsWrites: false });
    expect(r.answers).toEqual({});
    expect(r.rejected).toEqual(updates.map((update) => ({ update, reason: 'DEADLINE_PASSED' })));
  });

  it('rejects unknown questions when an allow-list is given', () => {
    const u: AnswerUpdate = { updateId: 'u1', questionId: 'zzz', value: 'a', baseVersion: 0 };
    const r = reconcileAnswers({}, [u], { acceptsWrites: true, questionIds: new Set(['q1']) });
    expect(r.rejected).toEqual([{ update: u, reason: 'UNKNOWN_QUESTION' }]);
  });

  it('accounts for every incoming update exactly once', () => {
    const server: ServerAnswers = { q1: { value: 'a', version: 1, lastUpdateId: 'u1' } };
    const updates: AnswerUpdate[] = [
      { updateId: 'u1', questionId: 'q1', value: 'a', baseVersion: 0 },
      { updateId: 'u2', questionId: 'q1', value: 'b', baseVersion: 1 },
      { updateId: 'u3', questionId: 'q1', value: 'c', baseVersion: 1 },
      { updateId: 'u4', questionId: 'q2', value: 'x', baseVersion: 0 },
      { updateId: 'u5', questionId: 'q3', value: 'y', baseVersion: 3 },
    ];
    const r = reconcileAnswers(server, updates, open);
    expect(outcomeCount(r)).toBe(updates.length);
  });

  it('does not mutate its inputs', () => {
    const server: ServerAnswers = { q1: { value: 'a', version: 1, lastUpdateId: 'u1' } };
    const frozen = JSON.parse(JSON.stringify(server)) as ServerAnswers;
    reconcileAnswers(server, [{ updateId: 'u2', questionId: 'q1', value: 'b', baseVersion: 1 }], open);
    expect(server).toEqual(frozen);
  });

  it('supports clearing an answer with null as a versioned write', () => {
    const server: ServerAnswers = { q1: { value: 'a', version: 1, lastUpdateId: 'u1' } };
    const r = reconcileAnswers(server, [{ updateId: 'u2', questionId: 'q1', value: null, baseVersion: 1 }], open);
    expect(r.answers['q1']).toEqual({ value: null, version: 2, lastUpdateId: 'u2' });
  });
});
