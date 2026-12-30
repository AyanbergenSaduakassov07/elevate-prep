import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, EmptyState, Field, PageHeader, Select, Table } from "../../components/ui";
import { ORDER_STATUSES, orderFilter } from "./rules";

const route = getRouteApi("/admin/payments");
export function Payments() {
  const { orders, total } = route.useLoaderData();
  const filter = route.useSearch();
  const navigate = route.useNavigate();
  const [search, setSearch] = useState(filter.search ?? "");
  const show = (next: { search?: string | undefined; status?: string | undefined }) => void navigate({ search: orderFilter.parse(next) });
  return (
    <AdminShell>
      <PageHeader title="Payments" lead="Orders and their status. Read only." />
      <div className="grid gap-4">
        <form className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); show({ ...filter, search: search || undefined }); }}>
          <Field label="Search by account email" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Status" options={["all", ...ORDER_STATUSES]} value={filter.status ?? "all"} onChange={(e) => show({ ...filter, status: e.target.value })} />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
        <p role="status" className="text-sm text-muted">{orders.length < total ? `Newest ${orders.length} of ${total} orders. Search to find the others.` : `${total} ${total === 1 ? "order" : "orders"}`}</p>
        {orders.length ? (
          <Table
            caption="Orders"
            head={["Order", "Date", "Account", "Product", "Amount", "Status"]}
            rows={orders.map((o) => ({
              key: o.id,
              cells: [
                o.id.slice(0, 8), o.createdAt.toISOString().slice(0, 10), o.email, o.product,
                `${(o.amountMinor / 100).toLocaleString("en-US")} ${o.currency}`,
                <Badge tone={o.status === "paid" ? "ok" : o.status === "pending" ? "warn" : "bad"}>{o.status}</Badge>,
              ],
            }))}
          />
        ) : (
          <EmptyState title={filter.search || filter.status ? "No orders match" : "No orders yet"} />
        )}
      </div>
    </AdminShell>
  );
}
