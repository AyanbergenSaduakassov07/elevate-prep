import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "./session";

const current = vi.hoisted(() => ({ user: {} as Record<string, unknown> }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => ({ method: "GET" }), getRequestHeaders: () => new Headers(), setResponseStatus: () => {} }));
vi.mock("./auth.ts", () => ({ getAuth: () => ({ api: { getSession: async () => ({ user: current.user }) } }) }));

describe("requireUser", () => {
  beforeEach(() => { current.user = { id: "u", role: "admin", banned: false, banExpires: null }; });

  it("lets a user with no ban, or an expired one, through", async () => {
    expect(await requireUser("admin")).toMatchObject({ id: "u" });
    Object.assign(current.user, { banned: true, banExpires: new Date(Date.now() - 1000) });
    expect(await requireUser()).toMatchObject({ id: "u" });
  });

  it("stops a banned user who still has a session", async () => {
    for (const banExpires of [null, new Date(Date.now() + 60_000)]) {
      Object.assign(current.user, { banned: true, banExpires });
      await expect(requireUser("admin")).rejects.toMatchObject({ options: { to: "/login" } });
    }
  });
});
