import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Purchases } from "../features/account/Purchases";
import { getOrders } from "../features/account/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/purchases")({
  component: Purchases,
  loader: () => getOrders(),
  ...routeStates(AppShell),
});
