import { createHash } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { consumeRateLimit, getDb, revokeSignIns, type Database } from "@elevate/database";
import { account, rateLimit, session, user, verification } from "@elevate/database/schema";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { PASSWORD_MAX, PASSWORD_MIN } from "../features/auth/validation.ts";
import { parseEnv, type AppEnv } from "./env.ts";

export type Mail = (kind: "verify" | "reset" | "change", to: string, url: string) => Promise<void>;

/** Development sender: no email leaves the machine. */
export const logMail = (env: AppEnv): Mail => async (kind, to, url) => {
  console.info(`[dev mail] ${kind} link for ${to}: ${url}`);
  if (!env.MAIL_LOG_FILE) return;
  await mkdir(dirname(env.MAIL_LOG_FILE), { recursive: true });
  // The links sign people in: owner-only.
  await appendFile(env.MAIL_LOG_FILE, `${JSON.stringify({ kind, to, url })}\n`, { mode: 0o600 });
};

const IP_PATHS = ["/sign-in/email", "/sign-up/email", "/request-password-reset", "/send-verification-email", "/change-email"];
/** Per account, whatever address the requests come from. */
const EMAIL_LIMITS: Record<string, { max: number; seconds: number }> = {
  "/sign-in/email": { max: 10, seconds: 900 },
  "/request-password-reset": { max: 3, seconds: 900 },
};

/**
 * The admin plugin's HTTP endpoints write no audit log, and nothing here calls them: roles are set with
 * `pnpm make:admin`. The plugin stays for its role and ban fields.
 */
const ADMIN_PATHS = [
  "ban-user", "create-user", "get-user", "has-permission", "impersonate-user", "list-user-sessions", "list-users",
  "remove-user", "revoke-user-session", "revoke-user-sessions", "set-role", "set-user-password", "stop-impersonating",
  "unban-user", "update-user",
].map((name) => `/admin/${name}`);

function ipOptions(env: AppEnv) {
  const proxies = env.TRUSTED_PROXIES?.split(",").map((p) => p.trim());
  const header = env.TRUSTED_IP_HEADER ?? (proxies ? "x-forwarded-for" : undefined);
  // An empty list means no header is believed (Better Auth would otherwise trust x-forwarded-for).
  return { ipAddressHeaders: header ? [header] : [], ...(proxies && { trustedProxies: proxies }) };
}

function rateLimitOptions(env: AppEnv) {
  const customRules: Record<string, { window: number; max: number }> = {
    // Never requested. Better Auth prunes rows older than its longest window, which must cover EMAIL_LIMITS.
    "/per-email-window": { window: 900, max: 1 },
  };
  // Without a trusted address every visitor shares one bucket per path, so it must not be a per-person limit.
  if (!env.TRUSTED_IP_HEADER && !env.TRUSTED_PROXIES) for (const path of IP_PATHS) customRules[path] = { window: 10, max: 100 };
  return { enabled: true, storage: "database" as const, customRules };
}

const hashEmail = (email: string) => createHash("sha256").update(email.trim().toLowerCase()).digest("hex");

/** An email-change approval link can be replayed for an hour, so verification mail is capped per recipient. */
const capVerification = (db: Database, mail: Mail): Mail => async (kind, to, url) => {
  if (kind === "verify" && !await consumeRateLimit(db, `mail:verify:${hashEmail(to)}`, 3, 900_000)) return;
  await mail(kind, to, url);
};

const limitByEmail = (db: Database) => createAuthMiddleware(async (ctx) => {
  const limit = EMAIL_LIMITS[ctx.path];
  const email: unknown = ctx.body?.email;
  if (!limit || typeof email !== "string") return;
  const key = `email:${hashEmail(email)}|${ctx.path}`;
  if (!await consumeRateLimit(db, key, limit.max, limit.seconds * 1000)) {
    throw new APIError("TOO_MANY_REQUESTS", { message: "Too many requests. Please try again later." });
  }
});

export function createAuth(db: Database, env: AppEnv, sender: Mail = logMail(env)) {
  const mail = capVerification(db, sender);
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", transaction: true, schema: { user, session, account, verification, rateLimit } }),
    advanced: { database: { generateId: "uuid" }, ipAddress: ipOptions(env) },
    rateLimit: rateLimitOptions(env),
    disabledPaths: ADMIN_PATHS,
    user: {
      // The current address approves first; only then does the new one get its verification link.
      changeEmail: { enabled: true, sendChangeEmailConfirmation: ({ user: from, url }) => mail("change", from.email, url) },
    },
    hooks: { before: limitByEmail(db) },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      // A sign-up with a taken address must look like a new one, admin fields included.
      customSyntheticUser: ({ coreFields, additionalFields, id }) => ({
        ...coreFields, role: "student", banned: false, banReason: null, banExpires: null, ...additionalFields, id,
      }),
      sendResetPassword: ({ user: to, url }) => mail("reset", to.email, url),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: ({ user: to, url }) => mail("verify", to.email, url),
      // Runs after sign-up verification (nothing to revoke yet) and after an email change.
      afterEmailVerification: ({ id }) => revokeSignIns(db, id),
    },
    // content_admin gets no user administration; the content screens check the role themselves.
    plugins: [
      admin({ defaultRole: "student", roles: { student: userAc, content_admin: userAc, admin: adminAc } }),
      tanstackStartCookies(), // must stay last
    ],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;
export const getAuth = () => (instance ??= createAuth(getDb(), parseEnv()));
