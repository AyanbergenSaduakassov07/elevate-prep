/**
 * Raw practice scoring for the Cardiff-like mock mode (DIRECTIVE section 9, Scoring).
 * Math % = correct / mathTotal, CT % = correct / ctTotal, combined = mean of the two.
 * The open-ended question is never counted; it is returned separately for rubric review.
 * Results are unofficial practice performance only.
 */

export type Section = 'MATH' | 'CT';

export interface ScoringConfig {
  readonly mathTotal: number;
  readonly ctTotal: number;
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = Object.freeze({ mathTotal: 30, ctTotal: 33 });

export interface CorrectCounts {
  readonly mathCorrect: number;
  readonly ctCorrect: number;
}

export interface RawScore extends CorrectCounts {
  readonly mathTotal: number;
  readonly ctTotal: number;
  readonly mathPercent: number;
  readonly ctPercent: number;
  readonly combinedPercent: number;
  /** Always true: this is practice performance, not an official or normalized score. */
  readonly unofficial: true;
}

export type ScorableQuestion =
  | { readonly id: string; readonly section: Section; readonly kind: 'MCQ'; readonly correctOptionId: string }
  | { readonly id: string; readonly section: Section; readonly kind: 'OPEN' };

/** questionId -> selected option id (MCQ) or free text (OPEN). Missing or null means unanswered. */
export type AnswerValues = Readonly<Record<string, string | null | undefined>>;

export interface OpenResponse {
  readonly questionId: string;
  readonly response: string | null;
}

export interface AttemptScore extends RawScore {
  readonly openResponses: readonly OpenResponse[];
}

function assertPositiveInt(name: string, n: number): void {
  if (!Number.isInteger(n) || n <= 0) throw new RangeError(`${name} must be a positive integer, got ${n}`);
}

function assertCount(name: string, n: number, max: number): void {
  if (!Number.isInteger(n) || n < 0 || n > max) {
    throw new RangeError(`${name} must be an integer in [0, ${max}], got ${n}`);
  }
}

export function scoreRaw(counts: CorrectCounts, config: ScoringConfig = DEFAULT_SCORING_CONFIG): RawScore {
  assertPositiveInt('mathTotal', config.mathTotal);
  assertPositiveInt('ctTotal', config.ctTotal);
  assertCount('mathCorrect', counts.mathCorrect, config.mathTotal);
  assertCount('ctCorrect', counts.ctCorrect, config.ctTotal);

  const mathPercent = (counts.mathCorrect / config.mathTotal) * 100;
  const ctPercent = (counts.ctCorrect / config.ctTotal) * 100;
  return {
    mathCorrect: counts.mathCorrect,
    ctCorrect: counts.ctCorrect,
    mathTotal: config.mathTotal,
    ctTotal: config.ctTotal,
    mathPercent,
    ctPercent,
    combinedPercent: (mathPercent + ctPercent) / 2,
    unofficial: true,
  };
}

/** Counts correct MCQ answers per section. OPEN questions are skipped. */
export function countCorrect(questions: readonly ScorableQuestion[], answers: AnswerValues): CorrectCounts {
  let mathCorrect = 0;
  let ctCorrect = 0;
  for (const q of questions) {
    if (q.kind !== 'MCQ') continue;
    if (answers[q.id] !== q.correctOptionId) continue;
    if (q.section === 'MATH') mathCorrect += 1;
    else ctCorrect += 1;
  }
  return { mathCorrect, ctCorrect };
}

/** Scores an attempt against its immutable question snapshot. */
export function scoreAttempt(
  questions: readonly ScorableQuestion[],
  answers: AnswerValues,
  config: ScoringConfig = DEFAULT_SCORING_CONFIG,
): AttemptScore {
  const raw = scoreRaw(countCorrect(questions, answers), config);
  const openResponses = questions
    .filter((q) => q.kind === 'OPEN')
    .map((q) => ({ questionId: q.id, response: answers[q.id] ?? null }));
  return { ...raw, openResponses };
}
