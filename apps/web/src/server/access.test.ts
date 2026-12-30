import { describe, expect, it } from "vitest";
import { allows, levelFor } from "../lib/access";
import { parseEnv } from "./env";

describe("access", () => {
  it("protects every page that is not explicitly public", () => {
    expect(["/", "/login", "/help"].map(levelFor)).toEqual([null, null, null]);
    expect(["/dashboard", "/exam/x", "/new-screen"].map(levelFor)).toEqual(["student", "student", "student"]);
    expect(["/admin", "/admin/questions", "/Admin/", "/admin/users/", "/admin/payments"].map(levelFor))
      .toEqual(["staff", "staff", "staff", "admin", "admin"]);
  });

  it("keeps students out of staff screens and content admins out of user administration", () => {
    expect([allows("student", "staff"), allows("content_admin", "staff"), allows("content_admin", "admin"), allows("admin", "admin")])
      .toEqual([false, true, false, true]);
    expect([allows(undefined, "student"), allows("student,admin", "admin")]).toEqual([false, false]);
  });

  const env = { DATABASE_URL: "postgresql://u:p@localhost/db", BETTER_AUTH_URL: "http://localhost:3000", BETTER_AUTH_SECRET: "x".repeat(32) };

  it("refuses to start without a real secret", () => {
    expect(parseEnv({ ...env, NODE_ENV: "development" }).BETTER_AUTH_URL).toBe(env.BETTER_AUTH_URL);
    expect(() => parseEnv({ ...env, NODE_ENV: "development", BETTER_AUTH_SECRET: "short" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it("requires https in production except on this machine", () => {
    const production = { ...env, NODE_ENV: "production", ALLOW_LOG_MAIL: "true" };
    expect(() => parseEnv({ ...production, BETTER_AUTH_URL: "http://prep.example" })).toThrow(/BETTER_AUTH_URL must be https/);
    expect(() => parseEnv({ ...production, BETTER_AUTH_URL: "https://prep.example" })).not.toThrow();
    expect(() => parseEnv(production)).not.toThrow();
  });

  it("keeps the development mail log out of temp folders", () => {
    expect(parseEnv({ ...env, NODE_ENV: "development" }).MAIL_LOG_FILE).toMatch(/\.data\/mail\.jsonl$/);
    expect(parseEnv({ ...env, NODE_ENV: "development", MAIL_LOG_FILE: "/var/x" }).MAIL_LOG_FILE).toBe("/var/x");
    expect(parseEnv({ ...env, NODE_ENV: "test" }).MAIL_LOG_FILE).toBeUndefined();
  });

  it("logs mail links only in development, test, or by explicit opt-in", () => {
    for (const NODE_ENV of ["development", "test"]) expect(() => parseEnv({ ...env, NODE_ENV })).not.toThrow();
    for (const NODE_ENV of [undefined, "production", "staging", "Development"]) {
      expect(() => parseEnv({ ...env, NODE_ENV })).toThrow(/ALLOW_LOG_MAIL/);
      expect(() => parseEnv({ ...env, NODE_ENV, MAIL_LOG_FILE: "/tmp/x" })).toThrow(/ALLOW_LOG_MAIL/);
    }
    expect(() => parseEnv({ ...env, NODE_ENV: "production", ALLOW_LOG_MAIL: "true", MAIL_LOG_FILE: "/tmp/x" })).not.toThrow();
  });
});
