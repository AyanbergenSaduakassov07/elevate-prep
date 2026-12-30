import { Link } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { Card, CardTitle, EmptyState, LinkButton, PageHeader, Progress, SampleNote, Stat, Table } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import { nextMock, weakestTopics, type Dashboard as Data } from "../../data/student-api";

const [MATH, CT] = EXAM_SPEC.sections;
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const formatDay = (iso: string) => day.format(new Date(iso));
const textLink = "inline-flex min-h-11 items-center text-sm font-semibold text-slate underline";

function NextStep({ mocks }: { mocks: Data["mocks"] }) {
  const mock = nextMock(mocks);
  return (
    <section aria-labelledby="next-step" className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-lime px-5 py-6 text-ink sm:px-8">
      <div>
        <p className="text-xs font-bold tracking-widest uppercase">Next step</p>
        <h2 id="next-step" className="mt-1 text-xl">{mock ? mock.title : "Browse mock exams"}</h2>
        {mock && <p className="mt-1 max-w-lg text-sm">{mock.summary}</p>}
      </div>
      {mock
        ? <LinkButton to="/mocks/$mockId" params={{ mockId: mock.id }}>Prepare this mock</LinkButton>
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
        <Stat label={`${MATH.name}, latest`} value={`${latest.mathCorrect} / ${MATH.mcq}`} hint={change(latest.mathCorrect, previous?.mathCorrect)} />
        <Stat label={`${CT.name}, latest`} value={`${latest.ctCorrect} / ${CT.mcq}`} hint={change(latest.ctCorrect, previous?.ctCorrect)} />
      </div>
      <Table
        caption="Score history"
        head={["Mock", "Date", MATH.name, CT.name]}
        rows={attempts.map((a) => ({ key: a.id, cells: [a.title, formatDay(a.date), `${a.mathCorrect} / ${MATH.mcq}`, `${a.ctCorrect} / ${CT.mcq}`] }))}
      />
    </Card>
  );
}

function Week({ week }: { week: Data["week"] }) {
  const max = Math.max(1, ...week.map((d) => d.minutes));
  return (
    <Card>
      <CardTitle>This week, minutes studied</CardTitle>
      {week.every((d) => d.minutes === 0) ? <p className="text-sm text-muted">No study time recorded this week.</p> : (
        <ul className="grid grid-cols-7 items-end gap-2">
          {week.map((d) => (
            <li key={d.day} className="flex flex-col items-center gap-1 text-xs">
              <span className="font-semibold tabular-nums">{d.minutes}</span>
              <span aria-hidden="true" className="flex h-24 w-full max-w-8 items-end bg-sunken">
                <span className="w-full bg-slate" style={{ height: `${(d.minutes / max) * 100}%` }} />
              </span>
              <span className="text-muted">{d.day}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function Dashboard({ data }: { data: Data }) {
  const { student, topics, achievements } = data;
  const weakest = weakestTopics(topics);
  const earned = achievements.filter((a) => a.earned);
  return (
    <AppShell>
      <PageHeader title={`welcome back, ${student.firstName.toLowerCase()}`} lead="Where your preparation stands and what to do next." />
      <SampleNote />
      <div className="mt-6 space-y-6">
        <NextStep mocks={data.mocks} />
        <div className="grid gap-6 border-y border-line py-5 sm:grid-cols-3">
          <Stat label="Streak" value={`${student.streakDays} days`} />
          <Stat label="Level" value={student.level} hint={`${student.xp} of ${student.xpForNext} XP`} />
          <Stat label="Achievements" value={`${earned.length} / ${achievements.length}`} hint={<Link to="/achievements" className={textLink}>See achievements</Link>} />
        </div>
        <div className="grid gap-6 xl:grid-cols-[3fr_2fr] xl:items-start">
          <div className="min-w-0 space-y-6">
            <Results attempts={data.attempts} />
            <Week week={data.week} />
          </div>
          <Card>
            <CardTitle action={<Link to="/practice" className={textLink}>All practice</Link>}>Weakest topics</CardTitle>
            {weakest.length === 0 ? <p className="text-sm text-muted">Practise a topic to see your mastery here.</p> : (
              <ul className="space-y-5">
                {weakest.map((t) => (
                  <li key={t.id}>
                    <Progress value={t.mastery} label={t.name} />
                    <p className="mt-1 text-xs text-muted">{t.section === MATH.id ? MATH.name : CT.name} · {t.answered} answered</p>
                    <Link to="/practice/$topicId" params={{ topicId: t.id }} className={textLink} aria-label={`Practise ${t.name}`}>Practise</Link>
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
