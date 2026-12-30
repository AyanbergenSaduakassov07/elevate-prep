/// <reference types="vite/client" />
import type { ReactNode } from "react";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { ErrorPage, NotFoundPage } from "../components/ErrorPages";
import { guard } from "../data/api";
import { levelFor } from "../lib/access";
import appCss from "../styles/app.css?url";

export const Route = createRootRoute({
  // One gate for every screen; each server function still checks the session itself.
  beforeLoad: async ({ location }) => {
    const level = levelFor(location.pathname);
    if (level) await guard({ data: level });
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
  notFoundComponent: NotFoundPage,
  errorComponent: (props) => (
    <RootDocument>
      <ErrorPage {...props} />
    </RootDocument>
  ),
});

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
