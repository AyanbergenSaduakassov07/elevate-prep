import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo } from "./brand";
import { INDEPENDENCE_NOTICE } from "./shells";
import { Button, buttonClass } from "./ui";

function Page({ title, text, children, role }: { title: string; text: string; children?: ReactNode; role?: "alert" }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-start justify-center gap-4 px-4 py-10" role={role}>
      <Logo className="h-6 text-slate" />
      <h1 className="text-2xl">{title}</h1>
      <p>{text}</p>
      <div className="flex flex-wrap gap-2">
        {children}
        <Link to="/" className={buttonClass("secondary")}>Back to the home page</Link>
      </div>
      <p className="text-xs text-muted">{INDEPENDENCE_NOTICE}</p>
    </main>
  );
}

export function NotFoundPage() {
  return <Page title="Page not found" text="The address may be mistyped, or the page may have moved." />;
}

/** Never prints the error itself: server messages can carry internal detail. */
export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  if (error instanceof Error && error.message === "Forbidden")
    return <Page role="alert" title="You do not have access to this page" text="Your account does not have permission to open it." />;
  return (
    <Page role="alert" title="Something went wrong" text="Please try again in a moment.">
      <Button onClick={() => { reset(); void router.invalidate(); }}>Try again</Button>
    </Page>
  );
}
