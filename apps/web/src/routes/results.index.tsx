import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Results } from "../features/results/Results";
import { getAttempts, getMocks } from "../data/api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/results/")({
  head: () => ({ meta: [{ title: "Results · elevate prep" }] }),
  component: Results,
  loader: async () => ({ attempts: await getAttempts(), mocks: await getMocks() }),
  ...routeStates(AppShell),
});
