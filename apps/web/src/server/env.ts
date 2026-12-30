import { parseDatabaseEnv } from "@elevate/database";
import { z } from "zod";

const schema = z.object({
  BETTER_AUTH_SECRET: z.string({ error: "is required" }).min(32, "must be at least 32 characters"),
  BETTER_AUTH_URL: z.url("must be the public URL of the app"),
  NODE_ENV: z.string().optional(),
  // Only the development sender exists: it writes links to the server log.
  MAIL_TRANSPORT: z.literal("log").optional(),
  MAIL_LOG_FILE: z.string().min(1).optional(),
}).refine((env) => env.NODE_ENV !== "production" || env.MAIL_TRANSPORT, {
  path: ["MAIL_TRANSPORT"], message: "must be set in production (only \"log\" exists, which sends no email)",
});

export type AppEnv = z.infer<typeof schema>;

export function parseEnv(env: Readonly<Record<string, string | undefined>> = process.env): AppEnv {
  parseDatabaseEnv(env);
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  // Names and rules only, never values.
  throw new Error(`Invalid environment: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
}
