import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Dialog, EmptyState, Field, PageHeader, SampleNote, Select, Table, TextArea } from "../../components/ui";
import { questionErrors, SECTION_NAMES, STATUS_LABELS, type BankQuestion } from "./data";

const route = getRouteApi("/admin/questions");
const LETTERS = ["A", "B", "C", "D", "E"];
const SECTION_FILTER = ["All sections", ...Object.values(SECTION_NAMES)];
const STATUS_FILTER = ["Any status", ...Object.values(STATUS_LABELS)];
const blank = (id: string): BankQuestion => ({
  id, section: "MATH", kind: "MCQ", topic: "", stem: "", explanation: "", correct: "A", status: "draft",
  options: LETTERS.slice(0, 4).map((l) => ({ id: l, text: "" })),
});

export function QuestionBank() {
  const [questions, setQuestions] = useState<readonly BankQuestion[]>(route.useLoaderData());
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("All sections");
  const [status, setStatus] = useState("Any status");
  const [editing, setEditing] = useState<BankQuestion | null>(null);
  const [message, setMessage] = useState("");

  const shown = questions.filter(
    (q) =>
      `${q.id} ${q.topic} ${q.stem}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (section === "All sections" || SECTION_NAMES[q.section] === section) &&
      (status === "Any status" || STATUS_LABELS[q.status] === status),
  );

  function save(q: BankQuestion) {
    const next: BankQuestion = { ...q, status: "draft" };
    setQuestions((list) => (list.some((x) => x.id === q.id) ? list.map((x) => (x.id === q.id ? next : x)) : [...list, next]));
    setEditing(null);
    setMessage(`Saved ${q.id} as a draft for this visit.`);
  }

  return (
    <AdminShell>
      <PageHeader title="Question bank" actions={<Button onClick={() => setEditing(blank(`q${questions.length + 1}`))}>New question</Button>} />
      <div className="grid gap-4">
        <SampleNote>Original demonstration questions. Edits are not stored and disappear when you leave this page.</SampleNote>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Section" options={SECTION_FILTER} value={section} onChange={(e) => setSection(e.target.value)} />
          <Select label="Status" options={STATUS_FILTER} value={status} onChange={(e) => setStatus(e.target.value)} />
        </div>
        <p role="status" className="text-sm text-muted">{message || `${shown.length} of ${questions.length} questions`}</p>
        {shown.length ? (
          <Table
            caption="Questions"
            head={["ID", "Question", "Section", "Status", "Action"]}
            rows={shown.map((q) => ({
              key: q.id,
              cells: [
                q.id,
                <span className="line-clamp-2 min-w-56">{q.stem}</span>,
                SECTION_NAMES[q.section],
                <Badge tone={q.status === "published" ? "ok" : q.status === "in_review" ? "warn" : "neutral"}>{STATUS_LABELS[q.status]}</Badge>,
                <Button variant="secondary" onClick={() => { setMessage(""); setEditing(q); }} aria-label={`Edit ${q.id}`}>Edit</Button>,
              ],
            }))}
          />
        ) : (
          <EmptyState title="No questions match" action={<Button variant="secondary" onClick={() => { setSearch(""); setSection("All sections"); setStatus("Any status"); }}>Clear filters</Button>} />
        )}
      </div>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing ? `Edit ${editing.id}` : "Edit question"}>
        {editing && <Editor key={editing.id} initial={editing} onSave={save} />}
      </Dialog>
    </AdminShell>
  );
}

function Editor({ initial, onSave }: { initial: BankQuestion; onSave: (q: BankQuestion) => void }) {
  const [q, setQ] = useState(initial);
  const [errors, setErrors] = useState<ReturnType<typeof questionErrors>>({});
  const edit = (patch: Partial<BankQuestion>) => setQ((old) => ({ ...old, ...patch }));
  const setCount = (n: number) => edit({ options: LETTERS.slice(0, n).map((id, i) => q.options[i] ?? { id, text: "" }) });

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = questionErrors(q);
    setErrors(next);
    if (!Object.keys(next).length) onSave(q);
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <Select label="Section" options={Object.values(SECTION_NAMES)} value={SECTION_NAMES[q.section]} onChange={(e) => edit({ section: e.target.value === SECTION_NAMES.CT ? "CT" : "MATH" })} />
      <Field label="Topic" value={q.topic} onChange={(e) => edit({ topic: e.target.value })} />
      <TextArea label="Question" value={q.stem} error={errors.stem} onChange={(e) => edit({ stem: e.target.value })} />
      {q.kind === "MCQ" && (
        <>
          <Select label="Number of options" options={["4", "5"]} value={String(q.options.length)} error={errors.options} onChange={(e) => setCount(Number(e.target.value))} />
          {q.options.map((o) => (
            <Field key={o.id} label={`Option ${o.id}`} value={o.text} onChange={(e) => edit({ options: q.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} />
          ))}
          <Select label="Correct option" options={q.options.map((o) => o.id)} value={q.correct} error={errors.correct} onChange={(e) => edit({ correct: e.target.value })} />
        </>
      )}
      <TextArea label="Explanation" value={q.explanation} error={errors.explanation} onChange={(e) => edit({ explanation: e.target.value })} />
      <Button type="submit">Save draft</Button>
    </form>
  );
}
