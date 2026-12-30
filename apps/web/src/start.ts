import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";
import { securityHeaders } from "./server/security-headers";

const security = createMiddleware().server(async ({ next }) => {
  const nonce = crypto.randomUUID();
  const result = await next({ context: { nonce } });
  // The dev server injects its own inline scripts, so the policy applies to builds only.
  if (import.meta.env.PROD) {
    const https = process.env.BETTER_AUTH_URL?.startsWith("https:") ?? false;
    for (const [name, value] of Object.entries(securityHeaders(nonce, https))) result.response.headers.set(name, value);
  }
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [security, createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" })],
}));
