import { createFileRoute } from "@tanstack/react-router";
import { getMistakes } from "../data/student-api";
import { loadStates } from "../features/mocks/states";
import { Mistakes } from "../features/practice/Mistakes";

export const Route = createFileRoute("/mistakes")({
  loader: () => getMistakes(),
  component: () => <Mistakes mistakes={Route.useLoaderData()} />,
  ...loadStates,
});
