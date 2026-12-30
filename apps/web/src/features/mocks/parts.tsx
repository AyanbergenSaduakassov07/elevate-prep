import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppShell } from "../../components/shells";
import { Badge, EmptyState, LinkButton } from "../../components/ui";
import type { Mock } from "../../data/student-api";

export function AccessBadges({ mock }: { mock: Mock }) {
  return (
    <span className="flex flex-wrap gap-2">
      {mock.demo && <Badge tone="warn">Demo, not exam material</Badge>}
      {mock.access === "free" && <Badge tone="lime">Free</Badge>}
      {mock.access === "included" && <Badge tone="info">Included</Badge>}
      {mock.access === "locked" && <Badge tone="warn">Locked</Badge>}
      {mock.status === "completed" && <Badge tone="ok">Completed</Badge>}
    </span>
  );
}

export function BackLink({ mockId, children }: { mockId?: string; children: ReactNode }) {
  const className = "mb-2 inline-flex min-h-11 items-center text-sm font-semibold text-slate underline";
  return mockId
    ? <Link to="/mocks/$mockId" params={{ mockId }} className={className}>{children}</Link>
    : <Link to="/mocks" className={className}>{children}</Link>;
}

/** Shown in place of the pre-exam steps for a mock the student cannot open. */
export function Locked({ mock }: { mock: Mock }) {
  return (
    <AppShell>
      <EmptyState title={`${mock.title} is locked`} action={<LinkButton to="/mocks">Back to mock exams</LinkButton>}>
        Your current access does not include this mock.
      </EmptyState>
    </AppShell>
  );
}
