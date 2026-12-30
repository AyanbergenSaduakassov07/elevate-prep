import { getRouteApi, Link } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader, Progress, Stat, Table } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import { MockActionList } from "../mocks/AttemptActions";
import type { ScoredAttempt } from "./data";
import { Celebration } from "../progress/Celebration";

const route = getRouteApi("/results/");
const pct = (n: number) => `${Math.round(n)}%`;

export function Results() {
  const { attempts, mocks } = route.useLoaderData();
  const [latest, previous] = attempts;
  return (
    <AppShell>
      <PageHeader title="Results" lead="Unofficial practice performance. These are raw scores, not a prediction of an official result." />
      {latest ? (
        <div className="grid gap-6">
          <Celebration />
          <Latest attempt={latest} previous={previous} />
          <MockActionList mocks={mocks} />
          <section aria-labelledby="all-attempts" className="min-w-0">
            <h2 id="all-attempts" className="mb-3 text-base">All attempts</h2>
            <Table
              caption="All attempts"
              head={["Attempt", "Date", "Mathematics", "Critical Thinking", "Combined", "Review"]}
              rows={attempts.map((a) => ({
                key: a.id,
                cells: [
                  a.title, a.date,
                  `${a.score.mathCorrect}/${a.score.mathTotal}`,
                  `${a.score.ctCorrect}/${a.score.ctTotal}`,
                  pct(a.score.combinedPercent),
                  <Link to="/results/$attemptId/review" params={{ attemptId: a.id }} className="inline-flex min-h-11 items-center text-slate underline" aria-label={`Review ${a.title}, ${a.date}`}>Review</Link>,
                ],
              }))}
            />
          </section>
        </div>
      ) : (
        <div className="grid gap-6">
          <EmptyState title="No results yet" action={<LinkButton to="/mocks" variant="secondary">Browse mock exams</LinkButton>}>
            Finish a mock exam and your scores appear here.
          </EmptyState>
          <MockActionList mocks={mocks} />
        </div>
      )}
    </AppShell>
  );
}

function Latest({ attempt, previous }: { attempt: ScoredAttempt; previous?: ScoredAttempt }) {
  const { score } = attempt;
  const change = previous ? Math.round(score.combinedPercent) - Math.round(previous.score.combinedPercent) : null;
  return (
    <Card>
      <CardTitle>Latest: {attempt.title}, {attempt.date}</CardTitle>
      <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:gap-10">
        <Stat
          label="Combined"
          value={pct(score.combinedPercent)}
          hint={change === null ? "First attempt" : `${change >= 0 ? "+" : "−"}${Math.abs(change)} points on the previous attempt`}
        />
        <div className="grid content-center gap-4">
          <Progress label={`Mathematics, ${score.mathCorrect} of ${score.mathTotal}`} value={score.mathPercent} />
          <Progress label={`Critical Thinking, ${score.ctCorrect} of ${score.ctTotal}`} value={score.ctPercent} />
        </div>
      </div>
      <p className="mt-4 text-sm text-muted">{EXAM_SPEC.weighting}. {EXAM_SPEC.openQuestion}.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <LinkButton to="/results/$attemptId/review" params={{ attemptId: attempt.id }}>Review questions</LinkButton>
        <LinkButton to="/analytics" variant="secondary">Subject analytics</LinkButton>
      </div>
    </Card>
  );
}
