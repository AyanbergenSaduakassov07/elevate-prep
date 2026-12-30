import { AppShell } from "../../components/shells";
import { Badge, EmptyState, LinkButton, PageHeader, Table } from "../../components/ui";
import type { getPurchases } from "../../data/api";
import { formatKzt } from "../../data/sample";
import { formatDay } from "../practice/parts";
import { TestModeNote } from "./Checkout";

const STATUS = {
  pending: ["warn", "Waiting"], paid: ["ok", "Paid (test)"], failed: ["bad", "Declined"],
  cancelled: ["bad", "Timed out"], refunded: ["neutral", "Refunded"],
} as const;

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
          <TestModeNote>Orders here are test payments. No money was charged.</TestModeNote>
          <Table
            caption="Orders"
            head={["Product", "Date", "Amount", "Status"]}
            rows={data.orders.map((o) => ({
              key: o.id,
              cells: [o.title, formatDay(o.date), formatKzt(o.amountKzt), <span key="s" className="flex flex-wrap items-center gap-2">
                <Badge tone={STATUS[o.status][0]}>{STATUS[o.status][1]}</Badge>
                {o.status === "pending" && <LinkButton to="/checkout" search={{ order: o.id }} variant="ghost">Continue</LinkButton>}
              </span>],
            }))}
          />
        </div>
      )}
    </AppShell>
  );
}
