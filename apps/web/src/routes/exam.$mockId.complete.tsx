import { createFileRoute } from "@tanstack/react-router";
import { ExamComplete } from "../features/exam/ExamComplete";

export const Route = createFileRoute("/exam/$mockId/complete")({ component: ExamComplete });
