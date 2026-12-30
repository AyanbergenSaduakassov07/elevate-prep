/**
 * Server-authoritative deadline check (DIRECTIVE section 9).
 * Only the server clock is an input; client timestamps are never consulted.
 */

export type DeadlineStatus = 'OPEN' | 'GRACE' | 'EXPIRED';

export interface DeadlineCheck {
  readonly status: DeadlineStatus;
  readonly remainingMs: number;
  readonly acceptsWrites: boolean;
}

export interface DeadlineInput {
  readonly deadlineMs: number;
  readonly serverNowMs: number;
  /** Network-latency allowance after the deadline during which in-flight writes are still accepted. */
  readonly graceMs?: number;
}

export function computeDeadline(serverStartMs: number, durationMs: number): number {
  if (!Number.isFinite(serverStartMs)) throw new RangeError('serverStartMs must be finite');
  if (!Number.isFinite(durationMs) || durationMs <= 0) throw new RangeError('durationMs must be positive');
  return serverStartMs + durationMs;
}

export function checkDeadline({ deadlineMs, serverNowMs, graceMs = 0 }: DeadlineInput): DeadlineCheck {
  if (!Number.isFinite(graceMs) || graceMs < 0) throw new RangeError('graceMs must be >= 0');
  if (serverNowMs < deadlineMs) {
    return { status: 'OPEN', remainingMs: deadlineMs - serverNowMs, acceptsWrites: true };
  }
  if (serverNowMs < deadlineMs + graceMs) {
    return { status: 'GRACE', remainingMs: 0, acceptsWrites: true };
  }
  return { status: 'EXPIRED', remainingMs: 0, acceptsWrites: false };
}
