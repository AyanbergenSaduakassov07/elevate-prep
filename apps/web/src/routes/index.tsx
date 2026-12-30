import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: IndexPage,
});

function IndexPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-6 text-slate">
      <div className="max-w-md text-center">
        <p className="text-sm font-medium tracking-widest text-cornflower uppercase">
          elevate prep
        </p>
        <h1 className="mt-3 text-3xl font-semibold">Application scaffold</h1>
        <p className="mt-4 text-sm leading-6">
          TanStack Start, React 19, TypeScript strict and Tailwind CSS v4 are
          wired up. Feature screens are not implemented yet.
        </p>
      </div>
    </main>
  );
}
