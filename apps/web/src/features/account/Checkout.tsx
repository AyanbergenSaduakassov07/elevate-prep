import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { renderSVG } from "uqr";
import { AppShell } from "../../components/shells";
import { Button, buttonClass, Card, CardTitle, EmptyState, LinkButton, PageHeader } from "../../components/ui";
import { confirmMockPayment, createCheckout, getPayment } from "../../data/api";
import { formatKzt } from "../../data/sample";

type Plans = { enabled: boolean; products: readonly { sku: string; title: string; priceKzt: number }[] };
type Payment = NonNullable<Awaited<ReturnType<typeof getPayment>>>;

const POLL_MS = 3000;

export function TestModeNote({ children = "Test mode. No money is charged and nothing is sent to Kaspi." }: { children?: ReactNode }) {
  return <p className="border-l-4 border-cornflower bg-hover px-3 py-2 text-sm">{children}</p>;
}

export function Checkout({ data }: { data: Plans & { owned: boolean; order?: string; payment: Payment | null } }) {
  return (
    <AppShell>
      <PageHeader title="Checkout" lead="Pay with Kaspi. Test mode." />
      {!data.enabled || data.products.length === 0 ? (
        <EmptyState title="Payments are not open" action={<LinkButton to="/mocks" variant="secondary">Back to mock exams</LinkButton>}>Nothing can be bought at the moment.</EmptyState>
      ) : (
        <div className="grid max-w-xl gap-6">
          <TestModeNote />
          {!data.order ? data.owned
            ? <EmptyState title="The mock is already unlocked" action={<LinkButton to="/mocks">Go to mock exams</LinkButton>}>You can retake it as often as you like.</EmptyState>
            : <Products products={data.products} />
            : data.payment ? <PaymentScreen key={data.payment.orderId} initial={data.payment} />
              : <EmptyState title="Payment not found" action={<LinkButton to="/checkout">Back to checkout</LinkButton>} />}
        </div>
      )}
    </AppShell>
  );
}

function Products({ products }: { products: Plans["products"] }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  // One key per product until its order exists, so a retry after a lost reply reuses the order.
  const keys = useRef(new Map<string, string>());

  async function pay(sku: string) {
    setBusy(true);
    setError(false);
    try {
      const key = keys.current.get(sku) ?? crypto.randomUUID();
      keys.current.set(sku, key);
      const { orderId } = await createCheckout({ data: { sku, idempotencyKey: key } });
      keys.current.delete(sku);
      await navigate({ to: "/checkout", search: { order: orderId } });
    } catch (cause) {
      console.error("test checkout failed", cause);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {products.map((p) => (
        <Card key={p.sku}>
          <CardTitle>{p.title}</CardTitle>
          <p className="mb-2 text-sm text-muted">One purchase. Retake the mock as often as you like.</p>
          <p className="mb-4 font-display text-2xl font-bold text-heading tabular-nums">{formatKzt(p.priceKzt)}</p>
          <Button disabled={busy} className="w-full" onClick={() => void pay(p.sku)}>Pay with Kaspi (test)</Button>
        </Card>
      ))}
      <p role="alert" className="text-sm font-semibold text-bad">{error && "The payment could not be started. Try again."}</p>
    </>
  );
}

/** Waiting, then paid, declined or timed out. Only the server decides which. */
function PaymentScreen({ initial }: { initial: Payment }) {
  const [payment, setPayment] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { orderId, status } = payment;

  async function refresh() {
    const next = await getPayment({ data: orderId });
    if (next) setPayment(next);
  }

  useEffect(() => {
    if (status !== "pending") return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      try {
        await refresh();
        setProblem("");
      } catch (cause) {
        console.error("payment status check failed", cause);
        setProblem("Cannot reach the server. Still trying.");
      }
      if (!stopped) timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS);
    return () => { stopped = true; clearTimeout(timer); };
  }, [orderId, status]);

  async function simulate(outcome: "paid" | "failed") {
    setBusy(true);
    setProblem("");
    try {
      await confirmMockPayment({ data: { orderId, outcome } });
      await refresh();
    } catch (cause) {
      console.error("test payment failed", cause);
      setProblem("The test payment did not finish. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <div role="status">
        {status === "pending" && <><CardTitle>Waiting for payment</CardTitle><p>{formatKzt(payment.amountKzt)}. This page updates by itself. An unpaid payment closes after {payment.ttlMinutes} minutes.</p></>}
        {status === "paid" && <><CardTitle>Test payment approved</CardTitle><p className="rounded-[6px] bg-ok-bg p-3 text-ok">Nothing was charged. The mock is unlocked, with unlimited retakes.</p></>}
        {status === "failed" && <><CardTitle>Payment declined</CardTitle><p className="rounded-[6px] bg-bad-bg p-3 text-bad">Test decline. Nothing was charged and nothing was added.</p></>}
        {status === "cancelled" && <><CardTitle>Payment timed out</CardTitle><p className="rounded-[6px] bg-bad-bg p-3 text-bad">It was not paid in time. Nothing was charged and nothing was added.</p></>}
        {status === "refunded" && <><CardTitle>Payment refunded</CardTitle><p>This payment was returned.</p></>}
      </div>

      {status === "pending" && (
        <>
          <div className="mt-4 md:hidden">
            {payment.kaspiLink
              ? <a href={payment.kaspiLink} className={buttonClass("primary", "w-full")}>Open Kaspi</a>
              : <p className="text-sm text-muted">We cannot open the Kaspi app for you yet: Kaspi publishes no link for this that a website can create. In test mode, use the buttons below instead.</p>}
          </div>
          <div className="mt-4 hidden md:block">
            <img
              src={`data:image/svg+xml,${encodeURIComponent(renderSVG(payment.testUrl))}`}
              alt="QR code that opens this test payment" width={208} height={208} className="border border-line"
            />
            <p className="mt-2 text-sm text-muted">Scan with your phone camera to open this test payment there. Log in with the same account; if the phone asks you to log in first, open Purchases there and press Continue. This is not a Kaspi QR code, so the Kaspi app cannot pay it.</p>
          </div>
          <fieldset className="mt-5 border-t border-line pt-4">
            <legend className="sr-only">Test controls</legend>
            <p className="mb-2 text-sm font-semibold">Test controls: play the part of Kaspi</p>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => void simulate("paid")}>Approve test payment</Button>
              <Button variant="secondary" disabled={busy} onClick={() => void simulate("failed")}>Decline</Button>
            </div>
          </fieldset>
        </>
      )}

      <p role="alert" className="mt-3 text-sm font-semibold text-bad">{problem}</p>

      {status !== "pending" && (
        <div className="mt-3 flex flex-wrap gap-2">
          {status === "paid" ? <LinkButton to="/mocks">Go to mock exams</LinkButton> : <LinkButton to="/checkout">Try again</LinkButton>}
          <LinkButton to="/purchases" variant="secondary">Purchase history</LinkButton>
        </div>
      )}
    </Card>
  );
}
