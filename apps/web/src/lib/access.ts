/** "staff" is content_admin or admin; user administration and payments need "admin". */
export type Level = "student" | "staff" | "admin";

const ROLES: Record<Level, readonly string[]> = {
  student: ["student", "content_admin", "admin"],
  staff: ["content_admin", "admin"],
  admin: ["admin"],
};

const PUBLIC = new Set(["/", "/login", "/register", "/verify-email", "/reset-password", "/help", "/pricing"]);

/** The level a page needs; null means public. Anything not listed as public needs a session. */
export function levelFor(pathname: string): Level | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "").toLowerCase() : pathname;
  if (PUBLIC.has(path)) return null;
  if (path === "/admin/users" || path === "/admin/payments") return "admin";
  return path === "/admin" || path.startsWith("/admin/") ? "staff" : "student";
}

export const allows = (role: string | null | undefined, level: Level) => ROLES[level].includes(role ?? "");

/** Pages a candidate may open before choosing an exam date: the two places to choose it. */
const UNDATED = new Set(["/onboarding", "/settings"]);

export const needsExamDate = (pathname: string) =>
  levelFor(pathname) === "student" && !UNDATED.has(pathname.replace(/\/+$/, "").toLowerCase());
