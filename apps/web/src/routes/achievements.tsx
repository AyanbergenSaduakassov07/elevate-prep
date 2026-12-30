import { createFileRoute } from "@tanstack/react-router";
import { getAchievements } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { Achievements } from "../features/progress/Achievements";

export const Route = createFileRoute("/achievements")({
  head: () => ({ meta: [{ title: "Achievements · elevate prep" }] }),
  loader: () => getAchievements(),
  component: () => <Achievements data={Route.useLoaderData()} />,
  ...loadStates,
});
