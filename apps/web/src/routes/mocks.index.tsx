import { createFileRoute } from "@tanstack/react-router";
import { getMocks } from "../data/api";
import { MockCatalog } from "../features/mocks/MockCatalog";
import { loadStates } from "../features/mocks/states";

export const Route = createFileRoute("/mocks/")({
  head: () => ({ meta: [{ title: "Mock exams · elevate prep" }] }),
  loader: () => getMocks(),
  component: () => <MockCatalog mocks={Route.useLoaderData()} />,
  ...loadStates,
});
