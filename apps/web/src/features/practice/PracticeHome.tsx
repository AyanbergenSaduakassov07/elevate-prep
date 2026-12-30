import { AppShell } from "../../components/shells";
import { Badge, Card, CardTitle, EmptyState, LinkButton, PageHeader, Progress, SampleNote } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import { weakestTopics, type PracticeOverview } from "../../data/student-api";

const questions = (n: number) => `${n} demo ${n === 1 ? "question" : "questions"}`;

function Start({ id, name, count }: { id: string; name: string; count: number }) {
  if (count === 0) return <span className="text-sm text-muted">No questions yet</span>;
  return <LinkButton to="/practice/$topicId" params={{ topicId: id }} variant="secondary" aria-label={`Practise ${name}`}>Practise</LinkButton>;
}

export function PracticeHome({ data }: { data: PracticeOverview }) {
  const suggested = new Set(weakestTopics(data.topics).map((t) => t.id));
  return (
    <AppShell>
      <PageHeader title="practice" lead="Short, untimed sets with an explanation after every answer." actions={<LinkButton to="/mistakes" variant="secondary">Review mistakes</LinkButton>} />
      <SampleNote />
      {data.topics.length === 0 ? (
        <div className="mt-6"><EmptyState title="No topics yet">Practice topics appear here once they are published.</EmptyState></div>
      ) : (
        <div className="mt-6 grid gap-6 xl:grid-cols-2 xl:items-start">
          {EXAM_SPEC.sections.map((section) => (
            <Card key={section.id}>
              <CardTitle>{section.name}</CardTitle>
              <ul>
                {data.mixed.filter((m) => m.section === section.id).map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4">
                    <div>
                      <h3 className="text-sm">{m.name}</h3>
                      <p className="text-xs text-muted">{questions(m.questionCount)} from across the section</p>
                    </div>
                    <Start id={m.id} name={m.name} count={m.questionCount} />
                  </li>
                ))}
                {data.topics.filter((t) => t.section === section.id).map((t) => (
                  <li key={t.id} className="grid gap-3 border-t border-line py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div>
                      <Progress value={t.mastery} label={t.name} />
                      <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                        {questions(t.questionCount)}
                        {suggested.has(t.id) && <Badge tone="info">Suggested next</Badge>}
                      </p>
                    </div>
                    <Start id={t.id} name={t.name} count={t.questionCount} />
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
