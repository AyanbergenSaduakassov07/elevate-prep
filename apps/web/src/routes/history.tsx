import { createFileRoute } from "@tanstack/react-router";
import { getHistory } from "../data/student-api";
import { loadStates } from "../features/mocks/states";
import { History } from "../features/progress/History";

export const Route = createFileRoute("/history")({
  loader: () => getHistory(),
  component: () => <History data={Route.useLoaderData()} />,
  ...loadStates,
});
