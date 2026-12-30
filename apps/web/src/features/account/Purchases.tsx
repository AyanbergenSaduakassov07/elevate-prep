import { getRouteApi } from "@tanstack/react-router";
import { AppShell } from "../../components/shells";
import { Badge, EmptyState, LinkButton, PageHeader, SampleNote, Table, Unavailable, type Tone } from "../../components/ui";
import { formatKzt } from "../../data/sample";
import type { OrderStatus } from "./data";

const route = getRouteApi("/purchases");
const STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  paid: { label: "Paid (sample)", tone: "ok" },
  declined: { label: "Declined", tone: "bad" },
  pending: { label: "Pending", tone: "warn" },
};

export function Purchases() {
  const orders = route.useLoaderData();
  return (
    <AppShell>
      <PageHeader title="Purchase history" actions={<LinkButton to="/checkout">Open mock checkout</LinkButton>} />
      {orders.length ? (
        <div className="grid gap-5">
          <SampleNote>Sample orders. No payment was taken and the amounts are placeholders.</SampleNote>
          <Table
            caption="Orders"
            head={["Order", "Date", "Plan", "Amount", "Status"]}
            rows={orders.map((o) => ({
              key: o.id,
              cells: [o.id, o.date, o.plan, formatKzt(o.amountKzt), <Badge tone={STATUS[o.status].tone}>{STATUS[o.status].label}</Badge>],
            }))}
          />
          <Unavailable reason="Receipts need a connected payment provider.">Download receipt</Unavailable>
        </div>
      ) : (
        <EmptyState title="No purchases yet">Orders appear here after you buy a plan.</EmptyState>
      )}
    </AppShell>
  );
}
