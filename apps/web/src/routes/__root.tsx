/// <reference types="vite/client" />
import type { ReactNode } from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
  notFound,
} from "@tanstack/react-router";
import { ErrorPage, NotFoundPage } from "../components/ErrorPages";
import { guard } from "../data/api";
import { levelFor, needsExamDate } from "../lib/access";
import appCss from "../styles/app.css?url";

export const Route = createRootRoute({
  // One gate for every screen; each server function still checks the session itself.
  beforeLoad: async ({ location }) => {
    const level = levelFor(location.pathname);
    if (!level) return;
    try {
      await guard({ data: { level, dated: needsExamDate(location.pathname) } });
    } catch (error) {
      // A refusal is an expected answer, not a crash: the router logs thrown errors, but not a not-found.
      if (error instanceof Error && error.message === "Forbidden") throw notFound({ data: "forbidden" });
      throw error;
    }
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "elevate prep" },
      {
        name: "description",
        content:
          "Independent preparation platform for the Cardiff University Kazakhstan entrance test.",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  component: RootComponent,
  notFoundComponent: ({ data }: { data?: unknown }) => (data === "forbidden" ? <Forbidden /> : <NotFoundPage />),
  errorComponent: (props) => (
    <RootDocument>
      <ErrorPage {...props} />
    </RootDocument>
  ),
});

function Forbidden() {
  return (
    <main className="p-8">
      <h1 className="text-2xl">You do not have access to this page</h1>
      <p className="mt-2"><a className="underline" href="/">Back to the home page</a></p>
    </main>
  );
}

function RootComponent() {
  return (
    <RootDocument>
      <Outlet />
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
