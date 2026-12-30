import { AppShell } from "../../components/shells";
import { EmptyState, LinkButton, PageHeader } from "../../components/ui";

export function Achievements() {
  return (
    <AppShell>
      <PageHeader title="achievements" lead="Milestones from your preparation. Work at your own pace." />
      <div className="mt-6">
        <EmptyState title="Achievements are not tracked yet" action={<LinkButton to="/practice" variant="secondary">Practise</LinkButton>}>
          Nothing is counted towards milestones at the moment. Your mock scores are under Results.
        </EmptyState>
      </div>
    </AppShell>
  );
}
