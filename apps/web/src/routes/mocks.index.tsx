import { createFileRoute } from "@tanstack/react-router";
import { getMocks } from "../data/student-api";
import { MockCatalog } from "../features/mocks/MockCatalog";
import { loadStates } from "../features/mocks/states";

export const Route = createFileRoute("/mocks/")({
  loader: () => getMocks(),
  component: () => <MockCatalog mocks={Route.useLoaderData()} />,
  ...loadStates,
});
