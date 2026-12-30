import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "../components/shells";
import { getSettings } from "../data/api";
import { Onboarding } from "../features/auth/Onboarding";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Set up profile · elevate prep" }] }),
  loader: () => getSettings(),
  component: Onboarding,
  ...routeStates(PublicShell),
});
