import { createFileRoute } from "@tanstack/react-router";
import { getAchievements } from "../data/student-api";
import { loadStates } from "../features/mocks/states";
import { Achievements } from "../features/progress/Achievements";

export const Route = createFileRoute("/achievements")({
  loader: () => getAchievements(),
  component: () => <Achievements data={Route.useLoaderData()} />,
  ...loadStates,
});
