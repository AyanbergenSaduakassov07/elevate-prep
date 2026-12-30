import { createFileRoute } from "@tanstack/react-router";
import { getMistakes } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { Mistakes } from "../features/practice/Mistakes";

export const Route = createFileRoute("/mistakes")({
  head: () => ({ meta: [{ title: "Mistakes · elevate prep" }] }),
  loader: () => getMistakes(),
  component: () => <Mistakes data={Route.useLoaderData()} />,
  ...loadStates,
});
