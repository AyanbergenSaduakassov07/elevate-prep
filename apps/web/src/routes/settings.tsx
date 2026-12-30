import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Settings } from "../features/account/Settings";
import { getSettings } from "../data/api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/settings")({
  component: Settings,
  loader: () => getSettings(),
  ...routeStates(AppShell),
});
