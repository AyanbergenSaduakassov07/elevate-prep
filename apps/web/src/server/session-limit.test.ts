import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ method: "POST", allowed: true, limit: vi.fn(), status: vi.fn() }));
vi.mock("@elevate/database", () => ({ getDb: () => ({}), consumeRateLimit: calls.limit }));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => ({ method: calls.method }), getRequestHeaders: () => new Headers(), setResponseStatus: calls.status,
}));
vi.mock("./auth.ts", () => ({ getAuth: () => ({ api: { getSession: async () => ({ user: { id: "u1", role: "student" } }) } }) }));

const { requireUser, WRITE_LIMIT } = await import("./session");

describe("write rate limit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.limit.mockImplementation(async () => calls.allowed);
    Object.assign(calls, { method: "POST", allowed: true });
  });

  it("counts writes per account and refuses past the limit", async () => {
    await expect(requireUser()).resolves.toMatchObject({ id: "u1" });
    expect(calls.limit).toHaveBeenCalledWith({}, "write:u1", WRITE_LIMIT, 60_000);
    calls.allowed = false;
    await expect(requireUser()).rejects.toThrow(/Too many requests/);
    expect(calls.status).toHaveBeenCalledWith(429);
  });

  it("does not count reads", async () => {
    calls.method = "GET";
    await requireUser();
    expect(calls.limit).not.toHaveBeenCalled();
  });
});
