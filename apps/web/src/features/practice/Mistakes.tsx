import { useState } from "react";
import { AppShell } from "../../components/shells";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, SampleNote } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { Mistake, SectionId } from "../../data/student-api";
import { formatDay, Passage, sectionName } from "./parts";

function Entry({ mistake }: { mistake: Mistake }) {
  const { question, chosen, date, topicId } = mistake;
  const answer = (id: string) => `${id}. ${question.options.find((o) => o.id === id)?.text ?? ""}`;
  return (
    <Card as="article">
      <p className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <Badge tone="info">{sectionName(question.section)}</Badge>
        {question.topic} · {formatDay(date)}
      </p>
      <h2 className="font-sans text-base font-semibold">{question.stem}</h2>
      {question.stimulus && <div className="mt-3"><Passage stimulus={question.stimulus} /></div>}
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-[8px] bg-warn-bg p-3"><dt className="font-semibold text-warn">Your answer</dt><dd>{answer(chosen)}</dd></div>
        <div className="rounded-[8px] bg-ok-bg p-3"><dt className="font-semibold text-ok">Correct answer</dt><dd>{answer(question.correct)}</dd></div>
      </dl>
      <details className="mt-2">
        <summary className="min-h-11 py-3 text-sm font-semibold text-slate">Show explanation</summary>
        <p className="text-sm">{question.explanation}</p>
      </details>
      {topicId && <LinkButton to="/practice/$topicId" params={{ topicId }} variant="secondary" aria-label={`Practise ${question.topic}`}>Practise this topic</LinkButton>}
    </Card>
  );
}

export function Mistakes({ mistakes }: { mistakes: readonly Mistake[] }) {
  const [filter, setFilter] = useState<SectionId | "ALL">("ALL");
  const shown = mistakes.filter((m) => filter === "ALL" || m.question.section === filter);
  const filters = [{ id: "ALL", name: "All" } as const, ...EXAM_SPEC.sections];
  return (
    <AppShell>
      <PageHeader title="mistakes" lead="Questions worth a second look. Each one is a chance to learn the method." />
      <SampleNote />
      {mistakes.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Nothing to review" action={<LinkButton to="/practice" variant="secondary">Start a practice set</LinkButton>}>Answers to revisit appear here after you practise.</EmptyState>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Filter by section" className="mt-6 flex flex-wrap gap-2">
            {filters.map((f) => (
              <Button key={f.id} variant={f.id === filter ? "primary" : "secondary"} aria-pressed={f.id === filter} onClick={() => setFilter(f.id)}>{f.name}</Button>
            ))}
          </div>
          <p role="status" className="mt-3 text-sm text-muted">Showing {shown.length} of {mistakes.length}</p>
          <div className="mt-4 max-w-3xl space-y-4">
            {shown.length === 0
              ? <EmptyState title="Nothing to review in this section" action={<Button variant="secondary" onClick={() => setFilter("ALL")}>Show all</Button>} />
              : shown.map((m) => <Entry key={m.question.id} mistake={m} />)}
          </div>
        </>
      )}
    </AppShell>
  );
}
