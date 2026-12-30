import { useRef, useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Button, Card, CardTitle, Check, EmptyState, LinkButton, PageHeader, SampleNote } from "../../components/ui";
import { confirmMockPayment, createCheckout, type getCheckout } from "../../data/api";
import { formatKzt } from "../../data/sample";

type Result = "confirm" | "paid" | "failed" | "error" | null;

export function Checkout({ data }: { data: Awaited<ReturnType<typeof getCheckout>> }) {
  const [sku, setSku] = useState(data.products[0]?.sku ?? "");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);
  // One key per order: a retry after a lost reply reuses it, a settled order gets a new one.
  const key = useRef("");
  const product = data.products.find((p) => p.sku === sku);

  async function pay(outcome: "paid" | "failed") {
    if (!agreed) return setResult("confirm");
    setBusy(true);
    setResult(null);
    try {
      key.current ||= crypto.randomUUID();
      const { orderId } = await createCheckout({ data: { sku, idempotencyKey: key.current } });
      const { status } = await confirmMockPayment({ data: { orderId, outcome } });
      key.current = "";
      setResult(status === "paid" ? "paid" : "failed");
    } catch (error) {
      console.error("test payment failed", error);
      setResult("error");
    } finally {
      setBusy(false);
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void pay("paid");
  };

  return (
    <AppShell>
      <PageHeader title="Checkout" lead="Test payment. No money moves." />
      {!data.enabled || data.products.length === 0 ? (
        <EmptyState title="Payments are not open" action={<LinkButton to="/mocks" variant="secondary">Back to mock exams</LinkButton>}>Nothing can be bought at the moment.</EmptyState>
      ) : (
        <div className="grid gap-6">
          <SampleNote>This is a test payment. No payment provider is connected, no card is asked for and no money is charged. Prices are placeholders.</SampleNote>
          <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <Card>
              <fieldset>
                <legend className="mb-3 font-display font-bold text-heading">Choose a product</legend>
                <div className="grid gap-3">
                  {data.products.map((p) => (
                    <label key={p.sku} className="flex cursor-pointer items-start gap-3 rounded-[6px] border border-control p-3 has-checked:border-slate has-checked:bg-selected">
                      <input type="radio" name="product" value={p.sku} checked={p.sku === sku} onChange={() => { setSku(p.sku); key.current = ""; setResult(null); }} className="mt-1 size-5 shrink-0 accent-slate" />
                      <span>
                        <span className="font-semibold">{p.title}</span>
                        <span className="block text-sm">{formatKzt(p.priceKzt)} (placeholder price)</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </Card>
            <Card>
              <CardTitle>Order summary</CardTitle>
              {product && <p className="mb-4 flex justify-between gap-4"><span>{product.title}</span><strong className="tabular-nums">{formatKzt(product.priceKzt)}</strong></p>}
              <Check checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setResult(null); }} aria-describedby="checkout-result">
                I understand this is a test payment and nothing is charged.
              </Check>
              <Button type="submit" disabled={busy} className="mt-3 w-full">Pay (test, no money)</Button>
              <Button variant="secondary" disabled={busy} className="mt-2 w-full" onClick={() => void pay("failed")}>Simulate a decline</Button>
              <div id="checkout-result" role="status" className="mt-4 text-sm">
                {result === "confirm" && <p className="font-semibold text-bad">Tick the box to confirm before continuing.</p>}
                {result === "paid" && <p className="rounded-[6px] bg-ok-bg p-3 text-ok">Test payment approved. Nothing was charged. Your mock attempts are ready.</p>}
                {result === "failed" && <p className="rounded-[6px] bg-bad-bg p-3 text-bad">Test decline. Nothing was charged and nothing was added.</p>}
                {result === "error" && <p className="rounded-[6px] bg-bad-bg p-3 text-bad">The test payment did not finish. Try again.</p>}
              </div>
              {result === "paid" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <LinkButton to="/mocks">Go to mock exams</LinkButton>
                  <LinkButton to="/purchases" variant="secondary">Purchase history</LinkButton>
                </div>
              )}
            </Card>
          </form>
        </div>
      )}
    </AppShell>
  );
}
