import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Analytics } from "../features/results/Analytics";
import { getAnalytics } from "../data/api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/analytics")({
  head: () => ({ meta: [{ title: "Analytics · elevate prep" }] }),
  component: Analytics,
  loader: () => getAnalytics(),
  ...routeStates(AppShell),
});
