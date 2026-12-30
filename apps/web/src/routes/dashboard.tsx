import { createFileRoute } from "@tanstack/react-router";
import { getDashboard } from "../data/student-api";
import { loadStates } from "../features/mocks/states";
import { Dashboard } from "../features/progress/Dashboard";

export const Route = createFileRoute("/dashboard")({
  loader: () => getDashboard(),
  component: () => <Dashboard data={Route.useLoaderData()} />,
  ...loadStates,
});
