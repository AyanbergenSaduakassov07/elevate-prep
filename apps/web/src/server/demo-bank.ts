/** Sample question bank for the staff screens. Server only: it carries keys. */
import type { BankQuestion } from "../features/admin/data.ts";
import { QUESTIONS } from "./demo-questions.ts";

export const BANK: readonly BankQuestion[] = QUESTIONS.map((q, i) => ({ ...q, status: i % 4 === 2 ? "in_review" : i % 4 === 3 ? "draft" : "published" }));
