import { PublicShell } from "../../components/shells";
import { Card, LinkButton, PageHeader, SampleNote, Unavailable } from "../../components/ui";
import { PLANS, formatKzt } from "../../data/sample";

export function Pricing() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
        <PageHeader title="Plans" lead="Start with the free demo. Paid plans are not on sale yet." />
        <SampleNote>Placeholder prices for demonstration. Final prices, plan contents and refund terms have not been published.</SampleNote>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {PLANS.map((plan) => (
            <li key={plan.id} className="grid">
              <Card as="article" className="flex flex-col">
                <h2 className="text-lg">{plan.name}</h2>
                <p className="mt-2 font-display text-2xl font-bold text-heading tabular-nums">{plan.priceKzt === 0 ? "Free" : formatKzt(plan.priceKzt)}</p>
                <ul className="mt-4 mb-6 flex-1 list-disc space-y-2 pl-5 text-sm text-muted">
                  {plan.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
                {plan.priceKzt === 0
                  ? <LinkButton to="/exam/$mockId" params={{ mockId: "demo" }}>Try the demo exam</LinkButton>
                  : <Unavailable reason="Payments are not open yet">Buy {plan.name}</Unavailable>}
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted">Questions about access or payment? <LinkButton to="/help" variant="ghost">Go to help</LinkButton></p>
      </div>
    </PublicShell>
  );
}
