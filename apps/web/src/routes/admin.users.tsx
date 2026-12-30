import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "../components/shells";
import { Users } from "../features/admin/Users";
import { getUsers } from "../features/admin/data";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/admin/users")({
  component: Users,
  loader: () => getUsers(),
  ...routeStates(AdminShell),
});
