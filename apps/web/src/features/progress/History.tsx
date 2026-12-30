import { AppShell } from "../../components/shells";
import { CardTitle, EmptyState, LinkButton, PageHeader, Table } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { History as Data } from "../../data/student-api";
import { MockActionList } from "../mocks/AttemptActions";
import { formatDay } from "../practice/parts";

const [MATH, CT] = EXAM_SPEC.sections;

export function History({ data }: { data: Data }) {
  return (
    <AppShell>
      <PageHeader title="history" lead="Every mock attempt and practice set, newest first." />
      <div className="mt-6 space-y-8">
        <MockActionList mocks={data.mocks} />
        <section className="min-w-0">
          <CardTitle>Mock exams</CardTitle>
          {data.log.length === 0 ? (
            <EmptyState title="No mock exams yet" action={<LinkButton to="/mocks" variant="secondary">Choose a mock</LinkButton>}>Every attempt you start is listed here.</EmptyState>
          ) : (
            <Table
              caption="Mock exam history"
              head={["Mock", "Date", "Status", MATH.name, CT.name]}
              rows={data.log.map(({ id, title, date, status, score }) => ({
                key: id,
                cells: [title, formatDay(date), status, score ? `${score.mathCorrect} / ${score.mathTotal}` : "Not scored", score ? `${score.ctCorrect} / ${score.ctTotal}` : "Not scored"],
              }))}
            />
          )}
        </section>
        <section>
          <CardTitle>Practice sets</CardTitle>
          {data.practice.length === 0 ? (
            <EmptyState title="No practice results yet">Finished practice sets are listed here with your score.</EmptyState>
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
