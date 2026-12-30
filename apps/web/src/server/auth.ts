import { appendFile } from "node:fs/promises";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { getDb, type Database } from "@elevate/database";
import { account, rateLimit, session, user, verification } from "@elevate/database/schema";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { PASSWORD_MAX, PASSWORD_MIN } from "../features/auth/validation.ts";
import { parseEnv, type AppEnv } from "./env.ts";

export type Mail = (kind: "verify" | "reset", to: string, url: string) => Promise<void>;

/** Development sender: no email leaves the machine. */
export const logMail = (env: AppEnv): Mail => async (kind, to, url) => {
  console.info(`[dev mail] ${kind} link for ${to}: ${url}`);
  if (env.MAIL_LOG_FILE) await appendFile(env.MAIL_LOG_FILE, `${JSON.stringify({ kind, to, url })}\n`);
};

export function createAuth(db: Database, env: AppEnv, mail: Mail = logMail(env)) {
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", transaction: true, schema: { user, session, account, verification, rateLimit } }),
    advanced: { database: { generateId: "uuid" } },
    rateLimit: { enabled: true, storage: "database" },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      sendResetPassword: ({ user: to, url }) => mail("reset", to.email, url),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: ({ user: to, url }) => mail("verify", to.email, url),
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
