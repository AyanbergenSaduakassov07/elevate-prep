import { parseDatabaseEnv } from "@elevate/database";
import { z } from "zod";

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
});

export type AppEnv = z.infer<typeof schema>;

export function parseEnv(env: Readonly<Record<string, string | undefined>> = process.env): AppEnv {
  parseDatabaseEnv(env);
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  // Names and rules only, never values.
  throw new Error(`Invalid environment: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
}
