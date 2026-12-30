/** The only place the app talks to authentication (Better Auth, served from /api/auth). */
import { createAuthClient } from "better-auth/react";
import { storeProfile } from "../../data/api";
import type { TIME_ZONES } from "../account/data";

export const AUTH_READY: boolean = true;
export const VERIFY_CALLBACK = "/verify-email?verified=true";
export const RESET_REDIRECT = "/reset-password";
export const CHANGE_CALLBACK = "/verify-email?changed=true";

export const AUTH_MESSAGES = {
  unavailable: "That did not work. Check the details and try again.",
  invalid_credentials: "That email and password do not match.",
  email_not_verified: "Verify your email address before logging in.",
  invalid_token: "This link is invalid or has expired. Request a new one.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "We could not reach the server. Check your connection and try again.",
} as const;

export type AuthResult = { ok: true } | { ok: false; code: keyof typeof AUTH_MESSAGES };

export interface Profile {
  preferredName: string;
  timeZone: string;
}

export interface AuthClient {
  signUp(input: { name: string; email: string; password: string }): Promise<AuthResult>;
  signIn(input: { email: string; password: string; rememberMe: boolean }): Promise<AuthResult>;
  signOut(): Promise<AuthResult>;
  requestPasswordReset(input: { email: string }): Promise<AuthResult>;
  resetPassword(input: { token: string; newPassword: string }): Promise<AuthResult>;
  sendVerification(input: { email: string }): Promise<AuthResult>;
  saveProfile(input: Profile): Promise<AuthResult>;
  changeEmail(input: { newEmail: string }): Promise<AuthResult>;
}

const client = createAuthClient();

export const useSession = client.useSession;

type Response = { error: { code?: string; status: number } | null };

const CODES: Record<string, keyof typeof AUTH_MESSAGES> = {
  INVALID_EMAIL_OR_PASSWORD: "invalid_credentials",
  EMAIL_NOT_VERIFIED: "email_not_verified",
  INVALID_TOKEN: "invalid_token",
};

export function toResult({ error }: Response): AuthResult {
  if (!error) return { ok: true };
  if (error.status === 429) return { ok: false, code: "rate_limited" };
  return { ok: false, code: CODES[error.code ?? ""] ?? (error.status === 0 || error.status >= 500 ? "network" : "unavailable") };
}

export const auth: AuthClient = {
  signUp: async (input) => toResult(await client.signUp.email({ ...input, callbackURL: VERIFY_CALLBACK })),
  signIn: async (input) => toResult(await client.signIn.email(input)),
  signOut: async () => toResult(await client.signOut()),
  requestPasswordReset: async ({ email }) => toResult(await client.requestPasswordReset({ email, redirectTo: RESET_REDIRECT })),
  resetPassword: async (input) => toResult(await client.resetPassword(input)),
  sendVerification: async ({ email }) => toResult(await client.sendVerificationEmail({ email, callbackURL: VERIFY_CALLBACK })),
  changeEmail: async ({ newEmail }) => toResult(await client.changeEmail({ newEmail, callbackURL: CHANGE_CALLBACK })),
  saveProfile: async ({ preferredName, timeZone }) => {
    const renamed = toResult(await client.updateUser({ name: preferredName }));
    if (renamed.ok) await storeProfile({ data: { displayName: preferredName, timeZone: timeZone as (typeof TIME_ZONES)[number] } });
    return renamed;
  },
};
