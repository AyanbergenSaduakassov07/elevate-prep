import { describe, expect, it } from 'vitest';
import { transition, isTerminal, type AttemptState, type AttemptEvent } from './attempt-state.js';

function run(start: AttemptState, events: AttemptEvent[]): AttemptState {
  return events.reduce<AttemptState>((s, e) => {
    const r = transition(s, e);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  }, start);
}

describe('attempt state machine', () => {
  it('follows the happy path NOT_STARTED to SCORED', () => {
    const end = run('NOT_STARTED', [
      'START',
      'COMPLETE_SECTION',
      'START_NEXT_SECTION',
      'COMPLETE_SECTION',
      'SUBMIT',
      'SCORE',
    ]);
    expect(end).toBe('SCORED');
  });

  it('allows submit directly from IN_PROGRESS', () => {
    expect(run('NOT_STARTED', ['START', 'SUBMIT', 'SCORE'])).toBe('SCORED');
  });

  it('handles interruption and recovery', () => {
    expect(run('NOT_STARTED', ['START', 'INTERRUPT', 'RESUME'])).toBe('IN_PROGRESS');
  });

  it('times out and then finalizes into SUBMITTED and SCORED', () => {
    expect(run('NOT_STARTED', ['START', 'TIMEOUT'])).toBe('TIMED_OUT');
    expect(run('TIMED_OUT', ['SUBMIT', 'SCORE'])).toBe('SCORED');
  });

  it('can time out while interrupted or between sections', () => {
    expect(transition('INTERRUPTED', 'TIMEOUT')).toEqual({ ok: true, state: 'TIMED_OUT' });
    expect(transition('SECTION_COMPLETED', 'TIMEOUT')).toEqual({ ok: true, state: 'TIMED_OUT' });
  });

  it('allows administrative invalidation from any non-invalidated state', () => {
    const states: AttemptState[] = [
      'NOT_STARTED',
      'IN_PROGRESS',
      'SECTION_COMPLETED',
      'INTERRUPTED',
      'TIMED_OUT',
      'SUBMITTED',
      'SCORED',
    ];
    for (const s of states) expect(transition(s, 'INVALIDATE')).toEqual({ ok: true, state: 'INVALIDATED' });
    expect(transition('INVALIDATED', 'INVALIDATE').ok).toBe(false);
  });

  it('rejects illegal transitions without throwing', () => {
    expect(transition('NOT_STARTED', 'SUBMIT').ok).toBe(false);
    expect(transition('SCORED', 'START').ok).toBe(false);
    expect(transition('SUBMITTED', 'RESUME').ok).toBe(false);
    expect(transition('IN_PROGRESS', 'SCORE').ok).toBe(false);
    expect(transition('TIMED_OUT', 'RESUME').ok).toBe(false);
  });

  it('marks SCORED and INVALIDATED as terminal', () => {
    expect(isTerminal('SCORED')).toBe(true);
    expect(isTerminal('INVALIDATED')).toBe(true);
    expect(isTerminal('SUBMITTED')).toBe(false);
  });
});
