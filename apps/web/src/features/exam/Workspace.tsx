import { useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Button, buttonClass, Dialog, LinkButton } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import { getMe } from "../../data/api";
import type { ExamQuestionView, ExamState } from "../../data/types";
import { formatClock, type Action, type Attempt } from "./attempt";
import { Grid } from "./Grid";
import { Passage, QuestionBlock } from "./QuestionPane";
import { useExam } from "./useExam";

const TEXT_SIZES = [100, 115, 130] as const;

type DialogName = "directions" | "navigator" | "settings" | "finish" | null;
type Session = ReturnType<typeof useExam>;
type Running = Extract<ExamState, { phase: "question" }>;

function Gate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-md rounded-[12px] border border-line bg-paper p-8 text-center">
        <h1 className="text-xl">{title}</h1>
        {children}
      </div>
    </main>
  );
}

const back = <LinkButton to="/mocks" className="mt-4">Back to mock exams</LinkButton>;

export function Workspace() {
  const { mockId = "" } = useParams({ strict: false });
  return <Exam key={mockId} mockId={mockId} />;
}

function Exam({ mockId }: { mockId: string }) {
  const session = useExam(mockId);
  const { state, attempt, problem } = session;
  const navigate = useNavigate();
  const submittedId = state?.phase === "submitted" ? state.attemptId : null;

  useEffect(() => {
    if (submittedId) void navigate({ to: "/exam/$mockId/complete", params: { mockId }, search: { attempt: submittedId }, replace: true });
  }, [submittedId, mockId, navigate]);

  if (problem === "locked" || problem === "not_found") {
    return <Gate title={problem === "locked" ? "This mock is locked" : "Mock not found"}>{back}</Gate>;
  }
  if (problem === "confirm") {
    return (
      <Gate title="Start a paid mock?">
        <p className="mt-2 text-muted">Starting uses one of your paid attempts. The section clock begins at once.</p>
        <Button className="mt-4" onClick={() => void session.open(true)}>Use one paid attempt and start</Button>
        <div>{back}</div>
      </Gate>
    );
  }
  if (problem === "lease") {
    return (
      <Gate title="Open in another tab">
        <p className="mt-2 text-muted">This attempt was opened somewhere else. Continue there, or take over here. Unsent answers from this tab are then added to questions that have no saved answer yet; saved answers stay as they are.</p>
        <Button className="mt-4" onClick={() => window.location.reload()}>Continue here</Button>
      </Gate>
    );
  }
  if (problem === "network") {
    return <Gate title="We could not reach the server"><Button className="mt-4" onClick={() => void session.open()}>Try again</Button></Gate>;
  }
  if (!state) return <Gate title="Opening your mock…"><p role="status" className="mt-2 text-muted">Loading your attempt.</p></Gate>;
  if (state.phase === "submitted") return <Gate title="Submitted"><p role="status" className="mt-2 text-muted">Opening the completion screen…</p></Gate>;
  if (state.phase === "closed") return <Gate title="This attempt is closed">{back}</Gate>;
  if (state.phase === "break") {
    return (
      <Gate title="Break">
        <p className="mt-2 text-muted">Next: {state.nextSection}. It starts on its own, whether or not this page is open.</p>
        <p role="timer" className="mt-2 text-xl font-bold tabular-nums">{formatClock(session.remaining)}</p>
      </Gate>
    );
  }
  if (!attempt) return null;
  return <Shell key={state.section.position} session={session} exam={state} attempt={attempt} />;
}

function Timer({ remaining }: { remaining: number }) {
  const [hidden, setHidden] = useState(false);
  const minutes = remaining / 60_000;
  const urgent = minutes <= 5;
  const warning = EXAM_SPEC.timeWarningsMinutes.toReversed().find((m) => minutes <= m && minutes > m - 1);
  return (
    <div className="flex flex-col items-center">
      {hidden && !urgent ? <span className="text-sm font-semibold text-muted">Timer hidden</span> : (
        <span role="timer" aria-label="Time remaining in this section" className={`text-xl font-bold tabular-nums ${urgent ? "text-bad" : "text-heading"}`}>{formatClock(remaining)}</span>
      )}
      {urgent ? <span className="text-xs font-semibold text-bad">Under 5 minutes</span> : (
        <button type="button" onClick={() => setHidden((h) => !h)} className="min-h-6 rounded-full border border-control px-3 text-xs font-semibold text-slate">{hidden ? "Show" : "Hide"}</button>
      )}
      <span role="alert" className="sr-only">{warning ? `${warning} minutes remaining.` : ""}</span>
      {warning && <span aria-hidden="true" className="absolute top-full z-20 mt-2 rounded-[6px] bg-warn-bg px-3 py-1 text-sm font-semibold text-warn">{warning} minutes remaining</span>}
    </div>
  );
}

