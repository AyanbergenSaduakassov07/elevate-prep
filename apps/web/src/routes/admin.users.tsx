import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { Users } from "../features/admin/Users";
import { getAdminUsers } from "../data/admin-api";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/users")({
  head: () => ({ meta: [{ title: "Users · elevate prep" }] }),
  component: Users,
  loader: () => getAdminUsers(),
  ...routeStates(AdminShell),
});
