/** Data access for admin screens. Swap the bodies for API calls; keep the signatures. */
import { EXAM_SPEC } from "../../data/exam-spec";
import { QUESTIONS, type Question, type SectionId } from "../../data/questions";

export type ContentStatus = "draft" | "in_review" | "published";
export type BankQuestion = Question & { readonly status: ContentStatus; readonly note?: string };

export const SECTION_NAMES: Record<SectionId, string> = { MATH: "Mathematics", CT: "Critical Thinking" };
export const STATUS_LABELS: Record<ContentStatus, string> = { draft: "Draft", in_review: "In review", published: "Published" };

/** Returns problems by field; an empty object means the question can be saved. */
export function questionErrors(q: Question): { stem?: string; options?: string; correct?: string; explanation?: string } {
  const errors: ReturnType<typeof questionErrors> = {};
  if (!q.stem.trim()) errors.stem = "Enter the question.";
  if (!q.explanation.trim()) errors.explanation = "Enter an explanation.";
  if (q.kind === "OPEN") return errors;
  const filled = q.options.filter((o) => o.text.trim());
  if (filled.length !== q.options.length || q.options.length < 4 || q.options.length > 5) errors.options = "Give 4 or 5 options and fill in each one.";
  if (!q.options.some((o) => o.id === q.correct)) errors.correct = "Choose one of the options as correct.";
  return errors;
}

export type ReviewAction = "submit" | "publish" | "return";
const TRANSITIONS: Record<ReviewAction, readonly [from: ContentStatus, to: ContentStatus]> = {
  submit: ["draft", "in_review"],
  publish: ["in_review", "published"],
  return: ["in_review", "draft"],
};

/** Ignores actions that do not apply to the current status. The server must enforce the same rule. */
export function applyReview(q: BankQuestion, action: ReviewAction, note = ""): BankQuestion {
  const [from, to] = TRANSITIONS[action];
  if (q.status !== from || (action === "return" && !note.trim())) return q;
  return { ...q, status: to, note: action === "return" ? note.trim() : undefined };
}

/** Selected question counts against the paper structure in the exam spec. */
export function paperCheck(selected: readonly Question[]) {
  return EXAM_SPEC.sections.map((s) => {
    const inSection = selected.filter((q) => q.section === s.id);
    const mcq = inSection.filter((q) => q.kind === "MCQ").length;
    const open = inSection.length - mcq;
    return { id: s.id, name: s.name, minutes: s.minutes, mcq, open, needMcq: s.mcq, needOpen: s.open, complete: mcq === s.mcq && open === s.open };
  });
}

export type Role = "student" | "editor" | "admin";
export interface User { readonly id: string; readonly name: string; readonly email: string; readonly role: Role; readonly active: boolean; readonly joined: string }
export interface Payment { readonly id: string; readonly userId: string; readonly plan: string; readonly amountKzt: number; readonly status: "paid" | "declined" | "pending"; readonly date: string }

const BANK: readonly BankQuestion[] = QUESTIONS.map((q, i) => ({ ...q, status: i % 4 === 2 ? "in_review" : i % 4 === 3 ? "draft" : "published" }));

const USERS: readonly User[] = [
  { id: "u1", name: "Sample Student", email: "student@example.com", role: "student", active: true, joined: "2026-11-20" },
  { id: "u2", name: "Sample Student Two", email: "student2@example.com", role: "student", active: false, joined: "2026-11-28" },
  { id: "u3", name: "Sample Editor", email: "editor@example.com", role: "editor", active: true, joined: "2026-11-02" },
  { id: "u4", name: "Sample Admin", email: "admin@example.com", role: "admin", active: true, joined: "2026-11-01" },
];

const PAYMENTS: readonly Payment[] = [
  { id: "MOCK-1003", userId: "u1", plan: "Mock pack", amountKzt: 24900, status: "paid", date: "2026-12-20" },
  { id: "MOCK-1002", userId: "u1", plan: "Mock pack", amountKzt: 24900, status: "declined", date: "2026-12-19" },
  { id: "MOCK-1001", userId: "u2", plan: "Season pass", amountKzt: 39900, status: "pending", date: "2026-12-01" },
];

export async function getQuestions(): Promise<readonly BankQuestion[]> {
  return BANK;
}
export async function getUsers(): Promise<readonly User[]> {
  return USERS;
}
export async function getPayments(): Promise<readonly (Payment & { email: string })[]> {
  return PAYMENTS.map((p) => ({ ...p, email: USERS.find((u) => u.id === p.userId)?.email ?? "unknown" }));
}
export async function getOverview() {
  return { questions: BANK, users: USERS, payments: PAYMENTS };
}
