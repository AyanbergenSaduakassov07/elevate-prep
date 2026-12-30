import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { AdminDashboard } from "../features/admin/AdminDashboard";
import { getAdminOverview } from "../data/api";
import { SAMPLE } from "../features/admin/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
  loader: async () => ({ ...await getAdminOverview(), ...SAMPLE }),
  ...routeStates(AdminShell),
});
