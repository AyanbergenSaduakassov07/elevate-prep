import { expect, test } from "vitest";
import { profileErrors } from "./data";

test("a name is required and at most 100 characters, as the server stores it", () => {
  const error = (fullName: string) => profileErrors({ fullName, email: "", timeZone: "", examDate: null }).fullName;
  expect(error("  ")).toBeTruthy();
  expect(error(` ${"x".repeat(100)} `)).toBeUndefined();
  expect(error("x".repeat(101))).toBeTruthy();
});
