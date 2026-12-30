import { Swoosh, Wave } from "../../components/brand";
import { PublicShell } from "../../components/shells";
import { LinkButton } from "../../components/ui";
import { EXAM_POLICY_URL, EXAM_SPEC } from "../../data/exam-spec";

const STEPS = [
  ["Open the demo", "Try the exam workspace with original demonstration questions. No account needed."],
  ["Sit a timed paper", "Answer, flag questions and move between them as you would against the clock."],
  ["Review your work", "Question review and topic analytics are still being built."],
] as const;

export function Landing() {
  const rules = [
    ["Order", EXAM_SPEC.order],
    ["Weighting", EXAM_SPEC.weighting],
    ["Answer options", EXAM_SPEC.optionsPerQuestion],
    ["Negative marking", EXAM_SPEC.negativeMarking ? "Yes" : "None"],
    ["Calculators", EXAM_SPEC.calculatorsAllowed ? "Allowed" : "Not allowed"],
    ["Language", EXAM_SPEC.language],
    ["Open question", EXAM_SPEC.openQuestion],
  ] as const;

  return (
    <PublicShell>
      <section aria-labelledby="hero-title" className="relative overflow-hidden">
        <Swoosh className="top-0 right-0 size-40 text-cornflower lg:size-80" />
        <div className="rise mx-auto max-w-7xl px-4 py-16 sm:px-8 lg:py-28">
          <p className="mb-4 text-sm font-semibold text-slate">Independent preparation platform</p>
          <h1 id="hero-title" className="max-w-3xl text-3xl sm:text-4xl lg:text-5xl">Prepare for the Cardiff University Kazakhstan entrance test</h1>
          <p className="mt-6 max-w-xl text-lg text-muted">Practise Mathematics and Critical Thinking under exam timing, in a digital workspace.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton to="/exam/$mockId" params={{ mockId: "demo" }}>Try the demo exam</LinkButton>
            <LinkButton to="/pricing" variant="secondary">View plans</LinkButton>
          </div>
          <Wave className="mt-12 w-40 text-cornflower" />
        </div>
      </section>

      <section aria-labelledby="format-title" className="border-y border-line bg-paper">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 lg:grid-cols-2">
          <div>
            <h2 id="format-title" className="text-2xl sm:text-3xl">The test at a glance</h2>
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {EXAM_SPEC.sections.map((section) => (
                <li key={section.id} className="py-4">
                  <h3 className="text-lg">{section.name}</h3>
                  <p className="mt-1 text-muted tabular-nums">
                    {section.mcq} multiple-choice{section.open > 0 && ` and ${section.open} open question`} in {section.minutes} minutes
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">{EXAM_SPEC.delivery}</p>
            <a href={EXAM_POLICY_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">
              Official entrance test policy (PDF, opens in a new tab)
            </a>
          </div>
          <dl className="divide-y divide-line self-start border-y border-line">
            {rules.map(([term, value]) => (
              <div key={term} className="grid gap-1 py-3 sm:grid-cols-[10rem_1fr]">
                <dt className="text-sm font-semibold">{term}</dt>
                <dd className="text-sm text-muted">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="steps-title" className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
        <h2 id="steps-title" className="text-2xl sm:text-3xl">How preparation works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="border-t-4 border-cornflower pt-4">
              <h3 className="text-base"><span className="tabular-nums">{i + 1}.</span> {title}</h3>
              <p className="mt-2 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-wrap gap-3">
          <LinkButton to="/register">Create an account</LinkButton>
          <LinkButton to="/help" variant="ghost">Read common questions</LinkButton>
        </div>
      </section>
    </PublicShell>
  );
}
