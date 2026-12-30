import { getRouteApi } from "@tanstack/react-router";
import { AdminShell } from "../../components/shells";
import { Card, CardTitle, LinkButton, PageHeader, Stat } from "../../components/ui";

const route = getRouteApi("/admin/");

export function AdminDashboard() {
  const { questions, inReview, publishedExams, submittedAttempts, people } = route.useLoaderData();
  const areas = [
    { title: "Question bank", stat: questions, label: "Questions", to: "/admin/questions" as const, action: "Open question bank" },
    { title: "Content review", stat: inReview, label: "Waiting for review", to: "/admin/review" as const, action: "Open review queue" },
    { title: "Exam builder", stat: publishedExams, label: "Published exams", hint: `${submittedAttempts} submitted attempts`, to: "/admin/exams" as const, action: "Build an exam" },
    ...(people ? [
      { title: "Users", stat: people.users, label: "Accounts", to: "/admin/users" as const, action: "Manage users" },
      { title: "Payments", stat: people.pendingOrders, label: "Pending orders", hint: `${people.paidOrders} paid`, to: "/admin/payments" as const, action: "View orders" },
    ] : []),
  ];
  return (
    <AdminShell>
      <PageHeader title="Admin overview" lead="Content, people and orders that need attention." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {areas.map((a) => (
          <Card key={a.to} className="flex flex-col items-start gap-4">
            <CardTitle>{a.title}</CardTitle>
            <Stat label={a.label} value={a.stat} hint={a.hint} />
            <LinkButton to={a.to} variant="secondary" className="mt-auto">{a.action}</LinkButton>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
