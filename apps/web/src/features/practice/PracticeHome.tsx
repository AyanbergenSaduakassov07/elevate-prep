import { AppShell } from "../../components/shells";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { PracticeOverview } from "../../data/student-api";

const questions = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;

function Start({ id, name, count }: { id: string; name: string; count: number }) {
  if (count === 0) return <span className="text-sm text-muted">No questions yet</span>;
  return <LinkButton to="/practice/$topicId" params={{ topicId: id }} variant="secondary" aria-label={`Practise ${name}`}>Practise</LinkButton>;
}

export function PracticeHome({ data }: { data: PracticeOverview }) {
  return (
    <AppShell>
      <PageHeader title="practice" lead="Short, untimed sets with an explanation after every answer." actions={<LinkButton to="/mistakes" variant="secondary">Review mistakes</LinkButton>} />
      {data.topics.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No practice questions yet" action={<LinkButton to="/mocks" variant="secondary">Go to the mock exam</LinkButton>}>
            The mock’s questions are not used for practice, so its answers stay hidden until you submit it. Questions you miss are kept under mistakes.
          </EmptyState>
        </div>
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
                      <h3 className="text-sm">{t.name}</h3>
                      <p className="text-xs text-muted">{questions(t.questionCount)}</p>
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
