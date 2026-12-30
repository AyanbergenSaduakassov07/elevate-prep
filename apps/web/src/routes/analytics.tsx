import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Analytics } from "../features/results/Analytics";
import { getAnalytics } from "../features/results/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/analytics")({
  component: Analytics,
  loader: () => getAnalytics(),
  ...routeStates(AppShell),
});
