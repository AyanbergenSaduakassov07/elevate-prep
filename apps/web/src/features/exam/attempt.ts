/** Device-local attempt state for the demo workspace. A real attempt is owned by the server. */
import { checkDeadline, computeDeadline, submitAttempt, type Submission } from "@elevate/domain";

export interface Highlight { readonly para: number; readonly start: number; readonly end: number }

export interface Attempt {
  readonly version: 1;
  readonly phase: "question" | "review" | "break" | "submitted";
  readonly section: number;
  readonly index: number;
  readonly deadlineMs: number;
  readonly answers: Readonly<Record<string, string>>;
  readonly flags: readonly string[];
  readonly eliminated: Readonly<Record<string, readonly string[]>>;
  readonly notes: Readonly<Record<string, string>>;
  readonly highlights: Readonly<Record<string, readonly Highlight[]>>;
  readonly submission: Submission | null;
}

export interface Plan { readonly sectionMinutes: readonly number[]; readonly sectionSizes: readonly number[] }

export type Action =
  | { type: "goto"; index: number }
  | { type: "review" }
  | { type: "finishSection"; now: number }
  | { type: "startSection"; now: number }
  | { type: "tick"; now: number }
  | { type: "answer"; id: string; value: string }
  | { type: "flag"; id: string }
  | { type: "eliminate"; id: string; option: string }
  | { type: "note"; id: string; text: string }
  | { type: "highlight"; id: string; mark: Highlight }
  | { type: "unhighlight"; id: string; mark: Highlight };

const deadlineFor = (plan: Plan, section: number, now: number) => computeDeadline(now, (plan.sectionMinutes[section] ?? 60) * 60_000);

export function newAttempt(plan: Plan, now: number): Attempt {
  return { version: 1, phase: "question", section: 0, index: 0, deadlineMs: deadlineFor(plan, 0, now), answers: {}, flags: [], eliminated: {}, notes: {}, highlights: {}, submission: null };
}

const toggle = (list: readonly string[], item: string) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

/** Ends the current section: the next one waits to be started, the last one submits. */
function closeSection(a: Attempt, plan: Plan, now: number): Attempt {
  if (a.section < plan.sectionSizes.length - 1) return { ...a, phase: "break" };
  const result = submitAttempt({ state: "IN_PROGRESS", deadlineMs: a.deadlineMs, submission: null }, { idempotencyKey: `local-${a.deadlineMs}`, serverNowMs: now });
  return result.kind === "SUBMITTED" ? { ...a, phase: "submitted", submission: result.attempt.submission } : a;
}

export function reduce(a: Attempt, action: Action, plan: Plan): Attempt {
  if (a.phase === "submitted") return a;
  if (action.type === "startSection") {
    if (a.phase !== "break") return a;
    const section = a.section + 1;
    return { ...a, section, index: 0, phase: "question", deadlineMs: deadlineFor(plan, section, action.now) };
  }
  if (a.phase === "break") return a;
  switch (action.type) {
    case "tick":
      return checkDeadline({ deadlineMs: a.deadlineMs, serverNowMs: action.now }).acceptsWrites ? a : closeSection(a, plan, action.now);
    case "finishSection":
      return closeSection(a, plan, action.now);
    case "goto": {
      const size = plan.sectionSizes[a.section] ?? 0;
      return action.index >= 0 && action.index < size ? { ...a, index: action.index, phase: "question" } : a;
    }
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

export const storageKey = (mockId: string) => `elevate.attempt.${mockId}`;

/** Returns null for anything that is not a usable saved attempt. */
export function parseAttempt(raw: string | null): Attempt | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Attempt> | null;
    return v?.version === 1 && typeof v.deadlineMs === "number" && typeof v.phase === "string" && v.answers ? (v as Attempt) : null;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
