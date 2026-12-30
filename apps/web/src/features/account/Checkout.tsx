import { useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Button, Card, CardTitle, Check, LinkButton, PageHeader, SampleNote, Select } from "../../components/ui";
import { formatKzt } from "../../data/sample";
import { PAID_PLANS } from "./data";

const OUTCOMES = ["Approved", "Declined"];

export function Checkout() {
  const [planId, setPlanId] = useState<string>(PAID_PLANS[0]?.id ?? "");
  const [outcome, setOutcome] = useState("Approved");
  const [agreed, setAgreed] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const plan = PAID_PLANS.find((p) => p.id === planId);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!agreed) return setResult("error");
    setResult(outcome);
  }

  return (
    <AppShell>
      <PageHeader title="Checkout" lead="A walk-through of the purchase flow." />
      <div className="grid gap-6">
        <SampleNote>Mock checkout. No payment provider is connected, no money moves and no access is granted. Prices are placeholders, not an offer.</SampleNote>
        <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <Card>
            <fieldset>
              <legend className="mb-3 font-display font-bold text-heading">Choose a plan</legend>
              <div className="grid gap-3">
                {PAID_PLANS.map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-start gap-3 rounded-[6px] border border-control p-3 has-checked:border-slate has-checked:bg-selected">
                    <input type="radio" name="plan" value={p.id} checked={p.id === planId} onChange={() => { setPlanId(p.id); setResult(null); }} className="mt-1 size-5 shrink-0 accent-slate" />
                    <span>
                      <span className="font-semibold">{p.name}</span>
                      <span className="block text-sm">{formatKzt(p.priceKzt)} (placeholder price)</span>
                      <span className="block text-sm text-muted">{p.items.join(", ")}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Card>
          <Card>
            <CardTitle>Order summary</CardTitle>
            {plan && <p className="mb-4 flex justify-between gap-4"><span>{plan.name}</span><strong className="tabular-nums">{formatKzt(plan.priceKzt)}</strong></p>}
            <Select label="Test outcome to simulate" options={OUTCOMES} value={outcome} onChange={(e) => { setOutcome(e.target.value); setResult(null); }} />
            <div className="mt-3">
              <Check checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setResult(null); }} aria-describedby="checkout-result">
                I understand this is a test and nothing is charged.
              </Check>
            </div>
            <Button type="submit" className="mt-3 w-full">Run mock payment</Button>
            <div id="checkout-result" role="status" className="mt-4 text-sm">
              {result === "error" && <p className="font-semibold text-bad">Tick the box to confirm before continuing.</p>}
              {result === "Approved" && <p className="rounded-[6px] bg-ok-bg p-3 text-ok">Simulated approval for {plan?.name}. Nothing was charged and no access was granted.</p>}
              {result === "Declined" && <p className="rounded-[6px] bg-bad-bg p-3 text-bad">Simulated decline. Nothing was charged. Change the test outcome to try again.</p>}
            </div>
            {result === "Approved" && <LinkButton to="/purchases" variant="secondary" className="mt-3">Purchase history</LinkButton>}
          </Card>
        </form>
      </div>
    </AppShell>
  );
}
