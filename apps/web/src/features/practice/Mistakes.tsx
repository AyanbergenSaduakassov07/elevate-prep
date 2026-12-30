import { AppShell } from "../../components/shells";
import { EmptyState, LinkButton, PageHeader } from "../../components/ui";

export function Mistakes() {
  return (
    <AppShell>
      <PageHeader title="mistakes" lead="Questions worth a second look. Each one is a chance to learn the method." />
      <div className="mt-6">
        <EmptyState title="Mistake review is not collected yet" action={<LinkButton to="/results" variant="secondary">Review a finished mock</LinkButton>}>
          To see what you got wrong, open a finished mock under Results and filter by incorrect answers.
        </EmptyState>
      </div>
    </AppShell>
  );
}
