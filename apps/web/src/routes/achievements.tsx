import { createFileRoute } from "@tanstack/react-router";
import { ACHIEVEMENTS, STUDENT } from "../data/sample";
import { loadStates } from "../features/mocks/states";
import { Achievements } from "../features/progress/Achievements";

export const Route = createFileRoute("/achievements")({
  loader: () => ({ student: STUDENT, achievements: ACHIEVEMENTS }),
  component: () => <Achievements data={Route.useLoaderData()} />,
  ...loadStates,
});
