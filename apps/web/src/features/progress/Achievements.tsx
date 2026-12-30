import { Star } from "../../components/brand";
import { AppShell } from "../../components/shells";
import { Badge, Card, EmptyState, LinkButton, PageHeader, Progress, SampleNote, Stat } from "../../components/ui";
import type { Achievements as Data } from "../../data/student-api";
import { formatDay } from "../practice/parts";

export function Achievements({ data }: { data: Data }) {
  const { student, achievements } = data;
  const earned = achievements.filter((a) => a.earned);
  const open = achievements.filter((a) => !a.earned);
  return (
    <AppShell>
      <PageHeader title="achievements" lead="Milestones from your preparation. Work at your own pace." actions={<LinkButton to="/practice" variant="secondary">Practise</LinkButton>} />
      <SampleNote />
      <div className="mt-6 space-y-8">
        <div className="grid gap-6 border-y border-line py-5 sm:grid-cols-3">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Level {student.level}</p>
            <Progress value={(student.xp / student.xpForNext) * 100} label={`${student.xp} of ${student.xpForNext} XP`} />
          </div>
          <Stat label="Study streak" value={`${student.streakDays} days`} hint="Rest days are part of preparing." />
          <Stat label="Earned" value={`${earned.length} / ${achievements.length}`} />
        </div>
        {achievements.length === 0 ? (
          <EmptyState title="No achievements yet">Milestones appear here once they are published.</EmptyState>
        ) : (
          ([["Earned", earned], ["Still ahead", open]] as const).map(([title, list]) => list.length > 0 && (
            <section key={title} aria-label={title}>
              <h2 className="mb-4 text-base">{title}</h2>
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((a) => (
                  <li key={a.id}>
                    <Card as="div" className="h-full">
                      <Star className={`mb-3 size-8 ${a.earned ? "text-slate" : "text-control"}`} />
                      <h3 className="text-sm">{a.name}</h3>
                      <p className="mt-1 mb-3 text-sm text-muted">{a.detail}</p>
                      {a.earned ? <Badge tone="lime">Earned {formatDay(a.earned)}</Badge> : <Badge>Not earned yet</Badge>}
                    </Card>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </AppShell>
  );
}
