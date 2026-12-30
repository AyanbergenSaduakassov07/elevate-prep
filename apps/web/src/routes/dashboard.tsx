import { createFileRoute, redirect } from "@tanstack/react-router";
import { getDashboard } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { Dashboard } from "../features/progress/Dashboard";

export const Route = createFileRoute("/dashboard")({
  loader: async () => {
    const data = await getDashboard();
    // Asked once: new accounts, and older ones that have no date yet.
    if (data.isCandidate && !data.examDate) throw redirect({ to: "/onboarding" });
    return data;
  },
  component: () => <Dashboard data={Route.useLoaderData()} />,
  ...loadStates,
});
