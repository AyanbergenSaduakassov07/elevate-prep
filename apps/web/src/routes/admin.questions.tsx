import { createFileRoute } from "@tanstack/react-router";
import { QuestionBank } from "../features/admin/QuestionBank";

export const Route = createFileRoute("/admin/questions")({ component: QuestionBank });
