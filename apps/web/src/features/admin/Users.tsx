import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AdminShell } from "../../components/shells";
import { Badge, Button, Dialog, EmptyState, Field, PageHeader, Select, Table } from "../../components/ui";
import { grantMockAttempts, revokeMockAttempts } from "../../data/admin-api";
import { grantInput, revokeInput, ROLES, userFilter } from "./rules";
import { useAction } from "./useAction";

const route = getRouteApi("/admin/users");
const ANY_MOCK = "Any paid mock";
const day = (date: Date) => date.toISOString().slice(0, 10);

export function Users() {
  const { users, total, mocks } = route.useLoaderData();
  const filter = route.useSearch();
  const navigate = route.useNavigate();
  const [search, setSearch] = useState(filter.search ?? "");
  const [openId, setOpenId] = useState<string | null>(null);
  const open = users.find((u) => u.id === openId);
  const show = (next: { search?: string | undefined; role?: string | undefined }) => void navigate({ search: userFilter.parse(next) });

  return (
    <AdminShell>
      <PageHeader title="Users" />
      <div className="grid gap-4">
        <form className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); show({ ...filter, search: search || undefined }); }}>
          <Field label="Search by name or email" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select label="Role" options={["any role", ...ROLES]} value={filter.role ?? "any role"} onChange={(e) => show({ ...filter, role: e.target.value })} />
          <Button type="submit" variant="secondary">Search</Button>
        </form>
        <p role="status" className="text-sm text-muted">{users.length < total ? `Newest ${users.length} of ${total} users. Search to find the others.` : `${total} ${total === 1 ? "user" : "users"}`}</p>
        {users.length ? (
          <Table
            caption="Users"
            head={["Name", "Email", "Role", "Status", "Joined", "Action"]}
            rows={users.map((u) => ({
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
          <EmptyState title="No users match" action={<Button variant="secondary" onClick={() => { setSearch(""); show({}); }}>Clear filters</Button>} />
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
                    {e.grantedBy && !e.sourceOrderId && !e.revokedAt && <Revoke entitlementId={e.id} />}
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

function Revoke({ entitlementId }: { entitlementId: string }) {
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [invalid, setInvalid] = useState("");
  const { busy, error, run } = useAction();

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = revokeInput.safeParse({ entitlementId, reason });
    setInvalid(parsed.error?.issues[0]?.message ?? "");
    if (parsed.success) await run(() => revokeMockAttempts({ data: parsed.data }), "Revoked.");
  }

  if (!asking) return <Button variant="secondary" onClick={() => setAsking(true)}>Revoke</Button>;
  return (
    <form onSubmit={submit} noValidate className="grid gap-2">
      <Field label="Reason for revoking" value={reason} error={invalid} onChange={(e) => setReason(e.target.value)} />
      <Button type="submit" disabled={busy}>Confirm revoke</Button>
      {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
    </form>
  );
}

function GrantForm({ userId, mocks }: { userId: string; mocks: readonly { id: string; title: string; code: string; available: boolean }[] }) {
  const [mock, setMock] = useState(ANY_MOCK);
  const [credits, setCredits] = useState("1");
  const [reason, setReason] = useState("");
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { busy, message, error, run } = useAction();
  const label = (m: { title: string; code: string }) => `${m.title} (${m.code})`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = grantInput.safeParse({
      requestId, userId, examTemplateId: mocks.find((m) => label(m) === mock)?.id ?? null, credits: Number(credits), reason,
    });
    setErrors(Object.fromEntries((parsed.error?.issues ?? []).map((i) => [i.path[0], i.message])));
    if (parsed.success && await run(() => grantMockAttempts({ data: parsed.data }), "Access granted.")) {
      setReason("");
      setRequestId(crypto.randomUUID());
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-3">
      <Select label="Mock" options={[ANY_MOCK, ...mocks.filter((m) => m.available).map(label)]} value={mock} onChange={(e) => setMock(e.target.value)} />
      <Field label="Attempts" type="number" min={1} max={100} value={credits} error={errors.credits} onChange={(e) => setCredits(e.target.value)} />
      <Field label="Reason" value={reason} error={errors.reason} onChange={(e) => setReason(e.target.value)} />
      <Button type="submit" disabled={busy}>Grant access</Button>
      <p role="status" className="text-sm text-muted">{message}</p>
      {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
    </form>
  );
}