/** Passage on the left, question on the right, with a divider that drags or takes arrow keys. */
function Split({ left, right }: { left: ReactNode; right: ReactNode }) {
  const [pct, setPct] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const set = (v: number) => setPct(Math.min(70, Math.max(30, v)));
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    e.stopPropagation();
    set(pct + (e.key === "ArrowLeft" ? -5 : 5));
  };
  return (
    <div ref={box} className="h-full overflow-y-auto lg:flex lg:overflow-hidden" style={{ "--split": `${pct}%` } as CSSProperties}>
      <div className="border-b border-line p-4 sm:p-8 lg:w-(--split) lg:overflow-y-auto lg:border-b-0">{left}</div>
      <div
        role="separator"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Resize passage and question"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={30}
        aria-valuemax={70}
        onKeyDown={onKey}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          const rect = box.current?.getBoundingClientRect();
          if (rect && e.currentTarget.hasPointerCapture(e.pointerId)) set(((e.clientX - rect.left) / rect.width) * 100);
        }}
        className="hidden w-3 shrink-0 cursor-col-resize touch-none place-items-center border-x border-line bg-sunken lg:grid"
      >
        <span className="h-10 w-1 rounded-full bg-control" />
      </div>
      <div className="min-w-0 flex-1 p-4 sm:p-8 lg:overflow-y-auto">{right}</div>
    </div>
  );
}

