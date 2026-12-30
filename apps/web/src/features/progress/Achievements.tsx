import { AppShell } from "../../components/shells";
import { Badge, Card, PageHeader, Progress } from "../../components/ui";
import type { getAchievements } from "../../data/api";

export function Achievements({ data }: { data: Awaited<ReturnType<typeof getAchievements>> }) {
  return (
    <AppShell>
      <PageHeader title="achievements" lead="Milestones from your preparation. Work at your own pace." />
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {data.map((a) => (
          <li key={a.code} className="grid">
            <Card>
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
