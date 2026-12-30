import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, EmptyState, PageHeader, SampleNote, Select, Table, Unavailable } from "../../components/ui";
import { formatKzt } from "../../data/sample";

const route = getRouteApi("/admin/payments");
const FILTER = ["all", "paid", "pending", "declined"];

export function Payments() {
  const payments = route.useLoaderData();
  const [status, setStatus] = useState("all");
  const shown = payments.filter((p) => status === "all" || p.status === status);
  return (
    <AdminShell>
      <PageHeader title="Payments" lead="Orders and their status." />
      <div className="grid gap-4">
        <SampleNote>Mock orders with placeholder amounts. No payment provider is connected.</SampleNote>
        <div className="max-w-xs"><Select label="Status" options={FILTER} value={status} onChange={(e) => setStatus(e.target.value)} /></div>
        <p role="status" className="text-sm text-muted">{shown.length} of {payments.length} orders</p>
        {shown.length ? (
          <Table
            caption="Orders"
            head={["Order", "Date", "Account", "Plan", "Amount", "Status"]}
            rows={shown.map((p) => ({
              key: p.id,
              cells: [p.id, p.date, p.email, p.plan, formatKzt(p.amountKzt), <Badge tone={p.status === "paid" ? "ok" : p.status === "pending" ? "warn" : "bad"}>{p.status}</Badge>],
            }))}
          />
        ) : (
          <EmptyState title="No orders with this status">Choose another status.</EmptyState>
        )}
        <Unavailable reason="Refunds and reconciliation need a connected payment provider.">Refund an order</Unavailable>
      </div>
    </AdminShell>
  );
}