/** A to E choose, Shift+A to E cross out, M marks, arrows move. Off while typing or in a dialog. */
function useShortcuts(question: ExamQuestionView | undefined, attempt: Attempt, dispatch: (a: Action) => void, next: () => void) {
  useEffect(() => {
    if (attempt.phase !== "question" || !question) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest("textarea, dialog, input:not([type=radio])")) return;
      const letter = e.key.toUpperCase();
      // Arrows stay native on the radio group.
      const onRadio = el.matches("input[type=radio]");
      if (question.options.some((o) => o.id === letter)) {
        dispatch(e.shiftKey ? { type: "eliminate", id: question.id, option: letter } : { type: "answer", id: question.id, value: letter });
      } else if (letter === "M") dispatch({ type: "flag", id: question.id });
      else if (e.key === "ArrowRight" && !onRadio) next();
      else if (e.key === "ArrowLeft" && !onRadio) dispatch({ type: "goto", index: attempt.index - 1 });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
}

function Shell({ session, exam, attempt }: { session: Session; exam: Running; attempt: Attempt }) {
  const { dispatch, saved, synced, finishFailed, remaining } = session;
  const { title, questions } = exam;
  const [studentName, setStudentName] = useState("");
  useEffect(() => void getMe().then((me) => setStudentName(me.name)), []);
  const [dialog, setDialog] = useState<DialogName>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [textSize, setTextSize] = useState<number>(100);
  const [online, setOnline] = useState(true);
  const section = exam.section;
  const spec = EXAM_SPEC.sections[section.position - 1];
  const question = questions[attempt.index]!;
  const last = attempt.index === questions.length - 1;
  const reviewing = attempt.phase === "review";
  const final = section.position === section.count;
  const next = () => dispatch(last ? { type: "review" } : { type: "goto", index: attempt.index + 1 });
  const close = () => setDialog(null);
  useShortcuts(question, attempt, dispatch, next);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const unanswered = questions.filter((q) => !attempt.answers[q.id]?.trim()).length;
  const block = <QuestionBlock key={question.id} question={question} number={attempt.index + 1} attempt={attempt} dispatch={dispatch} />;

  return (
    <div className="flex h-dvh flex-col bg-paper">
      <a href="#workspace" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-slate focus:p-2 focus:text-cream">Skip to question</a>
      <header className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-canvas px-3 py-2 sm:px-6">
        <div className="min-w-0">
          <h1 className="text-xs sm:text-base">Section {section.position}: {section.name}</h1>
          <button type="button" className="min-h-8 text-sm font-semibold text-slate underline" onClick={() => setDialog("directions")}>Directions</button>
        </div>
        <Timer remaining={remaining} />
        <div className="flex justify-end gap-1">
          <Button variant="ghost" className="px-2" aria-pressed={notesOpen} onClick={() => setNotesOpen((o) => !o)} disabled={reviewing}>Notes</Button>
          <Button variant="ghost" className="px-2" onClick={() => setDialog("settings")}>More</Button>
        </div>
      </header>
      <p className="border-y-2 border-dashed border-cornflower bg-slate px-3 py-1 text-center text-xs font-semibold tracking-wide text-cream">
        {title} · practice mock · not the official test
      </p>
      <p role="status" className={online && saved && synced && !finishFailed ? "sr-only" : "bg-warn-bg px-4 py-2 text-center text-sm font-semibold text-warn"}>
        {!saved ? "This browser is blocking storage. Answers not yet saved to the server will be lost if you reload." : !online ? "You are offline. Answers are kept on this device. Reconnect before the section time ends, or they will not count." : [finishFailed && "We could not confirm that the section was finished. Checking with the server…", !synced && "Saving failed. Retrying…"].filter(Boolean).join(" ")}
      </p>

      <main id="workspace" tabIndex={-1} className="min-h-0 flex-1" style={{ zoom: textSize / 100 }}>
        {reviewing ? (
          <div className="mx-auto h-full max-w-3xl overflow-y-auto p-4 sm:p-8">
            <h2 className="text-2xl">Check your work</h2>
            <p className="mt-2 mb-6 text-muted">
              {unanswered === 0 ? "Every question has an answer." : `${unanswered} unanswered. There is no negative marking, so answer every question.`}
            </p>
            <Grid questions={questions} attempt={attempt} onPick={(index) => dispatch({ type: "goto", index })} />
            <Button className="mt-8" onClick={() => setDialog("finish")}>{final ? "Submit exam" : "Finish section"}</Button>
          </div>
        ) : question.passage ? (
          <Split left={<Passage question={question} attempt={attempt} dispatch={dispatch} />} right={block} />
        ) : (
          <div className="h-full overflow-y-auto p-4 sm:p-8"><div className="mx-auto max-w-2xl">{block}</div></div>
        )}
      </main>

      {notesOpen && !reviewing && (
        <div className="border-t border-line bg-lime-soft px-4 py-2">
          <label htmlFor="note" className="text-xs font-semibold">Note for question {attempt.index + 1}</label>
          <textarea id="note" rows={2} className="w-full rounded-[6px] border border-control bg-paper p-2 text-sm" value={attempt.notes[question.id] ?? ""} onChange={(e) => dispatch({ type: "note", id: question.id, text: e.target.value })} />
        </div>
      )}

      <footer className="grid grid-cols-[auto_1fr] items-center gap-2 border-t-2 border-dashed border-cornflower bg-canvas px-3 py-2 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
        <span className="hidden truncate text-sm font-semibold sm:block">{studentName}</span>
        <button type="button" className={buttonClass("primary", "border-ink bg-ink tabular-nums")} aria-haspopup="dialog" onClick={() => setDialog("navigator")}>
          {reviewing ? "Questions" : `Question ${attempt.index + 1} of ${questions.length}`} <span aria-hidden="true">▴</span>
        </button>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => dispatch({ type: "goto", index: reviewing ? attempt.index : attempt.index - 1 })} disabled={!reviewing && attempt.index === 0}>Back</Button>
          {!reviewing && <Button onClick={next}>{last ? "Review" : "Next"}</Button>}
        </div>
      </footer>

      <Dialog open={dialog === "navigator"} onClose={close} title={`Section ${section.position}: ${section.name}`} footer={<Button variant="secondary" onClick={() => { dispatch({ type: "review" }); close(); }}>Go to review page</Button>}>
        <Grid questions={questions} attempt={attempt} current={reviewing ? undefined : attempt.index} onPick={(index) => { dispatch({ type: "goto", index }); close(); }} />
      </Dialog>
      <Dialog open={dialog === "directions"} onClose={close} title="Directions">
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>This section has {questions.length} questions and lasts {section.minutes} minutes.</li>
          {spec && <li>The real paper has {spec.mcq} multiple-choice{spec.open ? " and 1 open" : ""} questions in {spec.minutes} minutes.</li>}
          <li>Each multiple-choice question has one correct answer. No marks are deducted for wrong answers.</li>
          <li>Calculators are not allowed.</li>
          <li>{EXAM_SPEC.delivery}</li>
        </ul>
      </Dialog>
      <Dialog open={dialog === "settings"} onClose={close} title="Display and help">
        <fieldset>
          <legend className="text-sm font-semibold">Text size</legend>
          <div className="mt-2 flex gap-2">
            {TEXT_SIZES.map((s) => <Button key={s} variant={textSize === s ? "primary" : "secondary"} aria-pressed={textSize === s} onClick={() => setTextSize(s)}>{s}%</Button>)}
          </div>
        </fieldset>
        <h3 className="mt-5 text-sm">Keyboard</h3>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt><kbd>A</kbd> to <kbd>E</kbd></dt><dd>Choose an answer</dd>
          <dt><kbd>Shift</kbd> + <kbd>A</kbd> to <kbd>E</kbd></dt><dd>Cross out a choice</dd>
          <dt><kbd>M</kbd></dt><dd>Mark for review</dd>
          <dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Previous and next question</dd>
        </dl>
        <p className="mt-5 text-sm text-muted">You can leave and return. The section clock keeps running.</p>
        <LinkButton to="/mocks" variant="secondary" className="mt-2">Save and leave</LinkButton>
      </Dialog>
      <Dialog
        open={dialog === "finish"}
        onClose={close}
        title={final ? "Submit your exam?" : `Finish ${section.name}?`}
        footer={<><Button variant="secondary" onClick={close}>Keep working</Button><Button onClick={() => { close(); void session.finish(); }}>{final ? "Submit now" : "Finish section"}</Button></>}
      >
        <p className="text-sm">{unanswered} unanswered, {questions.filter((q) => attempt.flags.includes(q.id)).length} marked for review. {final ? "You cannot change answers after submitting." : "You cannot return to this section."}</p>
      </Dialog>
    </div>
  );
}
