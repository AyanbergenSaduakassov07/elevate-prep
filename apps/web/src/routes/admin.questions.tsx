import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { QuestionBank } from "../features/admin/QuestionBank";
import { getAdminQuestions } from "../data/admin-api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/questions")({
  head: () => ({ meta: [{ title: "Question bank · elevate prep" }] }),
  component: QuestionBank,
  loader: () => getAdminQuestions(),
  ...routeStates(AdminShell),
});
