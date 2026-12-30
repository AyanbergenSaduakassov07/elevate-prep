/** Client-side checks for a good form experience. The server must validate again. */
export type Errors = Partial<Record<string, string>>;

/** Better Auth's default password bounds. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
/** Passwords are read untrimmed: spaces are part of the secret. */
export const secret = (data: FormData, key: string) => String(data.get(key) ?? "");

export function emailError(value: string): string | undefined {
  if (!value) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter an email address like name@example.com.";
}

export function newPasswordError(value: string): string | undefined {
  if (value.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (value.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
}

/** Drops the fields that passed, so an empty object means a valid form. */
export const compact = (errors: Errors): Errors =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
