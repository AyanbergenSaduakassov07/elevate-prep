import { getRouteApi } from "@tanstack/react-router";
import { AdminShell } from "../../components/shells";
import { Card, CardTitle, LinkButton, PageHeader, SampleNote, Stat } from "../../components/ui";

const route = getRouteApi("/admin/");

export function AdminDashboard() {
  const { questions, users, payments } = route.useLoaderData();
  const count = (status: string) => questions.filter((q) => q.status === status).length;
  const areas = [
    { title: "Question bank", stat: `${questions.length}`, label: "Questions", to: "/admin/questions", action: "Open question bank" },
    { title: "Content review", stat: `${count("in_review")}`, label: "Waiting for review", to: "/admin/review", action: "Open review queue" },
    { title: "Exam builder", stat: `${count("published")}`, label: "Published questions", to: "/admin/exams", action: "Build an exam" },
    { title: "Users", stat: `${users.filter((u) => u.active).length}`, label: "Active accounts", to: "/admin/users", action: "Manage users" },
    { title: "Payments", stat: `${payments.filter((p) => p.status === "pending").length}`, label: "Pending orders", to: "/admin/payments", action: "View orders" },
  ] as const;
  return (
    <AdminShell>
      <PageHeader title="Admin overview" lead="Content, people and orders that need attention." />
      <div className="grid gap-5">
        <SampleNote>Sample data. These screens have no sign-in or server checks yet, so they must not be deployed with real data.</SampleNote>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {areas.map((a) => (
            <Card key={a.to} className="flex flex-col items-start gap-4">
              <CardTitle>{a.title}</CardTitle>
              <Stat label={a.label} value={a.stat} />
              <LinkButton to={a.to} variant="secondary" className="mt-auto">{a.action}</LinkButton>
            </Card>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
