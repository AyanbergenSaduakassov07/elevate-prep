import { createFileRoute } from "@tanstack/react-router";
import { ExamBuilder } from "../features/admin/ExamBuilder";

export const Route = createFileRoute("/admin/exams")({ component: ExamBuilder });
