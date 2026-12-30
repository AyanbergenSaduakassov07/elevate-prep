import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, EmptyState, PageHeader, Select, Table } from "../../components/ui";

const route = getRouteApi("/admin/payments");
const FILTER = ["all", "pending", "paid", "failed", "cancelled", "refunded"];

export function Payments() {
  const orders = route.useLoaderData();
  const [status, setStatus] = useState("all");
  const shown = orders.filter((o) => status === "all" || o.status === status);
  return (
    <AdminShell>
      <PageHeader title="Payments" lead="Orders and their status. Read only." />
      <div className="grid gap-4">
        <div className="max-w-xs"><Select label="Status" options={FILTER} value={status} onChange={(e) => setStatus(e.target.value)} /></div>
        <p role="status" className="text-sm text-muted">{shown.length} of {orders.length} orders</p>
        {shown.length ? (
          <Table
            caption="Orders"
            head={["Order", "Date", "Account", "Product", "Amount", "Status"]}
            rows={shown.map((o) => ({
              key: o.id,
              cells: [
                o.id.slice(0, 8), o.createdAt.toISOString().slice(0, 10), o.email, o.product,
                `${(o.amountMinor / 100).toLocaleString("en-US")} ${o.currency}`,
                <Badge tone={o.status === "paid" ? "ok" : o.status === "pending" ? "warn" : "bad"}>{o.status}</Badge>,
              ],
            }))}
          />
        ) : (
          <EmptyState title={orders.length ? "No orders with this status" : "No orders yet"} />
        )}
      </div>
    </AdminShell>
  );
}
