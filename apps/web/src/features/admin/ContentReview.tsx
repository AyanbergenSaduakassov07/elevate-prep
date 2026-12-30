import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, SampleNote, TextArea } from "../../components/ui";
import { applyReview, SECTION_NAMES, STATUS_LABELS, type BankQuestion, type ReviewAction } from "./data";

const route = getRouteApi("/admin/review");

export function ContentReview() {
  const [questions, setQuestions] = useState<readonly BankQuestion[]>(route.useLoaderData());
  const [message, setMessage] = useState("");
  const queue = questions.filter((q) => q.status !== "published");

  function act(id: string, action: ReviewAction, note?: string) {
    const current = questions.find((q) => q.id === id);
    if (!current) return;
    const next = applyReview(current, action, note);
    setQuestions((list) => list.map((q) => (q.id === id ? next : q)));
    setMessage(`${id} is now ${STATUS_LABELS[next.status].toLowerCase()} (this visit only).`);
  }

  return (
    <AdminShell>
      <PageHeader title="Content review" lead="Check drafts before students can see them." />
      <div className="grid gap-4">
        <SampleNote>Demonstration queue. Decisions are not stored.</SampleNote>
        <p role="status" className="text-sm text-muted">{message || `${queue.length} questions not yet published`}</p>
        {queue.map((q) => <Item key={q.id} q={q} act={act} />)}
        {queue.length === 0 && (
          <EmptyState title="Queue is clear" action={<LinkButton to="/admin/questions">Open question bank</LinkButton>}>Every question is published.</EmptyState>
        )}
      </div>
    </AdminShell>
  );
}

function Item({ q, act }: { q: BankQuestion; act: (id: string, action: ReviewAction, note?: string) => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  return (
    <Card as="article">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base">{q.id}: {SECTION_NAMES[q.section]}, {q.topic}</h2>
        <Badge tone={q.status === "in_review" ? "warn" : "neutral"}>{STATUS_LABELS[q.status]}</Badge>
      </div>
      <p>{q.stem}</p>
      {q.options.length > 0 && (
        <ul className="mt-2 text-sm">
          {q.options.map((o) => <li key={o.id}>{o.id}. {o.text}{o.id === q.correct && <strong> (correct)</strong>}</li>)}
        </ul>
      )}
      <p className="mt-2 text-sm text-muted">{q.explanation}</p>
      {q.note && <p className="mt-2 rounded-[6px] bg-warn-bg p-3 text-sm text-warn">Returned: {q.note}</p>}
      {q.status === "draft" ? (
        <Button className="mt-4" onClick={() => act(q.id, "submit")} aria-label={`Submit ${q.id} for review`}>Submit for review</Button>
      ) : (
        <div className="mt-4 grid gap-3">
          <TextArea label={`Reason for returning ${q.id}`} rows={2} value={note} error={error} onChange={(e) => { setNote(e.target.value); setError(undefined); }} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => act(q.id, "publish")} aria-label={`Approve and publish ${q.id}`}>Approve and publish</Button>
            <Button variant="secondary" aria-label={`Return ${q.id} to draft`} onClick={() => (note.trim() ? act(q.id, "return", note) : setError("Say what needs to change."))}>Return to draft</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
