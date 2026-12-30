import { notFound, useRouter } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { Button, EmptyState, LinkButton } from "../../components/ui";
import { getMock } from "../../data/api";

function Loading() {
  return (
    <AppShell>
      <div role="status" className="space-y-4">
        <p className="text-muted">Loading…</p>
        <div aria-hidden="true" className="h-8 w-2/3 max-w-sm rounded-[6px] bg-sunken" />
        <div aria-hidden="true" className="h-40 rounded-[8px] bg-sunken" />
      </div>
    </AppShell>
  );
}

function Failed() {
  const router = useRouter();
  return (
    <AppShell>
      <div role="alert">
        <EmptyState title="This page did not load" action={<Button onClick={() => void router.invalidate()}>Try again</Button>}>
          Check your connection and try again.
        </EmptyState>
      </div>
    </AppShell>
  );
}

function MockNotFound() {
  return (
    <AppShell>
      <EmptyState title="Mock not found" action={<LinkButton to="/mocks">Back to mock exams</LinkButton>} />
    </AppShell>
  );
}

export const loadStates = { pendingComponent: Loading, errorComponent: Failed };
export const mockStates = { ...loadStates, notFoundComponent: MockNotFound };

export async function loadMock({ params }: { params: { mockId: string } }) {
  const mock = await getMock({ data: params.mockId });
  if (!mock) throw notFound();
  return mock;
}
