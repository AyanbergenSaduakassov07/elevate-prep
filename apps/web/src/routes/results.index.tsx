import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Results } from "../features/results/Results";
import { getAttempts } from "../features/results/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/results/")({
  component: Results,
  loader: () => getAttempts(),
  ...routeStates(AppShell),
});
