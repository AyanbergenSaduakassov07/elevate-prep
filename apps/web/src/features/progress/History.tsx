import { Link } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { CardTitle, EmptyState, LinkButton, PageHeader, SampleNote, Table } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { History as Data } from "../../data/student-api";
import { formatDay, textLink } from "../practice/parts";

const [MATH, CT] = EXAM_SPEC.sections;

export function History({ data }: { data: Data }) {
  return (
    <AppShell>
      <PageHeader title="history" lead="Your mock exams and practice sets, newest first." />
      <SampleNote />
      <div className="mt-6 space-y-8">
        <section>
          <CardTitle>Mock exams</CardTitle>
          {data.attempts.length === 0 ? (
            <EmptyState title="No mock exams yet" action={<LinkButton to="/mocks" variant="secondary">Choose a mock</LinkButton>}>Completed mocks are listed here.</EmptyState>
          ) : (
            <Table
              caption="Mock exam history"
              head={["Mock", "Date", MATH.name, CT.name]}
              rows={data.attempts.map((a) => ({ key: a.id, cells: [a.title, formatDay(a.date), `${a.mathCorrect} / ${MATH.mcq}`, `${a.ctCorrect} / ${CT.mcq}`] }))}
            />
          )}
        </section>
        <section>
          <CardTitle>Practice sets</CardTitle>
          {data.practice.length === 0 ? (
            <EmptyState title="No practice sets yet" action={<LinkButton to="/practice" variant="secondary">Start practising</LinkButton>}>Finished sets are listed here.</EmptyState>
          ) : (
            <Table
              caption="Practice history"
              head={["Topic", "Date", "Correct"]}
              rows={data.practice.map((p) => ({
                key: p.id,
                cells: [<Link to="/practice/$topicId" params={{ topicId: p.topicId }} className={textLink}>{p.topic}</Link>, formatDay(p.date), `${p.correct} / ${p.total}`],
              }))}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
