import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { QuestionBank } from "../features/admin/QuestionBank";
import { getQuestions } from "../features/admin/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/questions")({
  component: QuestionBank,
  loader: () => getQuestions(),
  ...routeStates(AdminShell),
});
