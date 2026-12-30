import { Rich } from "../../components/rich";
import type { Question } from "../../data/student-api";
import { EXAM_SPEC } from "../../data/exam-spec";

export const textLink = "inline-flex min-h-11 items-center text-sm font-semibold text-slate underline";

export const sectionName = (id: Question["section"]) => EXAM_SPEC.sections.find((s) => s.id === id)?.name ?? id;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDay = (iso: string) => day.format(new Date(iso));

export function Passage({ stimulus }: { stimulus: NonNullable<Question["stimulus"]> }) {
  return (
    <details className="rounded-[8px] border border-line bg-sunken px-4">
      <summary className="min-h-11 py-3 text-sm font-semibold">Read the passage: {stimulus.title}</summary>
      <div className="space-y-3 pb-4 leading-[1.65]">{stimulus.paragraphs.map((p) => <div key={p}><Rich text={p} /></div>)}</div>
    </details>
  );
}
