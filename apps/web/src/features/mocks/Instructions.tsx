import { useState } from "react";
import { AppShell } from "../../components/shells";
import { Button, Check, LinkButton, PageHeader } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { Mock } from "../../data/student-api";
import { BackLink, Locked } from "./parts";

const GROUPS: readonly (readonly [string, readonly string[]])[] = [
  ["Timing and sections", [
    `${EXAM_SPEC.order}. ${EXAM_SPEC.sections.map((s) => `${s.name}: ${s.minutes} minutes`).join("; ")}.`,
    "The clock starts as soon as the workspace opens and keeps running if you leave.",
    "Once you finish a section you cannot return to it.",
    `Time warnings appear at ${EXAM_SPEC.timeWarningsMinutes.join(" and ")} minutes remaining.`,
  ]],
  ["Answering", [
    `Multiple-choice questions have ${EXAM_SPEC.optionsPerQuestion}.`,
    "No marks are deducted for wrong answers, so answer every question.",
    "Calculators are not allowed.",
    `The test is in ${EXAM_SPEC.language}.`,
  ]],
  ["Tools in this workspace", [
    "Mark a question for review and jump between questions from the navigator.",
    "Cross out choices, add notes, and highlight reading passages.",
    "Hide the timer or enlarge the text. Keyboard shortcuts are listed under More.",
  ]],
];

export function Instructions({ mock }: { mock: Mock }) {
  const [read, setRead] = useState(false);
  if (mock.access === "locked") return <Locked mock={mock} />;
  return (
    <AppShell>
      <BackLink mockId={mock.id}>{mock.title}</BackLink>
      <PageHeader title="before you begin" lead="Read these once. Nothing is timed yet." />
      <div className="max-w-2xl">
        {GROUPS.map(([title, items], i) => (
          <section key={title} className="grid gap-2 border-t border-line py-6 sm:grid-cols-[3rem_1fr]">
            <span aria-hidden="true" className="font-display text-xl font-bold text-slate">{i + 1}</span>
            <div>
              <h2 className="text-base">{title}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{items.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          </section>
        ))}
        <p className="border-t border-line pt-4 text-sm text-muted">{EXAM_SPEC.delivery}</p>
        <div className="mt-4"><Check checked={read} onChange={(e) => setRead(e.target.checked)}>I have read the instructions.</Check></div>
        <div className="mt-3">
          {read
            ? <LinkButton to="/mocks/$mockId/readiness" params={{ mockId: mock.id }}>Check my device</LinkButton>
            : <Button disabled aria-describedby="read-first">Check my device</Button>}
          {!read && <p id="read-first" className="mt-1 text-xs text-muted">Tick the box to continue.</p>}
        </div>
      </div>
    </AppShell>
  );
}
