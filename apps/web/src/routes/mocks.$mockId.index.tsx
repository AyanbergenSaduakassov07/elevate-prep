import { createFileRoute } from "@tanstack/react-router";
import { MockDetail } from "../features/mocks/MockDetail";
import { loadMock, mockStates } from "../features/mocks/states";

export const Route = createFileRoute("/mocks/$mockId/")({
  loader: loadMock,
  component: () => {
    const mock = Route.useLoaderData();
    return <MockDetail key={mock.id} mock={mock} />;
  },
  ...mockStates,
});
