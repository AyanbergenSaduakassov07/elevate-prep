import { useRouter } from "@tanstack/react-router";
import type { ComponentType, ReactNode } from "react";
import { Button, EmptyState } from "../../components/ui";

type Shell = ComponentType<{ children: ReactNode }>;

/** Loading and error screens for a route with a loader. Also used by admin and account routes. */
export function routeStates(Shell: Shell) {
  return {
    pendingComponent: () => (
      <Shell><p role="status" className="py-10 text-center text-muted">Loading…</p></Shell>
    ),
    errorComponent: () => <Shell><LoadError /></Shell>,
  };
}

function LoadError() {
  const router = useRouter();
  return (
    <div role="alert">
      <EmptyState title="This page could not be loaded" action={<Button onClick={() => router.invalidate()}>Try again</Button>}>
        Check your connection and try again.
      </EmptyState>
    </div>
  );
}
