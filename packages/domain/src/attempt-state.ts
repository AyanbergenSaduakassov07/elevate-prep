/**
 * Attempt state machine (DIRECTIVE section 4, Examination state).
 * Main path: NOT_STARTED -> IN_PROGRESS -> SECTION_COMPLETED -> SUBMITTED -> SCORED.
 * Exceptional states: INTERRUPTED (recoverable), TIMED_OUT (finalized via SUBMIT), INVALIDATED (admin, terminal).
 */

export type AttemptState =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'SECTION_COMPLETED'
  | 'INTERRUPTED'
  | 'TIMED_OUT'
  | 'SUBMITTED'
  | 'SCORED'
  | 'INVALIDATED';

export type AttemptEvent =
  | 'START'
  | 'COMPLETE_SECTION'
  | 'START_NEXT_SECTION'
  | 'INTERRUPT'
  | 'RESUME'
  | 'TIMEOUT'
  | 'SUBMIT'
  | 'SCORE'
  | 'INVALIDATE';

export type TransitionResult =
  | { readonly ok: true; readonly state: AttemptState }
  | { readonly ok: false; readonly error: string };

const TABLE: Readonly<Record<AttemptState, Partial<Record<AttemptEvent, AttemptState>>>> = {
  NOT_STARTED: { START: 'IN_PROGRESS' },
  IN_PROGRESS: { COMPLETE_SECTION: 'SECTION_COMPLETED', INTERRUPT: 'INTERRUPTED', TIMEOUT: 'TIMED_OUT', SUBMIT: 'SUBMITTED' },
  SECTION_COMPLETED: { START_NEXT_SECTION: 'IN_PROGRESS', INTERRUPT: 'INTERRUPTED', TIMEOUT: 'TIMED_OUT', SUBMIT: 'SUBMITTED' },
  INTERRUPTED: { RESUME: 'IN_PROGRESS', TIMEOUT: 'TIMED_OUT', SUBMIT: 'SUBMITTED' },
  TIMED_OUT: { SUBMIT: 'SUBMITTED' },
  SUBMITTED: { SCORE: 'SCORED' },
  SCORED: {},
  INVALIDATED: {},
};

export function transition(state: AttemptState, event: AttemptEvent): TransitionResult {
  if (event === 'INVALIDATE') {
    return state === 'INVALIDATED'
      ? { ok: false, error: 'Attempt is already INVALIDATED' }
      : { ok: true, state: 'INVALIDATED' };
  }
  const next = TABLE[state][event];
  return next === undefined ? { ok: false, error: `Cannot ${event} from ${state}` } : { ok: true, state: next };
}

export function isTerminal(state: AttemptState): boolean {
  return state === 'SCORED' || state === 'INVALIDATED';
}
