import { PublicShell } from "../../components/shells";
import { Card, LinkButton, PageHeader } from "../../components/ui";
import type { getPlans } from "../../data/api";
import { formatKzt } from "../../data/sample";
import { TestModeNote } from "../account/Checkout";

export function Pricing({ data }: { data: Awaited<ReturnType<typeof getPlans>> }) {
  const plans = [...data.freeMock ? [{ sku: "", title: "Free mock", priceKzt: 0 }] : [], ...data.products];
  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
        <PageHeader title="Plans" lead={data.freeMock ? "Start with the free mock."
          : data.enabled ? "One purchase unlocks the mock, with unlimited retakes." : "Payments are not open yet."} />
        {data.enabled && <TestModeNote>Test mode: paid checkout charges no money.</TestModeNote>}
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <li key={plan.sku} className="grid">
              <Card as="article" className="flex flex-col">
                <h2 className="text-lg">{plan.title}</h2>
                <p className="mt-2 mb-6 flex-1 font-display text-2xl font-bold text-heading tabular-nums">{plan.priceKzt === 0 ? "Free" : formatKzt(plan.priceKzt)}</p>
                {plan.priceKzt === 0
                  ? <LinkButton to="/mocks">Open the free mock</LinkButton>
                  : <LinkButton to="/checkout" variant="secondary">Pay with Kaspi (test)</LinkButton>}
              </Card>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted">Questions about access or payment? <LinkButton to="/help" variant="ghost">Go to help</LinkButton></p>
      </div>
    </PublicShell>
  );
}
