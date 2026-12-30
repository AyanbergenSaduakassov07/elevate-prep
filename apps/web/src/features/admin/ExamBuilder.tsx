import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Card, CardTitle, Check, EmptyState, Field, LinkButton, PageHeader, SampleNote, Unavailable } from "../../components/ui";
import { paperCheck } from "./data";

const route = getRouteApi("/admin/exams");

export function ExamBuilder() {
  const published = route.useLoaderData().filter((q) => q.status === "published");
  const [title, setTitle] = useState("Untitled mock");
  const [ids, setIds] = useState<readonly string[]>([]);
  const sections = paperCheck(published.filter((q) => ids.includes(q.id)));
  const toggle = (id: string) => setIds((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <AdminShell>
      <PageHeader title="Exam builder" lead="Choose published questions and check the paper structure." />
      <div className="grid gap-5">
        <SampleNote>Demonstration bank. It is too small to fill a full paper, and selections are not stored.</SampleNote>
        {published.length ? (
          <div className="grid gap-5 lg:grid-cols-[1fr_20rem] lg:items-start">
            <div className="grid gap-5">
              {sections.map((s) => (
                <Card key={s.id}>
                  <CardTitle>{s.name}</CardTitle>
                  <fieldset>
                    <legend className="sr-only">{s.name} questions</legend>
                    {published.filter((q) => q.section === s.id).map((q) => (
                      <Check key={q.id} checked={ids.includes(q.id)} onChange={() => toggle(q.id)}>
                        <strong>{q.id}</strong> {q.stem}
                      </Check>
                    ))}
                  </fieldset>
                </Card>
              ))}
            </div>
            <Card className="grid gap-4 lg:sticky lg:top-4">
              <Field label="Exam title" value={title} onChange={(e) => setTitle(e.target.value)} />
              <ul className="grid gap-3" aria-live="polite">
                {sections.map((s) => (
                  <li key={s.id} className="text-sm">
                    <p className="flex justify-between gap-2 font-semibold">{s.name} <Badge tone={s.complete ? "ok" : "warn"}>{s.complete ? "Complete" : "Incomplete"}</Badge></p>
                    <p className="text-muted">{s.mcq} of {s.needMcq} multiple choice{s.needOpen > 0 && `, ${s.open} of ${s.needOpen} open`}, {s.minutes} minutes</p>
                  </li>
                ))}
              </ul>
              <Unavailable variant="primary" reason="Publishing exams needs the server.">Publish exam</Unavailable>
            </Card>
          </div>
        ) : (
          <EmptyState title="No published questions" action={<LinkButton to="/admin/review">Open review queue</LinkButton>}>Publish questions before building an exam.</EmptyState>
        )}
      </div>
    </AdminShell>
  );
}
