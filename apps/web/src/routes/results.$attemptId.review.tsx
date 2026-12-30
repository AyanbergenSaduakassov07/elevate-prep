import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { QuestionReview } from "../features/results/QuestionReview";
import { getReview } from "../data/api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/results/$attemptId/review")({
  head: () => ({ meta: [{ title: "Question review · elevate prep" }] }),
  component: QuestionReview,
  loader: ({ params }) => getReview({ data: params.attemptId }),
  ...routeStates(AppShell),
});
