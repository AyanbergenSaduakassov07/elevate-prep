import { expect, test } from "vitest";
import { needsExamDate } from "./access";

// Review finding 4: the date was only asked for on the dashboard.
test("every student page needs the exam date, except where it is chosen", () => {
  for (const path of ["/dashboard", "/mocks", "/practice/mixed-math", "/exam/x", "/results", "/checkout"]) expect(needsExamDate(path), path).toBe(true);
  for (const path of ["/", "/login", "/onboarding", "/settings", "/Onboarding/", "/admin", "/admin/users"]) expect(needsExamDate(path), path).toBe(false);
});
