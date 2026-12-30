import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Rich } from "../../components/rich";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, TextArea } from "../../components/ui";
import { reviewAdminQuestion } from "../../data/admin-api";
import type { AdminQuestion } from "../../server/admin";
import { LETTERS, SECTION_NAMES, STATUS_LABELS } from "./rules";
import { useAction } from "./useAction";

const route = getRouteApi("/admin/review");
type Step = "submit" | "publish" | "return";
const DONE: Record<Step, string> = { submit: "Sent to review.", publish: "Question published.", return: "Returned to draft." };

export function ContentReview() {
  const queue = route.useLoaderData().filter((q) => q.status === "draft" || q.status === "review");
  const { busy, message, error, run } = useAction();
  const act = ({ versionId, contentHash }: AdminQuestion, step: Step, note = "") =>
    void run(() => reviewAdminQuestion({ data: { versionId, contentHash, step, note } }), DONE[step]);

  return (
    <AdminShell>
      <PageHeader title="Content review" lead="Check drafts before students can see them." />
      <div className="grid gap-4">
        <p role="status" className="text-sm text-muted">{message || `${queue.length} questions not yet published`}</p>
        {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
        {queue.map((q) => <Item key={q.versionId} q={q} busy={busy} act={act} />)}
        {queue.length === 0 && (
          <EmptyState title="Queue is clear" action={<LinkButton to="/admin/questions">Open question bank</LinkButton>}>Nothing is waiting.</EmptyState>
        )}
      </div>
    </AdminShell>
  );
}

function Item({ q, busy, act }: { q: AdminQuestion; busy: boolean; act: (q: AdminQuestion, step: Step, note?: string) => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  return (
    <Card as="article">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base">{SECTION_NAMES[q.section]}, {q.topic}, version {q.versionNo}</h2>
        <Badge tone={q.status === "review" ? "warn" : "neutral"}>{STATUS_LABELS[q.status]}</Badge>
      </div>
      {q.passage && <div className="mb-3 border-l-4 border-line pl-3 text-sm"><Rich text={q.passage} /></div>}
      <Rich text={q.stem} />
      {q.options.length > 0 && (
        <ul className="mt-2 text-sm">
          {q.options.map((text, i) => <li key={LETTERS[i]}>{LETTERS[i]}. <Rich inline text={text} />{LETTERS[i] === q.correct && <strong> (correct)</strong>}</li>)}
        </ul>
      )}
      <div className="mt-2 text-sm text-muted"><Rich text={q.explanation} /></div>
      {q.note && <p className="mt-2 rounded-[6px] bg-warn-bg p-3 text-sm text-warn">Returned: {q.note}</p>}
      {q.status === "draft" ? (
        <Button className="mt-4" disabled={busy} onClick={() => act(q, "submit")}>Submit for review</Button>
      ) : (
        <div className="mt-4 grid gap-3">
          <TextArea label="Reason for returning" rows={2} value={note} error={error} onChange={(e) => { setNote(e.target.value); setError(undefined); }} />
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => act(q, "publish")}>Approve and publish</Button>
            <Button variant="secondary" disabled={busy} onClick={() => (note.trim() ? act(q, "return", note) : setError("Say what needs to change."))}>Return to draft</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
