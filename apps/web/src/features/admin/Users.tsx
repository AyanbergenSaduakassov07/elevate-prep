import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Dialog, EmptyState, Field, PageHeader, Select, Table } from "../../components/ui";
import { grantMockAttempts } from "../../data/admin-api";
import { grantInput } from "./rules";
import { useAction } from "./useAction";

const route = getRouteApi("/admin/users");
const ROLES = ["any role", "student", "content_admin", "admin"];
const ANY_MOCK = "Any paid mock";
const day = (date: Date) => date.toISOString().slice(0, 10);

export function Users() {
  const { users, mocks } = route.useLoaderData();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("any role");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = users.find((u) => u.id === openId);
  const shown = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase()) && (role === "any role" || u.role === role));

  return (
    <AdminShell>
      <PageHeader title="Users" />
      <div className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Search by name or email" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Role" options={ROLES} value={role} onChange={(e) => setRole(e.target.value)} />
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
                <Badge tone={u.banned ? "bad" : u.emailVerified ? "ok" : "warn"}>{u.banned ? "Suspended" : u.emailVerified ? "Active" : "Unverified"}</Badge>,
                day(u.createdAt),
                <Button variant="secondary" onClick={() => setOpenId(u.id)} aria-label={`Manage ${u.email}`}>Manage</Button>,
              ],
            }))}
          />
        ) : (
          <EmptyState title="No users match" action={<Button variant="secondary" onClick={() => { setSearch(""); setRole("any role"); }}>Clear filters</Button>} />
        )}
      </div>
      <Dialog open={open !== undefined} onClose={() => setOpenId(null)} title={open?.name ?? "User"}>
        {open && (
          <div className="grid gap-4">
            <p className="text-sm text-muted">{open.email}</p>
            <div className="text-sm">
              <h3 className="font-semibold">Access</h3>
              {open.entitlements.length === 0 && <p className="text-muted">No entitlements.</p>}
              <ul>
                {open.entitlements.map((e) => (
                  <li key={e.id}>
                    {mocks.find((m) => m.id === e.examTemplateId)?.title ?? (e.examTemplateId ? "One mock" : ANY_MOCK)}: {e.kind === "mock_unlock" ? "unlocked, unlimited retakes" : `${e.creditsUsed} of ${e.creditsTotal} used`}
                    {e.reason && ` (${e.reason})`}{e.revokedAt && " (revoked)"}
                  </li>
                ))}
              </ul>
            </div>
            <GrantForm key={open.id} userId={open.id} mocks={mocks} />
          </div>
        )}
      </Dialog>
    </AdminShell>
  );
}

function GrantForm({ userId, mocks }: { userId: string; mocks: readonly { id: string; title: string; code: string }[] }) {
  const [mock, setMock] = useState(ANY_MOCK);
  const [credits, setCredits] = useState("1");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { busy, message, error, run } = useAction();
  const label = (m: { title: string; code: string }) => `${m.title} (${m.code})`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = grantInput.safeParse({
      userId, examTemplateId: mocks.find((m) => label(m) === mock)?.id ?? null, credits: Number(credits), reason,
    });
    setErrors(Object.fromEntries((parsed.error?.issues ?? []).map((i) => [i.path[0], i.message])));
    if (parsed.success && await run(() => grantMockAttempts({ data: parsed.data }), "Access granted.")) setReason("");
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-3">
      <Select label="Mock" options={[ANY_MOCK, ...mocks.map(label)]} value={mock} onChange={(e) => setMock(e.target.value)} />
      <Field label="Attempts" type="number" min={1} max={100} value={credits} error={errors.credits} onChange={(e) => setCredits(e.target.value)} />
      <Field label="Reason" value={reason} error={errors.reason} onChange={(e) => setReason(e.target.value)} />
      <Button type="submit" disabled={busy}>Grant access</Button>
      <p role="status" className="text-sm text-muted">{message}</p>
      {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
    </form>
  );
}
