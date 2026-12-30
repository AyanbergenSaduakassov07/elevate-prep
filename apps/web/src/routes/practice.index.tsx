import { createFileRoute } from "@tanstack/react-router";
import { getPracticeOverview } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { PracticeHome } from "../features/practice/PracticeHome";

export const Route = createFileRoute("/practice/")({
  head: () => ({ meta: [{ title: "Practice · elevate prep" }] }),
  loader: () => getPracticeOverview(),
  component: () => <PracticeHome data={Route.useLoaderData()} />,
  ...loadStates,
});
