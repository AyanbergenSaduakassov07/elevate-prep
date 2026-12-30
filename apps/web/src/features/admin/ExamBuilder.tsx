import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Card, CardTitle, Check, Dialog, EmptyState, Field, LinkButton, PageHeader, Table } from "../../components/ui";
import { archiveAdminExam, publishAdminExam } from "../../data/admin-api";
import { mockInput, paperCheck, STATUS_LABELS } from "./rules";
import { useAction } from "./useAction";

const route = getRouteApi("/admin/exams");
const slug = (title: string) => title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);

export function ExamBuilder() {
  const { questions, exams, isAdmin } = route.useLoaderData();
  const [archiving, setArchiving] = useState<{ versionId: string; title: string } | null>(null);
  const [title, setTitle] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [isFree, setFree] = useState(false);
  const [mathMinutes, setMathMinutes] = useState("60");
  const [ctMinutes, setCtMinutes] = useState("60");
  const [ids, setIds] = useState<readonly string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { busy, message, error, run } = useAction();
  // A question edited since it was ticked has a new published version; the old tick is dropped.
  const chosen = ids.filter((id) => questions.some((q) => q.versionId === id));
  const sections = paperCheck(questions.filter((q) => chosen.includes(q.versionId)));
  const toggle = (id: string) => setIds((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  async function publish(e: FormEvent) {
    e.preventDefault();
    const parsed = mockInput.safeParse({
      title, code: code ?? slug(title), isFree, mathMinutes: Number(mathMinutes), ctMinutes: Number(ctMinutes), versionIds: chosen,
    });
    setErrors(Object.fromEntries((parsed.error?.issues ?? []).map((i) => [i.path[0], i.message])));
    if (parsed.success && await run(() => publishAdminExam({ data: parsed.data }), `Published "${parsed.data.title}".`)) {
      setTitle("");
      setCode(null);
      setIds([]);
    }
  }

  async function archive(exam: { versionId: string; title: string }) {
    await run(() => archiveAdminExam({ data: { versionId: exam.versionId } }), `Archived "${exam.title}".`);
    setArchiving(null);
  }

  return (
    <AdminShell>
      <PageHeader title="Exam builder" lead="Choose published questions and publish them as a mock." />
      <div className="grid gap-5">
        <p role="status" className="text-sm text-muted">{message || `${exams.length} exam versions`}</p>
        {/* The form below shows publish errors; archive errors need a place when there is no form. */}
        {error && !questions.length && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
        {exams.length > 0 && (
          <Table
            caption="Exams"
            head={["Title", "Code", "Access", "Version", "Questions", "Status", ...(isAdmin ? ["Action"] : [])]}
            rows={exams.map((x) => ({
              key: x.versionId,
              cells: [
                x.title, x.code, x.isFree ? "Free" : "Paid", x.versionNo, x.questions,
                <Badge tone={x.status === "published" ? "ok" : "neutral"}>{STATUS_LABELS[x.status]}</Badge>,
                ...(isAdmin ? [x.status === "published"
                  ? <Button variant="secondary" disabled={busy} aria-label={`Archive: ${x.title}`} onClick={() => setArchiving(x)}>Archive</Button>
                  : null] : []),
              ],
            }))}
          />
        )}
        {questions.length ? (
          <form onSubmit={publish} noValidate className="grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
            <div className="grid gap-5">
              {sections.map((s) => (
                <Card key={s.id}>
                  <CardTitle>{s.name}</CardTitle>
                  <fieldset>
                    <legend className="sr-only">{s.name} questions</legend>
                    {questions.filter((q) => q.section === s.id).map((q) => (
                      <Check key={q.versionId} checked={chosen.includes(q.versionId)} onChange={() => toggle(q.versionId)}>
                        <strong>{q.topic}{q.kind === "OPEN" && " (open)"}:</strong> {q.stem}
                      </Check>
                    ))}
                  </fieldset>
                </Card>
              ))}
            </div>
            <Card className="grid gap-4 lg:sticky lg:top-4">
              <Field label="Exam title" value={title} error={errors.title} onChange={(e) => setTitle(e.target.value)} />
              <Field label="Exam code" hint="Appears in the address of the mock." value={code ?? slug(title)} error={errors.code} onChange={(e) => setCode(e.target.value)} />
              {isAdmin && <Check checked={isFree} onChange={() => setFree(!isFree)}>Free for every student</Check>}
              <Field label="Mathematics minutes" type="number" value={mathMinutes} error={errors.mathMinutes} onChange={(e) => setMathMinutes(e.target.value)} />
              <Field label="Critical Thinking minutes" type="number" value={ctMinutes} error={errors.ctMinutes} onChange={(e) => setCtMinutes(e.target.value)} />
              <ul className="grid gap-3" aria-live="polite">
                {sections.map((s) => (
                  <li key={s.id} className="text-sm">
                    <p className="flex justify-between gap-2 font-semibold">{s.name} <Badge tone={s.complete ? "ok" : "warn"}>{s.complete ? "Full paper" : "Short paper"}</Badge></p>
                    <p className="text-muted">{s.mcq} of {s.needMcq} multiple choice{s.needOpen > 0 && `, ${s.open} of ${s.needOpen} open`}</p>
                  </li>
                ))}
              </ul>
              {errors.versionIds && <p role="alert" className="text-sm font-semibold text-bad">{errors.versionIds}</p>}
              {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
              <Button type="submit" disabled={busy}>Publish exam</Button>
            </Card>
          </form>
        ) : (
          <EmptyState title="No published questions" action={<LinkButton to="/admin/review">Open review queue</LinkButton>}>Publish questions before building an exam.</EmptyState>
        )}
      </div>
      <Dialog open={archiving !== null} onClose={() => setArchiving(null)} title="Archive exam">
        {archiving && (
          <div className="grid gap-4">
            <p>Nobody will be able to start "{archiving.title}" any more. Attempts already made are kept. This cannot be undone.</p>
            <Button disabled={busy} onClick={() => void archive(archiving)}>Archive exam</Button>
          </div>
        )}
      </Dialog>
    </AdminShell>
  );
}
