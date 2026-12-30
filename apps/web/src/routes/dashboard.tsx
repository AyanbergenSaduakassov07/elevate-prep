import { createFileRoute } from "@tanstack/react-router";
import { getDashboard } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { Dashboard } from "../features/progress/Dashboard";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · elevate prep" }] }),
  loader: () => getDashboard(),
  component: () => <Dashboard data={Route.useLoaderData()} />,
  ...loadStates,
});
