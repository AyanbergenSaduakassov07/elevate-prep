/**
 * The only place the app talks to authentication. No backend exists yet: every call
 * reports "unavailable". To plug in Better Auth, implement these methods with
 * authClient.signUp.email, signIn.email, requestPasswordReset, resetPassword,
 * sendVerificationEmail and updateUser, then set AUTH_READY to true.
 * Verification links should return to VERIFY_CALLBACK, reset links to RESET_REDIRECT.
 */
export const AUTH_READY: boolean = false;
export const VERIFY_CALLBACK = "/verify-email?verified=true";
export const RESET_REDIRECT = "/reset-password";

export const AUTH_MESSAGES = {
  unavailable: "Accounts are not open yet. Nothing was sent or saved.",
  invalid_credentials: "That email and password do not match.",
  email_not_verified: "Verify your email address before logging in.",
  invalid_token: "This link is invalid or has expired. Request a new one.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "We could not reach the server. Check your connection and try again.",
} as const;

export type AuthResult = { ok: true } | { ok: false; code: keyof typeof AUTH_MESSAGES };

export interface Profile {
  preferredName: string;
  city: string;
  timeZone: string;
  focus: string;
}

export interface AuthClient {
  signUp(input: { name: string; email: string; password: string }): Promise<AuthResult>;
  signIn(input: { email: string; password: string; rememberMe: boolean }): Promise<AuthResult>;
  requestPasswordReset(input: { email: string }): Promise<AuthResult>;
  resetPassword(input: { token: string; newPassword: string }): Promise<AuthResult>;
  sendVerification(input: { email: string }): Promise<AuthResult>;
  saveProfile(input: Profile): Promise<AuthResult>;
}

const unavailable = async (): Promise<AuthResult> => ({ ok: false, code: "unavailable" });

export const auth: AuthClient = {
  signUp: unavailable,
  signIn: unavailable,
  requestPasswordReset: unavailable,
  resetPassword: unavailable,
  sendVerification: unavailable,
  saveProfile: unavailable,
};
