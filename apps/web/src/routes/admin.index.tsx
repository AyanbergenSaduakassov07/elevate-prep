import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { AdminDashboard } from "../features/admin/AdminDashboard";
import { getOverview } from "../features/admin/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
  loader: () => getOverview(),
  ...routeStates(AdminShell),
});
