/** Production server: the built app and its static files. Reads the repository-root .env; the shell wins over it. */
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { serve } from "srvx";
import { staticMiddleware } from "srvx/static";

try {
  loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}
// Set before the app loads: it decides which mail and URL rules apply.
process.env.NODE_ENV ||= "production";

type App = { default: { fetch: (request: Request) => Response | Promise<Response> } };
// Loading the entry validates the environment, so a bad setting stops the start.
const app = (await import(new URL("../dist/server/server.js", import.meta.url).href) as App).default;

export const server = serve({
  fetch: app.fetch,
  port: Number(process.env.PORT) || 3000,
  middleware: [staticMiddleware({ dir: fileURLToPath(new URL("../dist/client", import.meta.url)) })],
});
await server.ready();
