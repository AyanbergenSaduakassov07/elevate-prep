import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Dialog, EmptyState, Field, PageHeader, SampleNote, Select, Table } from "../../components/ui";
import type { Role, User } from "./data";

const route = getRouteApi("/admin/users");
const ROLES: readonly Role[] = ["student", "editor", "admin"];

export function Users() {
  const [users, setUsers] = useState<readonly User[]>(route.useLoaderData());
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("any role");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = users.find((u) => u.id === openId);
  const shown = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase()) && (role === "any role" || u.role === role));
  const update = (patch: Partial<User>) => setUsers((list) => list.map((u) => (u.id === openId ? { ...u, ...patch } : u)));

  return (
    <AdminShell>
      <PageHeader title="Users" />
      <div className="grid gap-4">
        <SampleNote>Invented accounts. Changes are not stored.</SampleNote>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Search by name or email" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Role" options={["any role", ...ROLES]} value={role} onChange={(e) => setRole(e.target.value)} />
        </div>
        <p role="status" className="text-sm text-muted">{shown.length} of {users.length} users</p>
        {shown.length ? (
          <Table
            caption="Users"
            head={["Name", "Email", "Role", "Status", "Joined", "Action"]}
            rows={shown.map((u) => ({
              key: u.id,
              cells: [
                u.name, u.email, u.role,
                <Badge tone={u.active ? "ok" : "bad"}>{u.active ? "Active" : "Suspended"}</Badge>,
                u.joined,
                <Button variant="secondary" onClick={() => setOpenId(u.id)} aria-label={`Manage ${u.name}`}>Manage</Button>,
              ],
            }))}
          />
        ) : (
          <EmptyState title="No users match" action={<Button variant="secondary" onClick={() => { setSearch(""); setRole("any role"); }}>Clear filters</Button>} />
        )}
      </div>
      <Dialog
        open={open !== undefined}
        onClose={() => setOpenId(null)}
        title={open?.name ?? "User"}
        footer={open && <Button variant={open.active ? "danger" : "secondary"} onClick={() => update({ active: !open.active })}>{open.active ? "Suspend account" : "Restore account"}</Button>}
      >
        {open && (
          <div className="grid gap-4">
            <Select label="Role" options={ROLES} value={open.role} onChange={(e) => update({ role: e.target.value as Role })} />
            <p role="status" className="text-sm text-muted">{open.email}. Account is {open.active ? "active" : "suspended"}.</p>
          </div>
        )}
      </Dialog>
    </AdminShell>
  );
}
