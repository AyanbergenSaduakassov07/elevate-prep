import { useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader, Progress, SampleNote, Stat } from "../../components/ui";
import { checkPractice } from "../../data/api";
import type { PracticeQuestion, PracticeSet } from "../../data/student-api";
import { Passage, sectionName } from "./parts";

// Module level so the ref is stable: focus moves once, when the element appears.
const focus = (el: HTMLElement | null) => el?.focus();

type ItemProps = Readonly<{ sessionId: string; setId: string; question: PracticeQuestion; label: string; autoFocus: boolean; isLast: boolean; onAnswer: (right: boolean) => void; onNext: () => void }>;

function Item({ sessionId, setId, question, label, autoFocus, isLast, onAnswer, onNext }: ItemProps) {
  const [chosen, setChosen] = useState("");
  const [key, setKey] = useState<{ correct: string; explanation: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const checked = key !== null;
  const right = chosen === key?.correct;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!chosen || checked) return;
    try {
      const found = await checkPractice({ data: { sessionId, setId, questionId: question.id, chosen } });
      setKey(found);
      setFailed(false);
      onAnswer(found.isCorrect);
    } catch (error) {
      console.error("could not check the answer", error);
      setFailed(true);
    }
  };
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-4">
      <h2 ref={autoFocus ? focus : undefined} tabIndex={-1} className="text-base">{label}</h2>
      {question.stimulus && <Passage stimulus={question.stimulus} />}
      <fieldset>
        <legend className="text-[1.0625rem] leading-[1.65]">{question.stem}</legend>
        <div className="mt-4 space-y-3">
          {question.options.map((o) => {
            const mark = !key ? "" : o.id === key.correct ? "Correct answer" : o.id === chosen ? "Your answer" : "";
            return (
              <label key={o.id} className={`flex min-h-12 items-center gap-3 rounded-[8px] border-2 px-3 py-2 ${checked ? "" : "cursor-pointer"} ${chosen === o.id ? "border-slate bg-selected" : "border-line bg-paper"}`}>
                <input type="radio" name={question.id} className="size-5 shrink-0 accent-slate" checked={chosen === o.id} disabled={checked} onChange={() => setChosen(o.id)} />
                <span className="min-w-0 flex-1">{o.id}. {o.text}</span>
                {mark && <Badge tone={o.id === key?.correct ? "ok" : "bad"}>{mark}</Badge>}
              </label>
            );
          })}
        </div>
      </fieldset>
      {key ? (
        <>
          <div ref={focus} tabIndex={-1} className={`rise rounded-[8px] p-4 ${right ? "bg-ok-bg" : "bg-warn-bg"}`}>
            <p className="font-semibold">{right ? "Correct" : `Not this time. The answer is ${key.correct}.`}</p>
            <p className="mt-1 text-sm">{key.explanation}</p>
          </div>
          <Button onClick={onNext}>{isLast ? "See summary" : "Next question"}</Button>
        </>
      ) : (
        <div>
          <Button type="submit" disabled={!chosen} aria-describedby={chosen ? undefined : "choose-first"}>Check answer</Button>
          {failed && <p role="alert" className="mt-1 text-xs font-semibold text-bad">Could not check. Try again.</p>}
          {!chosen && <p id="choose-first" className="mt-1 text-xs text-muted">Choose an answer first.</p>}
        </div>
      )}
    </form>
  );
}

function Summary({ set, correct, onRestart }: { set: PracticeSet; correct: number; onRestart: () => void }) {
  return (
    <Card className="max-w-2xl">
      <h2 ref={focus} tabIndex={-1} className="text-base">Set complete</h2>
      <div className="my-4"><Stat label="Correct" value={`${correct} / ${set.questions.length}`} hint="Saved to your history." /></div>
      <div className="flex flex-wrap gap-2">
        <LinkButton to="/practice">Back to practice</LinkButton>
        <Button variant="secondary" onClick={onRestart}>Practise again</Button>
      </div>
    </Card>
  );
}

export function PracticeSession({ set }: { set: PracticeSet }) {
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [moved, setMoved] = useState(false);
  // One saved session per run through the set.
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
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
              sessionId={sessionId}
              setId={set.id}
              question={question}
              label={`Question ${index + 1} of ${total}`}
              autoFocus={moved}
              isLast={index === total - 1}
              onAnswer={(right) => right && setCorrect((c) => c + 1)}
              onNext={() => go(index + 1)}
            />
          </>
        ) : (
          <Summary set={set} correct={correct} onRestart={() => { setSessionId(crypto.randomUUID()); setCorrect(0); go(0); }} />
        )}
      </div>
    </AppShell>
  );
}
