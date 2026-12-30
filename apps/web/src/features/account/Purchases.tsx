import { AppShell } from "../../components/shells";
import { Badge, EmptyState, LinkButton, PageHeader, SampleNote, Table } from "../../components/ui";
import type { getPurchases } from "../../data/api";
import { formatKzt } from "../../data/sample";
import { formatDay } from "../practice/parts";

export function Purchases({ data }: { data: Awaited<ReturnType<typeof getPurchases>> }) {
  return (
    <AppShell>
      <PageHeader
        title="Purchase history"
        lead={`Paid mock attempts left: ${data.creditsLeft}`}
        actions={<LinkButton to="/checkout">Open checkout</LinkButton>}
      />
      {data.orders.length === 0 ? (
        <EmptyState title="No purchases yet">Your orders appear here.</EmptyState>
      ) : (
        <div className="space-y-4">
          <SampleNote>Orders here are test payments. No money was charged.</SampleNote>
          <Table
            caption="Orders"
            head={["Product", "Date", "Amount", "Status"]}
            rows={data.orders.map((o) => ({
              key: o.id,
              cells: [o.title, formatDay(o.date), formatKzt(o.amountKzt), <Badge key="s" tone={o.status === "paid" ? "ok" : o.status === "pending" ? "warn" : "bad"}>{o.status}</Badge>],
            }))}
          />
        </div>
      )}
    </AppShell>
  );
}
