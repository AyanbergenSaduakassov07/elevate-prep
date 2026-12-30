import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "../../test/support";
import { createAuth } from "./auth";
import { parseEnv } from "./env";

const base = "http://localhost:3000";
const password = "correct-horse-battery";
let database: Awaited<ReturnType<typeof createTestDatabase>>;

beforeAll(async () => {
  database = await createTestDatabase();
}, 60_000);
afterAll(() => database?.drop());

const build = (extra: Record<string, string> = {}) => createAuth(database.db, parseEnv({
  DATABASE_URL: database.url, BETTER_AUTH_URL: base, BETTER_AUTH_SECRET: "s".repeat(40), NODE_ENV: "test", ...extra,
}), async () => {});

const post = (auth: ReturnType<typeof build>, path: string, body: object, ip?: string) =>
  auth.handler(new Request(`${base}/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base, ...(ip && { "x-forwarded-for": ip }) },
    body: JSON.stringify(body),
  }));

/** Empties the per-IP and per-path buckets so a test sees one limit at a time. */
const clearIpLimits = () => database.pool.query("delete from rate_limit where key not like 'email:%'");

describe("auth", () => {
  it("answers a repeated sign-up exactly like a new one", async () => {
    const auth = build();
    const signUp = async () => {
      const response = await post(auth, "/sign-up/email", { name: "A", email: "same@example.test", password });
      return { status: response.status, body: (await response.json()) as { token: null; user: Record<string, unknown> } };
    };
    const first = await signUp();
    const second = await signUp();
    expect(second.status).toBe(first.status);
    expect(Object.keys(second.body)).toEqual(Object.keys(first.body));
    expect(Object.keys(second.body.user)).toEqual(Object.keys(first.body.user));
    for (const key of ["role", "banned", "banReason", "banExpires", "image", "emailVerified", "name", "email"]) {
      expect(second.body.user[key]).toEqual(first.body.user[key]);
    }
    expect(second.body.user.id).not.toBe(first.body.user.id);
  });

  it("serves no admin endpoint over HTTP: they would skip the audit log", async () => {
    const auth = build();
    const paths = Object.values(auth.api).map((e) => (e as { path?: string }).path).filter((p): p is string => !!p?.startsWith("/admin/"));
    expect(paths).toContain("/admin/set-role");
    for (const path of paths) expect([path, (await post(auth, path, {})).status]).toEqual([path, 404]);
  });

  it("does not let a client-sent x-forwarded-for pick its rate-limit bucket", async () => {
    await clearIpLimits();
    const auth = build();
    for (const ip of ["192.0.2.1", "192.0.2.2"]) await post(auth, "/sign-in/email", { email: `${ip}@example.test`, password }, ip);
    const { rows } = await database.pool.query("select key from rate_limit where key like '%/sign-in/email' and key not like 'email:%'");
    expect(rows.map((r) => r.key)).not.toEqual(expect.arrayContaining([expect.stringContaining("192.0.2.")]));
    expect(rows).toHaveLength(1);
  });

  it("uses the header the operator says the proxy sets", async () => {
    await clearIpLimits();
    await post(build({ TRUSTED_IP_HEADER: "x-forwarded-for" }), "/sign-in/email", { email: "proxy@example.test", password }, "192.0.2.7");
    const { rows } = await database.pool.query("select key from rate_limit where key = '192.0.2.7|/sign-in/email'");
    expect(rows).toHaveLength(1);
  });

  it.each([
    ["/sign-in/email", 10],
    ["/request-password-reset", 3],
  ])("limits %s per email address, whatever the client address", async (path, allowed) => {
    const auth = build({ TRUSTED_IP_HEADER: "x-forwarded-for" });
    const attempt = async (email: string, n: number) => (await post(auth, path, { email, password }, `198.51.100.${n}`)).status;
    for (let i = 0; i < allowed; i++) expect(await attempt("Victim@example.test", i)).not.toBe(429);
    expect(await attempt("victim@example.test", 100)).toBe(429);
    expect(await attempt("someone-else@example.test", 101)).not.toBe(429);
  });

  it("keeps the per-email counter past Better Auth's own pruning", async () => {
    await database.pool.query("update rate_limit set last_request = last_request - 120000");
    const auth = build();
    // A second request from an expired bucket makes Better Auth delete old rows.
    await post(auth, "/sign-in/email", { email: "prune@example.test", password });
    const { rows } = await database.pool.query("select 1 from rate_limit where key like 'email:%|/request-password-reset'");
    expect(rows.length).toBeGreaterThan(0);
  });
});
