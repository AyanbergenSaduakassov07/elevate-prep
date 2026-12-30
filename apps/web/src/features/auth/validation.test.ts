import { describe, expect, it } from "vitest";
import { compact, emailError, newPasswordError, secret, text } from "./validation";

describe("auth validation", () => {
  it("accepts a normal email and rejects malformed ones", () => {
    expect(emailError("a@example.com")).toBeUndefined();
    for (const bad of ["", "a", "a@b", "a b@example.com", "@example.com"]) expect(emailError(bad)).toBeTruthy();
  });

  it("enforces password length at both ends", () => {
    expect(newPasswordError("1234567")).toBeTruthy();
    expect(newPasswordError("12345678")).toBeUndefined();
    expect(newPasswordError("x".repeat(129))).toBeTruthy();
  });

  it("trims text but not secrets, and compacts passing fields", () => {
    const data = new FormData();
    data.set("v", "  a  ");
    expect(text(data, "v")).toBe("a");
    expect(secret(data, "v")).toBe("  a  ");
    expect(compact({ a: undefined, b: "no" })).toEqual({ b: "no" });
  });
});
