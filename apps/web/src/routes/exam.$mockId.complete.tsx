import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/shells";
import { getAttempts } from "../data/api";
import { ExamComplete } from "../features/exam/ExamComplete";
import { routeStates } from "../features/results/states";

export const Route = createFileRoute("/exam/$mockId/complete")({
  head: () => ({ meta: [{ title: "Exam submitted · elevate prep" }] }),
  validateSearch: (search: Record<string, unknown>) => ({ attempt: typeof search.attempt === "string" ? search.attempt : "" }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => (await getAttempts()).find((a) => a.id === deps.attempt) ?? null,
  component: ExamComplete,
  ...routeStates(AppShell),
});
