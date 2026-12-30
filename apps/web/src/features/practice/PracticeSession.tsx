import { useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, Progress, SampleNote, Stat } from "../../components/ui";
import { countCorrect, type PracticeSet, type Question } from "../../data/student-api";
import { Passage, sectionName } from "./parts";

// Module level so the ref is stable: focus moves once, when the element appears.
const focus = (el: HTMLElement | null) => el?.focus();

type ItemProps = Readonly<{ question: Question; label: string; autoFocus: boolean; isLast: boolean; onAnswer: (value: string) => void; onNext: () => void }>;

function Item({ question, label, autoFocus, isLast, onAnswer, onNext }: ItemProps) {
  const [chosen, setChosen] = useState("");
  const [checked, setChecked] = useState(false);
  const right = chosen === question.correct;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!chosen || checked) return;
    setChecked(true);
    onAnswer(chosen);
  };
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4">
      <h2 ref={autoFocus ? focus : undefined} tabIndex={-1} className="text-base">{label}</h2>
      {question.stimulus && <Passage stimulus={question.stimulus} />}
      <fieldset>
        <legend className="text-[1.0625rem] leading-[1.65]">{question.stem}</legend>
        <div className="mt-4 space-y-3">
          {question.options.map((o) => {
            const mark = !checked ? "" : o.id === question.correct ? "Correct answer" : o.id === chosen ? "Your answer" : "";
            return (
              <label key={o.id} className={`flex min-h-12 items-center gap-3 rounded-[8px] border-2 px-3 py-2 ${checked ? "" : "cursor-pointer"} ${chosen === o.id ? "border-slate bg-selected" : "border-line bg-paper"}`}>
                <input type="radio" name={question.id} className="size-5 shrink-0 accent-slate" checked={chosen === o.id} disabled={checked} onChange={() => setChosen(o.id)} />
                <span className="min-w-0 flex-1">{o.id}. {o.text}</span>
                {mark && <Badge tone={o.id === question.correct ? "ok" : "bad"}>{mark}</Badge>}
              </label>
            );
          })}
        </div>
      </fieldset>
      {checked ? (
        <>
          <div ref={focus} tabIndex={-1} className={`rise rounded-[8px] p-4 ${right ? "bg-ok-bg" : "bg-warn-bg"}`}>
            <p className="font-semibold">{right ? "Correct" : `Not this time. The answer is ${question.correct}.`}</p>
            <p className="mt-1 text-sm">{question.explanation}</p>
          </div>
          <Button onClick={onNext}>{isLast ? "See summary" : "Next question"}</Button>
        </>
      ) : (
        <div>
          <Button type="submit" disabled={!chosen} aria-describedby={chosen ? undefined : "choose-first"}>Check answer</Button>
          {!chosen && <p id="choose-first" className="mt-1 text-xs text-muted">Choose an answer first.</p>}
        </div>
      )}
    </form>
  );
}

function Summary({ set, answers, onRestart }: { set: PracticeSet; answers: Readonly<Record<string, string>>; onRestart: () => void }) {
  return (
    <Card className="max-w-2xl">
      <h2 ref={focus} tabIndex={-1} className="text-base">Set complete</h2>
      <div className="my-4"><Stat label="Correct" value={`${countCorrect(set.questions, answers)} / ${set.questions.length}`} hint="Practice results are not saved yet." /></div>
      <div className="flex flex-wrap gap-2">
        <LinkButton to="/practice">Back to practice</LinkButton>
        <Button variant="secondary" onClick={onRestart}>Practise again</Button>
      </div>
    </Card>
  );
}

export function PracticeSession({ set }: { set: PracticeSet }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Readonly<Record<string, string>>>({});
  const [moved, setMoved] = useState(false);
  const total = set.questions.length;
  const question = set.questions[index];
  const go = (to: number) => {
    setMoved(true);
    setIndex(to);
  };
  return (
    <AppShell>
      <PageHeader title={set.name.toLowerCase()} lead={`${sectionName(set.section)} practice. Untimed.`} actions={<LinkButton to="/practice" variant="ghost">Leave practice</LinkButton>} />
      <SampleNote>Original demonstration questions written for elevate. Not taken from any exam paper.</SampleNote>
      <div className="mt-6 space-y-6">
        {total === 0 ? (
          <EmptyState title="No questions in this topic yet" action={<LinkButton to="/practice" variant="secondary">Choose another topic</LinkButton>} />
        ) : question ? (
          <>
            <div className="max-w-2xl"><Progress value={(index / total) * 100} label={`${index} of ${total} done`} showValue={false} /></div>
            <Item
              key={question.id}
              question={question}
              label={`Question ${index + 1} of ${total}`}
              autoFocus={moved}
              isLast={index === total - 1}
              onAnswer={(value) => setAnswers((a) => ({ ...a, [question.id]: value }))}
              onNext={() => go(index + 1)}
            />
          </>
        ) : (
          <Summary set={set} answers={answers} onRestart={() => { setAnswers({}); go(0); }} />
        )}
      </div>
    </AppShell>
  );
}
