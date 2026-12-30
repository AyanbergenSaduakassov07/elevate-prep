import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { QuestionBank } from "../features/admin/QuestionBank";
import { getAdminQuestions } from "../data/admin-api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/questions")({
  component: QuestionBank,
  loader: () => getAdminQuestions(),
  ...routeStates(AdminShell),
});
