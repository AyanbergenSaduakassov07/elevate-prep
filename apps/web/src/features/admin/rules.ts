/** Input rules of the admin screens. The server validates with the same schemas. */
import { z } from "zod";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { SectionId } from "../../data/questions";

export type ContentStatus = "draft" | "review" | "published" | "archived";
export const SECTION_NAMES: Record<SectionId, string> = { MATH: "Mathematics", CT: "Critical Thinking" };
export const STATUS_LABELS: Record<ContentStatus, string> = { draft: "Draft", review: "In review", published: "Published", archived: "Archived" };
export const LETTERS = ["A", "B", "C", "D", "E"] as const;

export const questionInput = z.object({
  questionId: z.uuid().optional(),
  baseVersionId: z.uuid().optional(),
  baseHash: z.string().max(64).optional(),
  section: z.enum(["MATH", "CT"]),
  kind: z.enum(["MCQ", "OPEN"]),
  topic: z.string().trim().min(1, "Enter a topic.").max(100),
  difficulty: z.number().int().min(1).max(5),
  passageTitle: z.string().trim().max(200),
  passage: z.string().trim().max(20_000),
  stem: z.string().trim().min(1, "Enter the question.").max(20_000),
  explanation: z.string().trim().min(1, "Enter an explanation.").max(20_000),
  options: z.array(z.string().trim().max(2000)).max(5),
  correct: z.string().max(1),
}).superRefine((q, ctx) => {
  if (q.kind === "OPEN") return;
  if (q.options.length < 4 || q.options.some((o) => !o)) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Give 4 or 5 options and fill in each one." });
  }
  if (!LETTERS.slice(0, q.options.length).some((l) => l === q.correct)) {
    ctx.addIssue({ code: "custom", path: ["correct"], message: "Choose one of the options as correct." });
  }
});
export type QuestionInput = z.infer<typeof questionInput>;

/** The first problem of each field; an empty object means the question can be saved. */
export function questionErrors(q: QuestionInput): Partial<Record<keyof QuestionInput, string>> {
  const issues = questionInput.safeParse(q).error?.issues ?? [];
  return Object.fromEntries(issues.toReversed().map((i) => [i.path[0], i.message]));
}

export const reviewInput = z.object({
  versionId: z.uuid(), contentHash: z.string().max(64), step: z.enum(["submit", "publish", "return"]), note: z.string().trim().max(1000),
});

const minutes = z.number("Enter the minutes.").int("Use whole minutes.").min(1, "At least 1 minute.").max(240, "At most 240 minutes.");
export const mockInput = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(200),
  code: z.string().regex(/^[a-z0-9][a-z0-9-]{0,99}$/, "Use lower-case letters, digits and hyphens."),
  isFree: z.boolean(),
  mathMinutes: minutes,
  ctMinutes: minutes,
  versionIds: z.array(z.uuid()).min(1, "Choose questions.").max(200).refine((ids) => new Set(ids).size === ids.length, "A question is chosen twice."),
});

export const archiveInput = z.object({ versionId: z.uuid() });

export const grantInput = z.object({
  requestId: z.uuid(),
  userId: z.uuid(),
  examTemplateId: z.uuid().nullable(),
  credits: z.number("Enter a number.").int("Enter a whole number.").min(1, "At least 1.").max(100, "At most 100."),
  reason: z.string().trim().min(1, "A reason is required.").max(500),
});

const reason = z.string().trim().min(1, "A reason is required.").max(500);
export const revokeInput = z.object({ entitlementId: z.uuid(), reason });

export const ROLES = ["student", "content_admin", "admin"] as const;
export const ORDER_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"] as const;
const search = z.string().trim().max(200).optional().catch(undefined);
export const userFilter = z.object({ search, role: z.enum(ROLES).optional().catch(undefined) });
export const orderFilter = z.object({ search, status: z.enum(ORDER_STATUSES).optional().catch(undefined) });

/** Selected question counts against the paper structure in the exam spec. */
export function paperCheck(selected: readonly { section: SectionId; kind: "MCQ" | "OPEN" }[]) {
  return EXAM_SPEC.sections.map((s) => {
    const inSection = selected.filter((q) => q.section === s.id);
    const mcq = inSection.filter((q) => q.kind === "MCQ").length;
    const open = inSection.length - mcq;
    return { id: s.id, name: s.name, minutes: s.minutes, mcq, open, needMcq: s.mcq, needOpen: s.open, complete: mcq === s.mcq && open === s.open };
  });
}
