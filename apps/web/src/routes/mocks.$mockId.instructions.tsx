import { createFileRoute } from "@tanstack/react-router";
import { Instructions } from "../features/mocks/Instructions";
import { loadMock, mockStates } from "../features/mocks/states";

export const Route = createFileRoute("/mocks/$mockId/instructions")({
  head: () => ({ meta: [{ title: "Mock instructions · elevate prep" }] }),
  loader: loadMock,
  component: () => {
    const mock = Route.useLoaderData();
    return <Instructions key={mock.id} mock={mock} />;
  },
  ...mockStates,
});
