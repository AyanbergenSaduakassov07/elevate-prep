import { describe, expect, it } from 'vitest';
import { DEFAULT_SCORING_CONFIG, countCorrect, scoreRaw, scoreAttempt, type ScorableQuestion } from './scoring.js';

describe('scoreRaw', () => {
  it('uses 30 Math and 33 CT by default and averages the two percentages', () => {
    const r = scoreRaw({ mathCorrect: 15, ctCorrect: 33 });
    expect(DEFAULT_SCORING_CONFIG).toEqual({ mathTotal: 30, ctTotal: 33 });
    expect(r.mathPercent).toBe(50);
    expect(r.ctPercent).toBe(100);
    expect(r.combinedPercent).toBe(75);
    expect(r.unofficial).toBe(true);
  });

  it('averages percentages, not pooled correct counts', () => {
    const r = scoreRaw({ mathCorrect: 30, ctCorrect: 0 });
    expect(r.combinedPercent).toBe(50); // pooled would be 30/63 = 47.6
  });

  it('accepts configurable counts', () => {
    const r = scoreRaw({ mathCorrect: 5, ctCorrect: 3 }, { mathTotal: 10, ctTotal: 12 });
    expect(r.mathPercent).toBe(50);
    expect(r.ctPercent).toBe(25);
    expect(r.combinedPercent).toBe(37.5);
  });

  it('rejects impossible inputs', () => {
    expect(() => scoreRaw({ mathCorrect: 31, ctCorrect: 0 })).toThrow(RangeError);
    expect(() => scoreRaw({ mathCorrect: -1, ctCorrect: 0 })).toThrow(RangeError);
    expect(() => scoreRaw({ mathCorrect: 1.5, ctCorrect: 0 })).toThrow(RangeError);
    expect(() => scoreRaw({ mathCorrect: 0, ctCorrect: 0 }, { mathTotal: 0, ctTotal: 33 })).toThrow(RangeError);
  });
});

describe('countCorrect / scoreAttempt', () => {
  const questions: ScorableQuestion[] = [
    { id: 'm1', section: 'MATH', kind: 'MCQ', correctOptionId: 'a' },
    { id: 'm2', section: 'MATH', kind: 'MCQ', correctOptionId: 'b' },
    { id: 'c1', section: 'CT', kind: 'MCQ', correctOptionId: 'c' },
    { id: 'c2', section: 'CT', kind: 'MCQ', correctOptionId: 'd' },
    { id: 'o1', section: 'CT', kind: 'OPEN' },
  ];

  it('counts MCQ matches per section and excludes the open question', () => {
    const answers = { m1: 'a', m2: 'x', c1: 'c', c2: 'd', o1: 'my essay' };
    expect(countCorrect(questions, answers)).toEqual({ mathCorrect: 1, ctCorrect: 2 });
  });

  it('treats unanswered as incorrect', () => {
    expect(countCorrect(questions, {})).toEqual({ mathCorrect: 0, ctCorrect: 0 });
  });

  it('scores an attempt with counts derived from the snapshot and keeps open answers apart', () => {
    const answers = { m1: 'a', m2: 'b', c1: 'c', o1: 'essay text' };
    const r = scoreAttempt(questions, answers, { mathTotal: 2, ctTotal: 2 });
    expect(r.mathPercent).toBe(100);
    expect(r.ctPercent).toBe(50);
    expect(r.combinedPercent).toBe(75);
    expect(r.openResponses).toEqual([{ questionId: 'o1', response: 'essay text' }]);
  });
});
