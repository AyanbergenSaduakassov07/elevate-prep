import { useState } from "react";
import { AppShell } from "../../components/shells";
import { Button, EmptyState, LinkButton, PageHeader } from "../../components/ui";
import type { Mock } from "../../data/student-api";
import { AttemptActions } from "./AttemptActions";
import { AccessBadges } from "./parts";

const FILTERS = {
  All: () => true,
  "Not started": (m: Mock) => m.status === "not_started" && m.access !== "locked",
  Completed: (m: Mock) => m.status === "completed",
  Locked: (m: Mock) => m.access === "locked",
} as const;
type Filter = keyof typeof FILTERS;

export function MockCatalog({ mocks }: { mocks: readonly Mock[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const shown = mocks.filter(FILTERS[filter]);
  return (
    <AppShell>
      <PageHeader title="mock exams" lead="Mathematics and Critical Thinking, one section after the other, against the clock." />
      <div role="group" aria-label="Filter mock exams" className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as Filter[]).map((f) => (
          <Button key={f} variant={f === filter ? "primary" : "secondary"} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</Button>
        ))}
      </div>
      <p role="status" className="mt-3 text-sm text-muted">Showing {shown.length} of {mocks.length}</p>
      {shown.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="No mocks here" action={filter !== "All" && <Button variant="secondary" onClick={() => setFilter("All")}>Show all</Button>} />
        </div>
      ) : (
        <ol className="mt-2 border-t-2 border-slate">
          {shown.map((mock) => (
            <li key={mock.id} className="grid gap-3 border-b border-line py-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <h2 className="text-lg">{mock.title}</h2>
                <p className="mt-1 mb-3 max-w-xl text-sm text-muted">{mock.summary}</p>
                <AccessBadges mock={mock} />
              </div>
              <div className="flex flex-wrap gap-2">
                <AttemptActions mock={mock} unlockLabel={`Unlock ${mock.title}`} />
                {mock.access !== "locked" && (
                  <LinkButton to="/mocks/$mockId" params={{ mockId: mock.id }} variant="ghost" aria-label={`View details: ${mock.title}`}>View details</LinkButton>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </AppShell>
  );
}
