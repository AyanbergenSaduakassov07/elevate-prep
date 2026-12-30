import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";
import { ErrorPage, NotFoundPage } from "./components/ErrorPages";
import { routeTree } from "./routeTree.gen";

/** The per-request CSP nonce that start.ts generated; the browser reads it back from the page. */
const getNonce = createIsomorphicFn()
  .server((): string | undefined => (getGlobalStartContext() as { nonce?: string } | undefined)?.nonce)
  .client((): string | undefined => undefined);

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultErrorComponent: ErrorPage,
    defaultNotFoundComponent: NotFoundPage,
    ssr: { nonce: getNonce() },
  });
}
