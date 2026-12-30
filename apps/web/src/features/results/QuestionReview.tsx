import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Rich } from "../../components/rich";
import { AppShell } from "../../components/shells";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, Select, type Tone } from "../../components/ui";
import { outcomeOf, type Outcome, type ReviewItem } from "./data";

const route = getRouteApi("/results/$attemptId/review");

const OUTCOMES: Record<Outcome, { label: string; tone: Tone }> = {
  correct: { label: "Correct", tone: "ok" },
  incorrect: { label: "Incorrect", tone: "bad" },
  unanswered: { label: "Unanswered", tone: "warn" },
  open: { label: "Not scored", tone: "neutral" },
};
const JUMP: Record<Outcome, string> = {
  correct: "border-ok bg-ok-bg", incorrect: "border-bad bg-bad-bg", unanswered: "border-dashed border-slate", open: "border-line",
};
const SECTIONS = { "Both sections": "", Mathematics: "MATH", "Critical Thinking": "CT" } as const;
const SHOW = ["All questions", "Correct", "Incorrect", "Unanswered", "Not scored"];

export function QuestionReview() {
  const review = route.useLoaderData();
  const [section, setSection] = useState<keyof typeof SECTIONS>("Both sections");
  const [show, setShow] = useState("All questions");

  if (!review) {
    return (
      <AppShell>
        <PageHeader title="Question review" />
        <EmptyState title="Attempt not found" action={<LinkButton to="/results">Back to results</LinkButton>}>
          There is no attempt with this address.
        </EmptyState>
      </AppShell>
    );
  }

  const items = review.items.filter(
    (i) => (!SECTIONS[section] || i.question.section === SECTIONS[section]) && (show === "All questions" || OUTCOMES[outcomeOf(i)].label === show),
  );
  return (
    <AppShell>
      <PageHeader title="Question review" lead={`${review.attempt.title}, ${review.attempt.date}`} actions={<LinkButton to="/results" variant="secondary">Back to results</LinkButton>} />
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Section" options={Object.keys(SECTIONS)} value={section} onChange={(e) => setSection(e.target.value as keyof typeof SECTIONS)} />
          <Select label="Show" options={SHOW} value={show} onChange={(e) => setShow(e.target.value)} />
        </div>
        <p role="status" className="text-sm text-muted">{items.length} of {review.items.length} questions shown</p>
        {items.length > 0 && (
          <nav aria-label="Jump to a question" id="question-list" className="scroll-mt-4">
            <ul className="flex flex-wrap gap-2">
              {items.map((i) => (
                <li key={i.question.id}>
                  <a href={`#question-${i.number}`} aria-label={`Question ${i.number}, ${OUTCOMES[outcomeOf(i)].label}`}
                    className={`flex size-11 items-center justify-center rounded-[6px] border-2 text-sm font-semibold tabular-nums ${JUMP[outcomeOf(i)]}`}>
                    {i.number}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">Green: correct. Red: incorrect. Dashed: unanswered. Plain: not scored.</p>
          </nav>
        )}
        {items.map((item) => <ReviewCard key={item.question.id} item={item} />)}
        {items.length === 0 && (
          <EmptyState title="No questions match" action={<Button variant="secondary" onClick={() => { setSection("Both sections"); setShow("All questions"); }}>Clear filters</Button>} />
        )}
      </div>
    </AppShell>
  );
}

function ReviewCard({ item }: { item: ReviewItem }) {
  const { question, chosen, number } = item;
  const outcome = OUTCOMES[outcomeOf(item)];
  return (
    <Card as="article">
      <div id={`question-${number}`} className="scroll-mt-4 mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base">Question {number}</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>{question.topic}</Badge>
          <Badge tone={outcome.tone}>{outcome.label}</Badge>
        </div>
      </div>
      {question.stimulus && (
        <details className="mb-3 rounded-[6px] bg-sunken px-3">
          <summary className="min-h-11 py-3 text-sm font-semibold">Passage: {question.stimulus.title}</summary>
          {question.stimulus.paragraphs.map((p) => <div key={p} className="max-w-[65ch] pb-3 text-sm"><Rich text={p} /></div>)}
        </details>
      )}
      <div className="max-w-[65ch]"><Rich text={question.stem} /></div>
      {question.kind === "OPEN" && (
        <div className="mt-3 rounded-[6px] border border-line px-3 py-2 text-sm">
          <p className="font-semibold">Your response</p>
          <p className="whitespace-pre-wrap">{chosen || "No response."}</p>
        </div>
      )}
      <ul className="mt-3 grid gap-2">
        {question.options.map((o) => {
          const right = o.id === question.correct;
          const mine = o.id === chosen;
          return (
            <li key={o.id} className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-[6px] border px-3 py-2 text-sm ${right ? "border-ok bg-ok-bg" : mine ? "border-bad bg-bad-bg" : "border-line"}`}>
              <span><strong>{o.id}.</strong> <Rich text={o.text} inline /></span>
              {(right || mine) && <span className="text-xs font-semibold">{[mine && "Your answer", right && "Correct answer"].filter(Boolean).join(" · ")}</span>}
            </li>
          );
        })}
      </ul>
      {!question.explanation && <p className="mt-3 text-sm text-muted">No explanation has been provided for this question.</p>}
      {question.explanation && (
        <div className="mt-3 max-w-[65ch] text-sm text-muted">
          <strong className="text-ink">{question.kind === "OPEN" ? "Marking rubric: assess your own response against it." : "Explanation."}</strong>
          <Rich text={question.explanation} />
        </div>
      )}
      <a href="#question-list" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">Back to the question list</a>
    </Card>
  );
}
