import { describe, expect, it } from 'vitest';
import { checkDeadline, computeDeadline } from './deadline.js';

describe('computeDeadline', () => {
  it('adds the duration to the server start time', () => {
    expect(computeDeadline(1_000, 60_000)).toBe(61_000);
  });
  it('rejects bad input', () => {
    expect(() => computeDeadline(1_000, 0)).toThrow(RangeError);
    expect(() => computeDeadline(Number.NaN, 10)).toThrow(RangeError);
  });
});

describe('checkDeadline', () => {
  const deadlineMs = 100_000;

  it('is open before the deadline with remaining time', () => {
    expect(checkDeadline({ deadlineMs, serverNowMs: 40_000 })).toEqual({
      status: 'OPEN',
      remainingMs: 60_000,
      acceptsWrites: true,
    });
  });

  it('accepts writes inside the grace window but reports no remaining time', () => {
    expect(checkDeadline({ deadlineMs, serverNowMs: 101_000, graceMs: 2_000 })).toEqual({
      status: 'GRACE',
      remainingMs: 0,
      acceptsWrites: true,
    });
  });

  it('is expired after deadline plus grace', () => {
    expect(checkDeadline({ deadlineMs, serverNowMs: 102_001, graceMs: 2_000 })).toEqual({
      status: 'EXPIRED',
      remainingMs: 0,
      acceptsWrites: false,
    });
  });

  it('treats exactly the deadline as expired when there is no grace', () => {
    expect(checkDeadline({ deadlineMs, serverNowMs: 100_000 }).status).toBe('EXPIRED');
  });

  it('has no client clock input, so a manipulated client clock cannot extend time', () => {
    // The only time input is the server clock; extra fields are not part of the API.
    const r = checkDeadline({ deadlineMs, serverNowMs: 200_000 });
    expect(r.acceptsWrites).toBe(false);
  });

  it('rejects negative grace', () => {
    expect(() => checkDeadline({ deadlineMs, serverNowMs: 0, graceMs: -1 })).toThrow(RangeError);
  });
});
