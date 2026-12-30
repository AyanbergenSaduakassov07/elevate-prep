import { AppShell } from "../../components/shells";
import { Card, CardTitle, LinkButton, PageHeader, SampleNote, Unavailable } from "../../components/ui";
import { EXAM_POLICY_URL, EXAM_SPEC } from "../../data/exam-spec";
import { PREVIEW_SECTIONS, type Mock } from "../../data/student-api";
import { AccessBadges, BackLink } from "./parts";

export function MockDetail({ mock }: { mock: Mock }) {
  return (
    <AppShell>
      <BackLink>All mock exams</BackLink>
      <PageHeader
        title={mock.title}
        lead={mock.summary}
        actions={mock.access === "locked"
          ? <Unavailable reason="Payments are not open yet">Unlock this mock</Unavailable>
          : <LinkButton to="/mocks/$mockId/instructions" params={{ mockId: mock.id }}>Read instructions</LinkButton>}
      />
      <div className="mb-6 space-y-3">
        <AccessBadges mock={mock} />
        <SampleNote>Preview build: every mock currently opens the same short set of original demonstration questions.</SampleNote>
      </div>
      <h2 className="mb-3 text-base">Sections, in order</h2>
      <ol className="border-t-2 border-slate">
        {EXAM_SPEC.sections.map((s, i) => (
          <li key={s.id} className="grid gap-2 border-b border-line py-4 sm:grid-cols-[1fr_2fr]">
            <div>
              <h3 className="text-base">{s.name}</h3>
              <p className="text-sm text-muted">{s.minutes} minutes</p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">In this preview</dt>
              <dd>{PREVIEW_SECTIONS[i]?.questions} questions</dd>
              <dt className="text-muted">In the real paper</dt>
              <dd>{s.mcq} multiple choice{s.open ? ` + ${s.open} open` : ""}</dd>
            </dl>
          </li>
        ))}
      </ol>
      <Card className="mt-6">
        <CardTitle>About the real test</CardTitle>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>{EXAM_SPEC.order}. {EXAM_SPEC.weighting}.</li>
          <li>{EXAM_SPEC.openQuestion}.</li>
          <li>{EXAM_SPEC.delivery}</li>
        </ul>
        <a href={EXAM_POLICY_URL} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">
          Official test policy (PDF, opens in a new tab)
        </a>
      </Card>
    </AppShell>
  );
}
