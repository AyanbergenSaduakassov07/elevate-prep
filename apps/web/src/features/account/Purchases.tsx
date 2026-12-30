import { AppShell } from "../../components/shells";
import { EmptyState, LinkButton, PageHeader } from "../../components/ui";

export function Purchases() {
  return (
    <AppShell>
      <PageHeader title="Purchase history" actions={<LinkButton to="/checkout">Open mock checkout</LinkButton>} />
      <EmptyState title="No purchases yet">Payments are not open. Orders will appear here once they are.</EmptyState>
    </AppShell>
  );
}
