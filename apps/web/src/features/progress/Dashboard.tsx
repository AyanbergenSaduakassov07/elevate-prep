import { Link } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader, Progress, Stat, Table } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import { nextMock, weakestTopics, type Dashboard as Data } from "../../data/student-api";
import { ExamCountdown } from "./ExamCountdown";

const [MATH, CT] = EXAM_SPEC.sections;
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const formatDay = (iso: string) => day.format(new Date(iso));
const textLink = "inline-flex min-h-11 items-center text-sm font-semibold text-slate underline";

function NextStep({ mocks, latest }: { mocks: Data["mocks"]; latest: Data["attempts"][number] | undefined }) {
  const mock = nextMock(mocks);
  const title = mock ? mock.title : latest ? "Review your answers" : "Browse mock exams";
  const summary = mock ? mock.summary : latest && `You finished ${latest.title}. See what went wrong while it is fresh.`;
  return (
    <section aria-labelledby="next-step" className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-lime px-5 py-6 text-ink sm:px-8">
      <div>
        <p className="text-xs font-bold tracking-widest uppercase">Next step</p>
        <h2 id="next-step" className="mt-1 text-xl">{title}</h2>
        {summary && <p className="mt-1 max-w-lg text-sm">{summary}</p>}
      </div>
      {mock
        ? <LinkButton to="/mocks/$mockId" params={{ mockId: mock.id }}>{mock.openAttempt ? "Resume this mock" : "Prepare this mock"}</LinkButton>
        : latest
          ? <LinkButton to="/results/$attemptId/review" params={{ attemptId: latest.id }}>Review questions</LinkButton>
          : <LinkButton to="/mocks">Open mock exams</LinkButton>}
    </section>
  );
}

function Results({ attempts }: { attempts: Data["attempts"] }) {
  const [latest, previous] = attempts;
  if (!latest) {
    return <EmptyState title="No results yet" action={<LinkButton to="/mocks" variant="secondary">Choose a mock</LinkButton>}>Your scores appear here after your first mock.</EmptyState>;
  }
  const change = (now: number, before?: number) => (before === undefined ? "First result" : `${now >= before ? "+" : ""}${now - before} on the one before`);
  return (
    <Card>
      <CardTitle action={<Link to="/results" className={textLink}>All results</Link>}>Recent mock results</CardTitle>
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Stat label={`${MATH.name}, latest`} value={`${latest.mathCorrect} / ${latest.mathTotal}`} hint={change(latest.mathCorrect, previous?.mathCorrect)} />
        <Stat label={`${CT.name}, latest`} value={`${latest.ctCorrect} / ${latest.ctTotal}`} hint={change(latest.ctCorrect, previous?.ctCorrect)} />
      </div>
      <Table
        caption="Score history"
        head={["Mock", "Date", MATH.name, CT.name]}
        rows={attempts.map((a) => ({ key: a.id, cells: [a.title, formatDay(a.date), `${a.mathCorrect} / ${a.mathTotal}`, `${a.ctCorrect} / ${a.ctTotal}`] }))}
      />
    </Card>
  );
}

export function Dashboard({ data }: { data: Data }) {
  const weakest = weakestTopics(data.topics);
  return (
    <AppShell>
      <PageHeader title={`welcome back, ${data.firstName.toLowerCase()}`} lead="Where your preparation stands and what to do next." />
      <div className="mt-6 space-y-6">
        {data.examDate && <ExamCountdown date={data.examDate} />}
        <NextStep mocks={data.mocks} latest={data.attempts[0]} />
        <Card>
          <CardTitle action={<Link to="/achievements" className={textLink}>Achievements</Link>}>Your activity</CardTitle>
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="XP" value={data.totals.xp} />
            <Stat label="Day streak" value={data.totals.streakDays} hint={`Longest: ${data.totals.longestStreakDays}`} />
            <Stat label="Practice questions" value={data.totals.practiceAnswered} hint={`${data.totals.practiceCorrect} answered correctly`} />
          </div>
        </Card>
        <div className="grid gap-6 xl:grid-cols-[3fr_2fr] xl:items-start">
          <div className="min-w-0 space-y-6">
            <Results attempts={data.attempts} />
          </div>
          <Card>
            <CardTitle action={<Link to="/practice" className={textLink}>All practice</Link>}>Weakest topics</CardTitle>
            {weakest.length === 0 ? <p className="text-sm text-muted">Finish a mock to see your weakest topics here.</p> : (
              <ul className="space-y-5">
                {weakest.map((t) => (
                  <li key={t.id}>
                    <Progress value={t.mastery} label={t.name} />
                    <p className="mt-1 text-xs text-muted">{t.section === MATH.id ? MATH.name : CT.name} · {t.answered} {t.answered === 1 ? "question" : "questions"}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
