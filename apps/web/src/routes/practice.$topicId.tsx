import { createFileRoute, notFound } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { EmptyState, LinkButton } from "../components/ui";
import { getPracticeSet } from "../data/api";
import { loadStates } from "../features/mocks/states";
import { PracticeSession } from "../features/practice/PracticeSession";

export const Route = createFileRoute("/practice/$topicId")({
  head: () => ({ meta: [{ title: "Practice set · elevate prep" }] }),
  loader: async ({ params }) => {
    const set = await getPracticeSet({ data: params.topicId });
    if (!set) throw notFound();
    return set;
  },
  component: SessionRoute,
  ...loadStates,
  notFoundComponent: () => (
    <AppShell>
      <EmptyState title="Topic not found" action={<LinkButton to="/practice">Back to practice</LinkButton>} />
    </AppShell>
  ),
});

function SessionRoute() {
  const set = Route.useLoaderData();
  // Keyed so moving between topics starts a fresh session.
  return <PracticeSession key={set.id} set={set} />;
}
