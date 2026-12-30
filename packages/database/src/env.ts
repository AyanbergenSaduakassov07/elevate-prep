import { z } from "zod";

const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

function validateDatabaseUrl(rawUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return "DATABASE_URL must be a valid URL (postgresql://user:password@host:5432/dbname)";
  }

  if (!POSTGRES_PROTOCOLS.has(parsed.protocol)) {
    return "DATABASE_URL protocol must be postgres: or postgresql:";
  }

  if (!parsed.hostname) {
    return "DATABASE_URL must include a database hostname";
  }

  const databaseName = parsed.pathname.replace(/^\/+/, "");
  if (!databaseName) {
    return "DATABASE_URL must include a database name in the URL path";
  }

  return null;
}

export const databaseEnvSchema = z.object({
  DATABASE_URL: z
    .string({ error: "DATABASE_URL is required" })
    .trim()
    .min(1, "DATABASE_URL cannot be empty")
    .superRefine((value, ctx) => {
      const errorMessage = validateDatabaseUrl(value);
      if (errorMessage !== null) {
        ctx.addIssue({ code: "custom", message: errorMessage });
      }
    }),
  DATABASE_POOL_MAX: z.coerce
    .number()
    .int("DATABASE_POOL_MAX must be an integer")
    .min(1, "DATABASE_POOL_MAX must be at least 1")
    .max(100, "DATABASE_POOL_MAX must be at most 100")
    .default(10),
  DATABASE_SSL: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});

export interface DatabaseEnv {
  readonly DATABASE_URL: string;
  readonly DATABASE_POOL_MAX: number;
  readonly DATABASE_SSL: boolean;
}

export class DatabaseConfigError extends Error {
  public readonly issues: readonly string[];

  public constructor(issues: readonly string[]) {
    super(`Invalid database environment configuration: ${issues.join("; ")}`);
    this.name = "DatabaseConfigError";
    this.issues = issues;
  }
}

export function parseDatabaseEnv(
  env: Readonly<Record<string, string | undefined>> = process.env,
): DatabaseEnv {
  const result = databaseEnvSchema.safeParse({
    DATABASE_URL: env.DATABASE_URL,
    DATABASE_POOL_MAX: env.DATABASE_POOL_MAX,
    DATABASE_SSL: env.DATABASE_SSL,
  });

  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const field = issue.path.join(".") || "env";
      return `${field}: ${issue.message}`;
    });
    throw new DatabaseConfigError(issues);
  }

  return result.data;
}
