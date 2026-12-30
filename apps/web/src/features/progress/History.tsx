import { AppShell } from "../../components/shells";
import { CardTitle, EmptyState, LinkButton, PageHeader, Table } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { History as Data } from "../../data/student-api";
import { formatDay } from "../practice/parts";

const [MATH, CT] = EXAM_SPEC.sections;

export function History({ data }: { data: Data }) {
  return (
    <AppShell>
      <PageHeader title="history" lead="Your finished mock exams, newest first." />
      <div className="mt-6 space-y-8">
        <section>
          <CardTitle>Mock exams</CardTitle>
          {data.attempts.length === 0 ? (
            <EmptyState title="No mock exams yet" action={<LinkButton to="/mocks" variant="secondary">Choose a mock</LinkButton>}>Completed mocks are listed here.</EmptyState>
          ) : (
            <Table
              caption="Mock exam history"
              head={["Mock", "Date", MATH.name, CT.name]}
              rows={data.attempts.map((a) => ({ key: a.id, cells: [a.title, formatDay(a.date), `${a.mathCorrect} / ${a.mathTotal}`, `${a.ctCorrect} / ${a.ctTotal}`] }))}
            />
          )}
        </section>
        <section>
          <CardTitle>Practice sets</CardTitle>
          {data.practice.length === 0 ? (
            <EmptyState title="No practice yet" action={<LinkButton to="/practice" variant="secondary">Start practising</LinkButton>} />
          ) : (
            <Table
              caption="Practice history"
              head={["Set", "Date", "Correct"]}
              rows={data.practice.map((p) => ({ key: p.id, cells: [p.topic, formatDay(p.date), `${p.correct} / ${p.answered}`] }))}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
