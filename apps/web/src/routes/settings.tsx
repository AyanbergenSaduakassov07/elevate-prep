import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { Settings } from "../features/account/Settings";
import { getMe } from "../data/api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/settings")({
  component: Settings,
  loader: async () => { const me = await getMe(); return { fullName: me.name, email: me.email, city: "", timeZone: "Asia/Almaty" }; },
  ...routeStates(AppShell),
});
