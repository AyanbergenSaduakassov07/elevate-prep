import { useRef, useState, type ReactNode } from "react";
import { Button } from "../../components/ui";
import { Rich } from "../../components/rich";
import type { ExamQuestionView } from "../../data/types";
import type { Action, Attempt, Highlight } from "./attempt";

type Props = Readonly<{ question: ExamQuestionView; number: number; attempt: Attempt; dispatch: (a: Action) => void }>;

function Paragraph({ text, para, marks, onRemove }: { text: string; para: number; marks: readonly Highlight[]; onRemove: (m: Highlight) => void }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const m of marks.filter((h) => h.para === para).toSorted((a, b) => a.start - b.start)) {
    parts.push(text.slice(at, m.start));
    parts.push(
      <mark key={m.start} className="cursor-pointer bg-lime text-ink" title="Click to remove highlight" onClick={() => onRemove(m)}>
        {text.slice(m.start, m.end)}
      </mark>,
    );
    at = m.end;
  }
  parts.push(text.slice(at));
  return <p data-para={para} className="mb-4">{parts}</p>;
}

/** Character offsets of the current selection inside one passage paragraph. */
function readSelection(): Highlight | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const host = (range.startContainer.parentElement)?.closest<HTMLElement>("[data-para]");
  if (!host || !host.contains(range.endContainer)) return null;
  const before = document.createRange();
  before.setStart(host, 0);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  return { para: Number(host.dataset.para), start, end: start + range.toString().length };
}

export function Passage({ question, attempt, dispatch }: Omit<Props, "number">) {
  const [message, setMessage] = useState("");
  const stimulus = question.passage;
  if (!stimulus) return null;
  const marks = attempt.highlights[question.id] ?? [];
  const add = () => {
    const mark = readSelection();
    if (!mark) return setMessage("Select text inside one paragraph first.");
    dispatch({ type: "highlight", id: question.id, mark });
    window.getSelection()?.removeAllRanges();
    setMessage("Highlighted.");
  };
  return (
    <article className="max-w-[65ch]">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onMouseDown={(e) => e.preventDefault()} onClick={add}>Highlight selection</Button>
        {marks.length > 0 && (
          <Button variant="ghost" onClick={() => marks.forEach((mark) => dispatch({ type: "unhighlight", id: question.id, mark }))}>Clear highlights</Button>
        )}
        <span role="status" className="text-xs text-muted">{message}</span>
      </div>
      <h2 className="mb-3 text-base">{stimulus.title}</h2>
      <div className="leading-[1.65]">
        {/* Highlight offsets only work on plain text, so math and tables render without highlighting. */}
        {stimulus.paragraphs.map((text, i) => (
          /[$|*_`]/.test(text)
            ? <div key={text} className="mb-4"><Rich text={text} /></div>
            : <Paragraph key={text} text={text} para={i} marks={marks} onRemove={(mark) => dispatch({ type: "unhighlight", id: question.id, mark })} />
        ))}
      </div>
    </article>
  );
}

function Options({ question, attempt, dispatch, striking }: Omit<Props, "number"> & { striking: boolean }) {
  const chosen = attempt.answers[question.id];
  const out = attempt.eliminated[question.id] ?? [];
  return (
    <div role="radiogroup" aria-label="Answer choices" className="mt-5 space-y-3">
      {question.options.map((o) => {
        const selected = chosen === o.id;
        const struck = out.includes(o.id);
        return (
          <div key={o.id} className="flex items-center gap-2">
            <label
              className={`flex min-h-12 flex-1 cursor-pointer items-center gap-3 rounded-[8px] border-2 px-3 py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate ${
                selected ? "border-slate bg-selected" : "border-line bg-paper hover:border-control"
              }`}
            >
              <input type="radio" className="sr-only" name={question.id} checked={selected} onChange={() => dispatch({ type: "answer", id: question.id, value: o.id })} />
              <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${selected ? "border-slate bg-slate text-cream" : "border-control"}`}>
                {o.id}
              </span>
              <span className={struck ? "text-muted line-through" : ""}>
                <span className="sr-only">{o.id}. </span>
                <Rich text={o.text} inline />
                {struck && <span className="sr-only"> (crossed out)</span>}
              </span>
            </label>
            {striking && (
              <Button variant="ghost" className="w-16 shrink-0 px-0" aria-label={`${struck ? "Restore" : "Cross out"} option ${o.id}`} onClick={() => dispatch({ type: "eliminate", id: question.id, option: o.id })}>
                {struck ? <span className="underline">Undo</span> : <span className="grid size-7 place-items-center rounded-full border-2 border-control text-xs line-through">{o.id}</span>}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function OpenAnswer({ question, attempt, dispatch }: Omit<Props, "number">) {
  const value = attempt.answers[question.id] ?? "";
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  return (
    <div className="mt-5">
      <label htmlFor="open-answer" className="text-sm font-semibold">Your response</label>
      <textarea
        id="open-answer"
        value={value}
        onChange={(e) => dispatch({ type: "answer", id: question.id, value: e.target.value })}
        rows={12}
        spellCheck={false}
        className="mt-1 w-full rounded-[8px] border-2 border-control bg-paper p-3 leading-[1.65]"
      />
      <p className="text-sm text-muted tabular-nums">{words} words. Guidance: about 220.</p>
    </div>
  );
}

export function QuestionBlock({ question, number, attempt, dispatch }: Props) {
  const [striking, setStriking] = useState(false);
  const flagged = attempt.flags.includes(question.id);
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-2 border-b-2 border-dashed border-cornflower bg-sunken pr-2">
        <h2 ref={heading} className="grid size-11 place-items-center bg-slate text-base text-cream">
          <span className="sr-only">Question </span>{number}
        </h2>
        <Button variant="ghost" aria-pressed={flagged} onClick={() => dispatch({ type: "flag", id: question.id })}>
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true" fill={flagged ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6"><path d="M4 2h8v12l-4-3-4 3z" /></svg>
          {flagged ? "Marked for review" : "Mark for review"}
        </Button>
        {question.kind === "MCQ" && (
          <Button variant="ghost" className="ml-auto" aria-pressed={striking} onClick={() => setStriking((s) => !s)} title="Show cross-out buttons">
            <span className={`rounded-[4px] border border-slate px-1 text-xs line-through ${striking ? "bg-slate text-cream" : ""}`}>ABC</span>
            <span className="sr-only">Cross out choices</span>
          </Button>
        )}
      </div>
      <div className="mt-4 text-[1.0625rem] leading-[1.65]"><Rich text={question.stem} /></div>
      {question.kind === "MCQ" ? (
        <Options question={question} attempt={attempt} dispatch={dispatch} striking={striking} />
      ) : (
        <OpenAnswer question={question} attempt={attempt} dispatch={dispatch} />
      )}
    </div>
  );
}
