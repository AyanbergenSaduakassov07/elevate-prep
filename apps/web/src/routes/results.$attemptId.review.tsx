import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { QuestionReview } from "../features/results/QuestionReview";
import { getReview } from "../features/results/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/results/$attemptId/review")({
  component: QuestionReview,
  loader: ({ params }) => getReview(params.attemptId),
  ...routeStates(AppShell),
});
