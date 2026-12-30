import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;
// Workers re-read this file, so the path is chosen once and passed on through the environment.
process.env.MAIL_LOG_FILE ??= join(tmpdir(), `elevate-e2e-mail-${randomUUID()}.jsonl`);
process.env.E2E_DATABASE_FILE ??= join(tmpdir(), `elevate-e2e-db-${randomUUID()}`);

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "node e2e/server.ts",
    url: baseURL,
    reuseExistingServer: false,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    env: {
      PORT: String(PORT),
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: randomUUID() + randomUUID(),
      // The production build refuses the log mail sender without this.
      ALLOW_LOG_MAIL: "true",
      PAYMENTS_PROVIDER: "mock",
      MAIL_LOG_FILE: process.env.MAIL_LOG_FILE,
      E2E_DATABASE_FILE: process.env.E2E_DATABASE_FILE,
    },
  },
});
