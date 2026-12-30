import { createFileRoute } from "@tanstack/react-router";
import { Readiness } from "../features/mocks/Readiness";
import { loadMock, mockStates } from "../features/mocks/states";

export const Route = createFileRoute("/mocks/$mockId/readiness")({
  head: () => ({ meta: [{ title: "Device check · elevate prep" }] }),
  loader: loadMock,
  component: () => {
    const mock = Route.useLoaderData();
    return <Readiness key={mock.id} mock={mock} />;
  },
  ...mockStates,
});
