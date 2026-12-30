import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { ExamBuilder } from "../features/admin/ExamBuilder";
import { getQuestions } from "../features/admin/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/exams")({
  component: ExamBuilder,
  loader: () => getQuestions(),
  ...routeStates(AdminShell),
});
