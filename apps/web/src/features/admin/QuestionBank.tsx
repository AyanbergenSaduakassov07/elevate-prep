import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Dialog, EmptyState, Field, LinkButton, PageHeader, Select, Table, TextArea } from "../../components/ui";
import { saveAdminQuestion } from "../../data/admin-api";
import type { AdminQuestion } from "../../server/admin";
import { LETTERS, questionErrors, SECTION_NAMES, STATUS_LABELS, type QuestionInput } from "./rules";
import { useAction } from "./useAction";

const route = getRouteApi("/admin/questions");
const SECTION_FILTER = ["All sections", ...Object.values(SECTION_NAMES)];
const STATUS_FILTER = ["Any status", ...Object.values(STATUS_LABELS)];
const KINDS = { MCQ: "Multiple choice", OPEN: "Open response" } as const;
const BLANK: QuestionInput = {
  section: "MATH", kind: "MCQ", topic: "", difficulty: 3, passageTitle: "", passage: "",
  stem: "", explanation: "", correct: "A", options: ["", "", "", ""],
};
const toInput = ({ versionId, contentHash, versionNo: _, status: __, note: ___, ...q }: AdminQuestion): QuestionInput =>
  ({ ...q, baseVersionId: versionId, baseHash: contentHash });

export function QuestionBank() {
  const questions = route.useLoaderData();
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("All sections");
  const [status, setStatus] = useState("Any status");
  const [editing, setEditing] = useState<{ input: QuestionInput; title: string; published: boolean } | null>(null);
  const { busy, message, error, run } = useAction();

  const shown = questions.filter(
    (q) =>
      `${q.topic} ${q.stem}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (section === "All sections" || SECTION_NAMES[q.section] === section) &&
      (status === "Any status" || STATUS_LABELS[q.status] === status),
  );

  async function save(input: QuestionInput) {
    if (await run(() => saveAdminQuestion({ data: input }), "Saved as a draft. Submit it on the Content review screen.")) setEditing(null);
  }

  return (
    <AdminShell>
      <PageHeader title="Question bank" actions={<Button onClick={() => setEditing({ input: BLANK, title: "New question", published: false })}>New question</Button>} />
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Section" options={SECTION_FILTER} value={section} onChange={(e) => setSection(e.target.value)} />
          <Select label="Status" options={STATUS_FILTER} value={status} onChange={(e) => setStatus(e.target.value)} />
        </div>
        <p role="status" className="text-sm text-muted">{message || `${shown.length} of ${questions.length} questions`}</p>
        {shown.length ? (
          <Table
            caption="Questions"
            head={["Question", "Section", "Topic", "Version", "Status", "Action"]}
            rows={shown.map((q) => ({
              key: q.questionId,
              cells: [
                <span className="line-clamp-2 min-w-56">{q.stem}</span>,
                SECTION_NAMES[q.section],
                q.topic,
                q.versionNo,
                <Badge tone={q.status === "published" ? "ok" : q.status === "review" ? "warn" : "neutral"}>{STATUS_LABELS[q.status]}</Badge>,
                q.status === "review"
                  ? <LinkButton to="/admin/review" variant="secondary">Review</LinkButton>
                  : <Button variant="secondary" aria-label={`Edit: ${q.stem}`}
                    onClick={() => setEditing({ input: toInput(q), title: "Edit question", published: q.status === "published" })}>Edit</Button>,
              ],
            }))}
          />
        ) : questions.length ? (
          <EmptyState title="No questions match" action={<Button variant="secondary" onClick={() => { setSearch(""); setSection("All sections"); setStatus("Any status"); }}>Clear filters</Button>} />
        ) : (
          <EmptyState title="The bank is empty">Create a question, or import a mock from the command line.</EmptyState>
        )}
      </div>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing?.title ?? "Question"}>
        {editing && (
          <div className="grid gap-4">
            {editing.published && <p className="text-sm text-muted">Saving creates a new draft version. Published exams and attempts keep the current one.</p>}
            <Editor key={editing.input.questionId ?? "new"} initial={editing.input} busy={busy} onSave={save} />
            {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
          </div>
        )}
      </Dialog>
    </AdminShell>
  );
}

function Editor({ initial, busy, onSave }: { initial: QuestionInput; busy: boolean; onSave: (q: QuestionInput) => void }) {
  const [q, setQ] = useState(initial);
  const [errors, setErrors] = useState<ReturnType<typeof questionErrors>>({});
  const edit = (patch: Partial<QuestionInput>) => setQ((old) => ({ ...old, ...patch }));
  const setCount = (n: number) => edit({ options: LETTERS.slice(0, n).map((_, i) => q.options[i] ?? "") });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = questionErrors(q);
    setErrors(next);
    if (!Object.keys(next).length) onSave(q);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {/* A saved question keeps its section: its versions share one subject. */}
      <Select label="Section" disabled={!!initial.questionId} options={Object.values(SECTION_NAMES)} value={SECTION_NAMES[q.section]}
        onChange={(e) => edit({ section: e.target.value === SECTION_NAMES.CT ? "CT" : "MATH" })} />
      <Select label="Type" options={Object.values(KINDS)} value={KINDS[q.kind]}
        onChange={(e) => edit(e.target.value === KINDS.OPEN ? { kind: "OPEN" } : { kind: "MCQ", options: q.options.length ? q.options : BLANK.options, correct: q.correct || "A" })} />
      <Field label="Topic" value={q.topic} error={errors.topic} onChange={(e) => edit({ topic: e.target.value })} />
      <Select label="Difficulty (1 easiest)" options={["1", "2", "3", "4", "5"]} value={String(q.difficulty)} onChange={(e) => edit({ difficulty: Number(e.target.value) })} />
      <Field label="Passage title (optional)" value={q.passageTitle} onChange={(e) => edit({ passageTitle: e.target.value })} />
      <TextArea label="Passage (optional)" value={q.passage} onChange={(e) => edit({ passage: e.target.value })} />
      <TextArea label="Question" hint="Markdown, with $…$ for mathematics." value={q.stem} error={errors.stem} onChange={(e) => edit({ stem: e.target.value })} />
      {q.kind === "MCQ" && (
        <>
          <Select label="Number of options" options={["4", "5"]} value={String(q.options.length)} error={errors.options} onChange={(e) => setCount(Number(e.target.value))} />
          {q.options.map((text, i) => (
            <Field key={LETTERS[i]} label={`Option ${LETTERS[i]}`} value={text} onChange={(e) => edit({ options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
          ))}
          <Select label="Correct option" options={LETTERS.slice(0, q.options.length)} value={q.correct} error={errors.correct} onChange={(e) => edit({ correct: e.target.value })} />
        </>
      )}
      <TextArea label="Explanation" value={q.explanation} error={errors.explanation} onChange={(e) => edit({ explanation: e.target.value })} />
      <Button type="submit" disabled={busy}>Save draft</Button>
    </form>
  );
}
