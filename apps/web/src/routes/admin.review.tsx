import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { ContentReview } from "../features/admin/ContentReview";
import { getAdminQuestions } from "../data/api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/review")({
  component: ContentReview,
  loader: () => getAdminQuestions(),
  ...routeStates(AdminShell),
});
