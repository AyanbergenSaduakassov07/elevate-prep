import { Rich } from "../../components/rich";
import { AppShell } from "../../components/shells";
import { Card, EmptyState, LinkButton, PageHeader } from "../../components/ui";
import type { getMistakes } from "../../data/api";
import { Passage } from "./parts";

export function Mistakes({ data }: { data: Awaited<ReturnType<typeof getMistakes>> }) {
  return (
    <AppShell>
      <PageHeader title="mistakes" lead="Questions worth a second look. Each one is a chance to learn the method." />
      {data.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No mistakes to review" action={<LinkButton to="/mocks" variant="secondary">Go to the mock exam</LinkButton>}>
            Questions you miss in a finished mock or in practice are collected here.
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-6 max-w-2xl space-y-4">
          {data.map((m) => (
            <li key={m.id}>
              <Card as="article">
                <p className="text-xs font-semibold text-muted">{m.topic}</p>
                {m.passage && <Passage stimulus={m.passage} />}
                <div className="my-2 font-semibold"><Rich text={m.stem} /></div>
                <p className="text-sm">{m.chosen ? <>Your answer: <Rich text={m.chosen} inline /></> : "Not answered."}</p>
                <p className="text-sm font-semibold">Correct answer: <Rich text={m.correct} inline /></p>
                {m.explanation && <div className="mt-2 text-sm text-muted"><Rich text={m.explanation} /></div>}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
