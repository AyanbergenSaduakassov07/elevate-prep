import { useState } from "react";
import { PublicShell } from "../../components/shells";
import { Button, EmptyState, Field, PageHeader, Unavailable } from "../../components/ui";
import { EXAM_POLICY_URL } from "../../data/exam-spec";
import { searchFaqs } from "./faq";

export function Help() {
  const [query, setQuery] = useState("");
  const results = searchFaqs(query);

  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-8 sm:py-16">
        <PageHeader title="Help and support" lead="Common questions about the test and about elevate." />
        <Field label="Search questions" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        <p role="status" className="mt-2 mb-4 text-sm text-muted">{results.length} {results.length === 1 ? "question" : "questions"}</p>
        {results.length === 0 ? (
          <EmptyState title="No matching questions" action={<Button variant="secondary" onClick={() => setQuery("")}>Clear search</Button>}>
            Try a shorter word, such as “calculator” or “account”.
          </EmptyState>
        ) : (
          <div className="divide-y divide-line border-y border-line">
            {results.map(({ q, a }) => (
              <details key={q}>
                <summary className="flex min-h-11 items-center py-3 font-semibold">{q}</summary>
                <p className="pb-4 text-muted">{a}</p>
              </details>
            ))}
          </div>
        )}
        <section aria-labelledby="more-help" className="mt-10">
          <h2 id="more-help" className="text-lg">Still need help?</h2>
          <p className="mt-2 text-sm text-muted">
            For admission and test rules, the university’s policy is the authority:{" "}
            <a href={EXAM_POLICY_URL} target="_blank" rel="noreferrer" className="font-semibold text-slate underline">entrance test policy (PDF, opens in a new tab)</a>.
          </p>
          <div className="mt-4"><Unavailable reason="No support channel has been set up yet">Contact support</Unavailable></div>
        </section>
      </div>
    </PublicShell>
  );
}
