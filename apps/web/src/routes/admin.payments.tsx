import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { Payments } from "../features/admin/Payments";
import { getAdminPayments } from "../data/admin-api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/payments")({
  head: () => ({ meta: [{ title: "Payments · elevate prep" }] }),
  component: Payments,
  loader: () => getAdminPayments(),
  ...routeStates(AdminShell),
});
