import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { ContentReview } from "../features/admin/ContentReview";
import { getAdminQuestions } from "../data/admin-api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/review")({
  head: () => ({ meta: [{ title: "Content review · elevate prep" }] }),
  component: ContentReview,
  loader: () => getAdminQuestions(),
  ...routeStates(AdminShell),
});
