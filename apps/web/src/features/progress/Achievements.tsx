import { AppShell } from "../../components/shells";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Progress } from "../../components/ui";
import type { getAchievements } from "../../data/api";
import { Medal } from "./art";

export function Achievements({ data }: { data: Awaited<ReturnType<typeof getAchievements>> }) {
  return (
    <AppShell>
      <PageHeader title="achievements" lead="Milestones from your preparation. Work at your own pace." />
      {data.every((a) => a.progress < a.target) && (
        <div className="mt-6">
          <EmptyState title="Nothing earned yet" action={<LinkButton to="/mocks" variant="secondary">Go to the mock exam</LinkButton>}>
            Finish a mock to earn your first achievement. Each milestone below shows how far you are.
          </EmptyState>
        </div>
      )}
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {data.map((a) => (
          <li key={a.code} className="grid">
            <Card>
              <Medal earned={a.progress >= a.target} className="mb-3 size-14" />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base">{a.title}</h2>
                <Badge tone={a.progress >= a.target ? "ok" : "neutral"}>{a.progress >= a.target ? "Earned" : `${a.progress} of ${a.target}`}</Badge>
              </div>
              <p className="mt-1 mb-3 text-sm text-muted">{a.detail}</p>
              <Progress value={(a.progress / a.target) * 100} label={`${a.title} progress`} showValue={false} />
            </Card>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
