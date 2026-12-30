/**
 * What one tab holds for the current section: the candidate's marks and the ops not yet
 * acknowledged. The server owns time, phase, accepted answers and scoring.
 */
import type { AnswerOp, ExamQuestionView, SavedAnswer } from "../../data/types";

export interface Highlight { readonly para: number; readonly start: number; readonly end: number }

export interface Attempt {
  readonly phase: "question" | "review";
  readonly index: number;
  readonly answers: Readonly<Record<string, string>>;
  readonly flags: readonly string[];
  readonly eliminated: Readonly<Record<string, readonly string[]>>;
  readonly notes: Readonly<Record<string, string>>;
  readonly highlights: Readonly<Record<string, readonly Highlight[]>>;
}

export type Marks = Pick<Attempt, "notes" | "highlights">;

export type Action =
  | { type: "goto"; index: number }
  | { type: "review" }
  | { type: "answer"; id: string; value: string }
  | { type: "flag"; id: string }
  | { type: "eliminate"; id: string; option: string }
  | { type: "note"; id: string; text: string }
  | { type: "highlight"; id: string; mark: Highlight }
  | { type: "unhighlight"; id: string; mark: Highlight };

/** Server answers, overlaid with ops this device has not had acknowledged yet. */
export function newAttempt(
  section: number, saved: readonly SavedAnswer[], pending: readonly AnswerOp[], marks: Marks = { notes: {}, highlights: {} },
): Attempt {
  const byPosition = new Map(saved.map((a) => [a.position, a]));
  for (const op of pending) if (op.sectionPosition === section) byPosition.set(op.position, op);
  const answers: Record<string, string> = {};
  const eliminated: Record<string, readonly string[]> = {};
  const flags: string[] = [];
  for (const a of byPosition.values()) {
    const id = `${section}:${a.position}`;
    const value = a.selectedLabel ?? a.openText;
    if (value !== null) answers[id] = value;
    if (a.eliminated.length) eliminated[id] = [...a.eliminated];
    if (a.flagged) flags.push(id);
  }
  return { phase: "question", index: 0, answers, flags, eliminated, notes: marks.notes, highlights: marks.highlights };
}

/**
 * Ops refused after a takeover, rewritten as new writes. A question the server already holds an
 * answer for keeps it: replaying over it could undo what the other device did.
 */
export function reissue(refused: readonly AnswerOp[], section: number, saved: readonly SavedAnswer[], lastSeq: number): AnswerOp[] {
  const answered = new Set(saved.filter((a) => (a.selectedLabel ?? a.openText) !== null).map((a) => a.position));
  return refused
    .filter((op) => op.sectionPosition === section && !answered.has(op.position))
    .map((op, i) => ({ ...op, clientSeq: lastSeq + 1 + i, opId: crypto.randomUUID() }));
}

export type Place = Pick<Attempt, "phase" | "index">;

/** Where the candidate was before a reload; anything that does not fit this section is ignored. */
export function restorePlace(a: Attempt, place: Place | null, size: number): Attempt {
  if (!place || !Number.isInteger(place.index) || place.index < 0 || place.index >= size) return a;
  return { ...a, index: place.index, phase: place.phase === "review" ? "review" : "question" };
}

export function answerOf(a: Attempt, section: number, question: ExamQuestionView): SavedAnswer {
  const value = a.answers[question.id] ?? null;
  return {
    position: question.position,
    selectedLabel: question.kind === "MCQ" ? value : null,
    openText: question.kind === "OPEN" ? value : null,
    flagged: a.flags.includes(question.id),
    eliminated: [...(a.eliminated[question.id] ?? [])],
  };
}

const toggle = (list: readonly string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

export function reduce(a: Attempt, action: Action, size: number): Attempt {
  switch (action.type) {
    case "goto":
      return action.index >= 0 && action.index < size ? { ...a, index: action.index, phase: "question" } : a;
    case "review":
      return { ...a, phase: "review" };
    case "answer":
      return {
        ...a,
        answers: { ...a.answers, [action.id]: action.value },
        eliminated: { ...a.eliminated, [action.id]: (a.eliminated[action.id] ?? []).filter((o) => o !== action.value) },
      };
    case "flag":
      return { ...a, flags: toggle(a.flags, action.id) };
    case "eliminate": {
      const answers = { ...a.answers };
      if (answers[action.id] === action.option) delete answers[action.id];
      return { ...a, answers, eliminated: { ...a.eliminated, [action.id]: toggle(a.eliminated[action.id] ?? [], action.option) } };
    }
    case "note":
      return { ...a, notes: { ...a.notes, [action.id]: action.text } };
    case "highlight": {
      const { mark } = action;
      const others = (a.highlights[action.id] ?? []).filter((h) => h.para !== mark.para || h.end <= mark.start || h.start >= mark.end);
      return { ...a, highlights: { ...a.highlights, [action.id]: [...others, mark] } };
    }
    case "unhighlight": {
      const rest = (a.highlights[action.id] ?? []).filter((h) => h.para !== action.mark.para || h.start !== action.mark.start);
      return { ...a, highlights: { ...a.highlights, [action.id]: rest } };
    }
  }
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
