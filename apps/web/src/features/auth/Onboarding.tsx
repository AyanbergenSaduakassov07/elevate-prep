import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Card, CardTitle } from "../../components/ui";
import { storeExamDate } from "../../data/api";
import { EXAM_DATES, formatExamDate, type ExamDate } from "../../data/exam-date";
import { EXAM_POLICY_URL, EXAM_SPEC } from "../../data/exam-spec";
import { AuthPage } from "./AuthForm";

const route = getRouteApi("/onboarding");

const RULES: readonly (readonly [string, string])[] = [
  ["Format", `${EXAM_SPEC.delivery} It is in ${EXAM_SPEC.language}.`],
  ["Order", `${EXAM_SPEC.order}.`],
  ["Answer options", `${EXAM_SPEC.optionsPerQuestion}.`],
  ["Marking", `No negative marking. ${EXAM_SPEC.weighting}.`],
  ["Question 34", `${EXAM_SPEC.openQuestion}.`],
  ["Calculators", "Not allowed."],
  ["Time warnings", `At ${EXAM_SPEC.timeWarningsMinutes.join(" and ")} minutes.`],
];

function TestIntro({ onNext }: { onNext: () => void }) {
  return (
    <>
      <ul className="grid grid-cols-2 gap-3">
        {EXAM_SPEC.sections.map((s) => (
          <li key={s.id} className="rounded-[8px] bg-selected p-4">
            <h2 className="text-base">{s.name}</h2>
            <p className="mt-1 text-sm">{s.mcq + s.open} questions<br />{s.minutes} minutes</p>
            {s.open > 0 && <p className="mt-1 text-xs text-muted">{s.mcq} multiple choice and {s.open} written</p>}
          </li>
        ))}
      </ul>
      <Card>
        <CardTitle>Rules and marking</CardTitle>
        <dl className="space-y-2 text-sm">
          {RULES.map(([term, detail]) => (
            <div key={term}>
              <dt className="font-semibold">{term}</dt>
              <dd className="text-muted">{detail}</dd>
            </div>
          ))}
        </dl>
        <a href={EXAM_POLICY_URL} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">
          Official test policy (PDF, opens in a new tab)
        </a>
      </Card>
      <Button className="w-full" onClick={onNext}>Choose my exam date</Button>
    </>
  );
}

function DateChoice({ initial, onBack }: { initial: ExamDate | null; onBack: () => void }) {
  const navigate = useNavigate();
  const [date, setDate] = useState(initial);
  const [problem, setProblem] = useState("");
  const [pending, setPending] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  // The button that brought the user here is gone, so focus moves to the new step.
  useEffect(() => first.current?.focus(), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!date) return setProblem("Choose your exam date.");
    setPending(true);
    setProblem("");
    try {
      await storeExamDate({ data: date });
      await navigate({ to: "/dashboard" });
    } catch (error) {
      console.error("could not save the exam date", error);
      setProblem("Your date was not saved. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <fieldset className="space-y-3">
        <legend className="mb-3 text-sm font-semibold">Which date are you sitting?</legend>
        {EXAM_DATES.map((option, i) => (
          <label key={option} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-[8px] border border-control bg-paper px-4 has-checked:border-slate has-checked:bg-selected">
            <input ref={i === 0 ? first : undefined} type="radio" name="examDate" className="size-5 accent-slate" required checked={date === option} onChange={() => { setDate(option); setProblem(""); }} />
            <span className="font-semibold">{formatExamDate(option)}</span>
          </label>
        ))}
      </fieldset>
      <p className="text-xs text-muted">You can change this later in Settings.</p>
      {problem && <p role="alert" className="rounded-[6px] bg-bad-bg px-3 py-2 text-sm font-semibold text-bad">{problem}</p>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save and continue"}</Button>
      <Button variant="ghost" className="w-full" onClick={onBack}>Back to the test format</Button>
    </form>
  );
}

export function Onboarding() {
  const { examDate } = route.useLoaderData();
  const [step, setStep] = useState<"intro" | "date">("intro");
  return (
    <AuthPage
      title={step === "intro" ? "Know the test" : "Your exam date"}
      lead={step === "intro" ? "The Cardiff University Kazakhstan entrance test, as its official policy describes it." : "We count down to it on your dashboard."}
    >
      {step === "intro" ? <TestIntro onNext={() => setStep("date")} /> : <DateChoice initial={examDate} onBack={() => setStep("intro")} />}
    </AuthPage>
  );
}
