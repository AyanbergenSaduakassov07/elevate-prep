import { getRouteApi, Link } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader, Progress, SampleNote } from "../../components/ui";
import { weakestTopics } from "./data";

const route = getRouteApi("/analytics");
const SECTIONS = [["MATH", "Mathematics"], ["CT", "Critical Thinking"]] as const;

export function Analytics() {
  const { attempts, topics } = route.useLoaderData();
  if (!attempts.length && !topics.length) {
    return (
      <AppShell>
        <PageHeader title="Subject analytics" />
        <EmptyState title="Nothing to analyse yet" action={<LinkButton to="/practice">Start practising</LinkButton>}>
          Answer practice questions or finish a mock to see topic mastery.
        </EmptyState>
      </AppShell>
    );
  }
  return (
    <AppShell>
      <PageHeader title="Subject analytics" lead="Where your practice is strong and where to spend time next." />
      <div className="grid gap-6">
        <SampleNote />
        <Card>
          <CardTitle>Score history</CardTitle>
          {/* Each bar carries its own text value, so the chart reads the same without sight or colour. */}
          <ol className="grid gap-5">
            {[...attempts].reverse().map((a) => (
              <li key={a.id} className="grid gap-2 sm:grid-cols-[12rem_1fr_1fr] sm:items-end sm:gap-6">
                <p className="text-sm font-semibold">{a.title}<span className="block font-normal text-muted">{a.date}</span></p>
                <Progress label="Mathematics" value={a.score.mathPercent} />
                <Progress label="Critical Thinking" value={a.score.ctPercent} />
              </li>
            ))}
          </ol>
        </Card>
        <Card>
          <CardTitle>Focus next</CardTitle>
          <ul className="divide-y divide-line">
            {weakestTopics(topics).map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{t.name} <span className="text-sm text-muted">({t.mastery}%)</span></span>
                <Link to="/practice/$topicId" params={{ topicId: t.id }} className="inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">Practise {t.name.toLowerCase()}</Link>
              </li>
            ))}
          </ul>
        </Card>
        <div className="grid gap-6 lg:grid-cols-2">
          {SECTIONS.map(([id, name]) => (
            <Card key={id}>
              <CardTitle>{name} mastery</CardTitle>
              <ul className="grid gap-4">
                {topics.filter((t) => t.section === id).map((t) => (
                  <li key={t.id}>
                    <Progress label={t.name} value={t.mastery} />
                    <p className="mt-1 text-xs text-muted">{t.answered} questions answered</p>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
