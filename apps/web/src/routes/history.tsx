import { createFileRoute } from "@tanstack/react-router";
import { getHistory } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { History } from "../features/progress/History";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "History · elevate prep" }] }),
  loader: () => getHistory(),
  component: () => <History data={Route.useLoaderData()} />,
  ...loadStates,
});
