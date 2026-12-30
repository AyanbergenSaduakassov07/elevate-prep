import { parseDatabaseEnv } from "@elevate/database";
import { resolve } from "node:path";
import { z } from "zod";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const schema = z.object({
  BETTER_AUTH_SECRET: z.string({ error: "is required" }).min(32, "must be at least 32 characters"),
  BETTER_AUTH_URL: z.url("must be the public URL of the app"),
  NODE_ENV: z.string().optional(),
  // The only mail sender writes links (which sign people in) to the log and to MAIL_LOG_FILE.
  ALLOW_LOG_MAIL: z.literal("true").optional(),
  // "mock" turns on test checkout (no money). There is no real payment provider.
  PAYMENTS_PROVIDER: z.literal("mock").optional(),
  MAIL_LOG_FILE: z.string().min(1).optional(),
  // Client address for rate limits: set only what your own proxy overwrites or appends to.
  TRUSTED_IP_HEADER: z.string().min(1).optional(),
  TRUSTED_PROXIES: z.string().min(1).optional(),
}).refine((env) => env.NODE_ENV === "development" || env.NODE_ENV === "test" || env.ALLOW_LOG_MAIL, {
  path: ["ALLOW_LOG_MAIL"], message: "must be \"true\" outside NODE_ENV development or test: no real email sender exists yet",
}).refine((env) => {
  const url = URL.parse(env.BETTER_AUTH_URL);
  return env.NODE_ENV !== "production" || url?.protocol === "https:" || LOCAL_HOSTS.has(url?.hostname ?? "");
}, { path: ["BETTER_AUTH_URL"], message: "must be https in production (session cookies)" })
  // Development keeps the links in the checkout (ignored by git), not in a temp folder that gets cleared.
  .transform((env) => env.NODE_ENV === "development" ? { ...env, MAIL_LOG_FILE: env.MAIL_LOG_FILE ?? resolve(".data/mail.jsonl") } : env);

export type AppEnv = z.infer<typeof schema>;

export function parseEnv(env: Readonly<Record<string, string | undefined>> = process.env): AppEnv {
  parseDatabaseEnv(env);
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  // Names and rules only, never values.
  throw new Error(`Invalid environment: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
}
