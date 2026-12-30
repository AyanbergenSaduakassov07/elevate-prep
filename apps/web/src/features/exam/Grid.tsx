import type { ExamQuestionView } from "../../data/types";
import type { Attempt } from "./attempt";

/** Question tiles shared by the navigator dialog and the check-your-work page. */
export function Grid({ questions, attempt, current, onPick }: { questions: readonly ExamQuestionView[]; attempt: Attempt; current?: number; onPick: (index: number) => void }) {
  return (
    <>
      <p className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <span><span className="mr-1 inline-block size-3 bg-slate align-middle" />Answered</span>
        <span><span className="mr-1 inline-block size-3 border border-dashed border-control align-middle" />Unanswered</span>
        <span><span className="mr-1 inline-block size-3 bg-warn align-middle" />Marked for review</span>
      </p>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-3">
        {questions.map((q, i) => {
          const answered = Boolean(attempt.answers[q.id]?.trim());
          const flagged = attempt.flags.includes(q.id);
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onPick(i)}
                aria-current={current === i ? "step" : undefined}
                aria-label={`Question ${i + 1}, ${answered ? "answered" : "unanswered"}${flagged ? ", marked for review" : ""}${current === i ? ", current" : ""}`}
                className={`relative h-11 w-full rounded-[4px] font-bold tabular-nums ${answered ? "bg-slate text-cream" : "border border-dashed border-control bg-paper text-slate"} ${current === i ? "ring-3 ring-cornflower ring-offset-2" : ""}`}
              >
                {i + 1}
                {flagged && <span aria-hidden="true" className="absolute -top-1 -right-1 size-3 rounded-full border border-cream bg-warn" />}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
