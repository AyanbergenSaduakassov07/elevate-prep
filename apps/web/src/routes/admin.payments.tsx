import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { Payments } from "../features/admin/Payments";
import { getPayments } from "../features/admin/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/payments")({
  component: Payments,
  loader: () => getPayments(),
  ...routeStates(AdminShell),
});
