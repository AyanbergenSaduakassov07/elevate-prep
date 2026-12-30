import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DatabaseConfigError, parseDatabaseEnv } from "./env.ts";

describe("parseDatabaseEnv", () => {
  it("accepts a valid postgresql URL and applies safe defaults", () => {
    const parsed = parseDatabaseEnv({
      DATABASE_URL: "postgresql://elevate:dev_pw@localhost:5432/elevate_prep",
    });

    assert.equal(
      parsed.DATABASE_URL,
      "postgresql://elevate:dev_pw@localhost:5432/elevate_prep",
    );
    assert.equal(parsed.DATABASE_POOL_MAX, 10);
    assert.equal(parsed.DATABASE_SSL, false);
  });

  it("parses custom pool limit and SSL flag", () => {
    const parsed = parseDatabaseEnv({
      DATABASE_URL: "postgres://elevate:dev_pw@db.internal:5432/elevate_prep",
      DATABASE_POOL_MAX: "25",
      DATABASE_SSL: "true",
    });

    assert.equal(parsed.DATABASE_POOL_MAX, 25);
    assert.equal(parsed.DATABASE_SSL, true);
  });

  it("throws DatabaseConfigError when DATABASE_URL is missing", () => {
    assert.throws(
      () => parseDatabaseEnv({}),
      (error: unknown) =>
        error instanceof DatabaseConfigError &&
        error.message.includes("DATABASE_URL"),
    );
  });

  it("rejects non-PostgreSQL protocols without leaking credentials", () => {
    const secret = "super_secret_password_123";
    assert.throws(
      () =>
        parseDatabaseEnv({
          DATABASE_URL: `mysql://admin:${secret}@localhost:3306/app`,
        }),
      (error: unknown) =>
        error instanceof DatabaseConfigError &&
        error.message.includes("protocol must be postgres: or postgresql:") &&
        !error.message.includes(secret),
    );
  });

  it("rejects PostgreSQL URLs without a database name", () => {
    assert.throws(
      () =>
        parseDatabaseEnv({
          DATABASE_URL: "postgresql://elevate:dev_pw@localhost:5432/",
        }),
      (error: unknown) =>
        error instanceof DatabaseConfigError &&
        error.message.includes("database name"),
    );
  });
});
