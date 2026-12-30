import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { AdminDashboard } from "../features/admin/AdminDashboard";
import { getAdminOverview } from "../data/admin-api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin overview · elevate prep" }] }),
  component: AdminDashboard,
  loader: () => getAdminOverview(),
  ...routeStates(AdminShell),
});
