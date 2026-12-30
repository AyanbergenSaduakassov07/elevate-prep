import { getRouteApi } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { LinkButton, PageHeader, Stat } from "../../components/ui";

const route = getRouteApi("/exam/$mockId/complete");

export function ExamComplete() {
  const attempt = route.useLoaderData();
  return (
    <AppShell>
      <PageHeader title="exam submitted" lead="Your answers are saved. Scores are unofficial practice performance." />
      {attempt && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Stat label="Mathematics" value={`${attempt.mathCorrect} / ${attempt.mathTotal}`} />
          <Stat label="Critical Thinking" value={`${attempt.ctCorrect} / ${attempt.ctTotal}`} />
          <Stat label="Combined" value={`${Math.round(attempt.score.combinedPercent)}%`} />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {attempt && <LinkButton to="/results/$attemptId/review" params={{ attemptId: attempt.id }}>Review questions</LinkButton>}
        <LinkButton to="/results" variant="secondary">All results</LinkButton>
      </div>
    </AppShell>
  );
}
