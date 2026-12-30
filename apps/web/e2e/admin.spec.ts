import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDatabaseConnection, setUserRole } from "@elevate/database";
import { expect, test, type Request } from "@playwright/test";
import { open, registerAndLogIn } from "./helpers.ts";

async function promote(email: string) {
  const database = createDatabaseConnection({ DATABASE_URL: readFileSync(process.env.E2E_DATABASE_FILE!, "utf8") });
  try {
    expect(await setUserRole(database.db, email, "admin")).toBe(true);
  } finally {
    await database.close();
  }
}

test("a student is refused; an admin edits, publishes, builds an exam and grants access", async ({ page, browser }) => {
  const studentEmail = `s-${randomUUID()}@example.test`;
  const student = await (await browser.newContext()).newPage();
  await registerAndLogIn(student, studentEmail);
  for (const path of ["/admin", "/admin/questions", "/admin/review", "/admin/exams", "/admin/users", "/admin/payments"]) {
    await open(student, path);
    await expect(student.getByText("You do not have access to this page")).toBeVisible();
  }
  // The student's own order, so the admin's payments screen has another account's order to list.
  await open(student, "/mocks/paid-mock");
  await student.getByRole("link", { name: "Unlock this mock" }).click();
  await student.getByRole("button", { name: "Pay with Kaspi (test)" }).click();
  await student.getByRole("button", { name: "Approve test payment" }).click();
  await expect(student.getByText("Test payment approved")).toBeVisible();

  const adminEmail = `admin-${randomUUID()}@example.test`;
  await registerAndLogIn(page, adminEmail);
  await promote(adminEmail);
  const calls = new Map<string, Request>();
  page.on("request", (r) => { if (r.url().includes("/_serverFn/")) calls.set(new URL(r.url()).pathname, r); });
  const nav = async (name: string) => {
    await page.getByRole("navigation", { name: "Administration" }).getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name === "Overview" ? "Admin overview" : name);
    await page.waitForLoadState("networkidle");
  };

  await open(page, "/admin");
  await nav("Question bank");
  const stem = `Edited in the browser ${randomUUID()}`;
  await page.getByRole("button", { name: /^Edit: / }).first().click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Question", exact: true }).fill(stem);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Saved as a draft");
  await expect(page.getByRole("row").filter({ hasText: stem })).toContainText("Draft");

  await nav("Content review");
  const card = page.getByRole("article").filter({ hasText: stem });
  await card.getByRole("button", { name: "Submit for review" }).click();
  await card.getByRole("button", { name: "Approve and publish" }).click();
  await expect(page.getByText("Question published.")).toBeVisible();
  await expect(card).toHaveCount(0);

  await nav("Exam builder");
  // The seeded bank holds several papers' worth; tick exactly one: 30 Mathematics, 33 + 1 open Critical Thinking.
  const tick = async (group: string, count: number, open: boolean) => {
    const boxes = page.getByRole("group", { name: `${group} questions` }).getByRole("checkbox", { name: /\(open\):/ });
    const wanted = open ? boxes : page.getByRole("group", { name: `${group} questions` }).getByRole("checkbox", { name: /^(?!.*\(open\):)/ });
    for (let i = 0; i < count; i++) await wanted.nth(i).check();
  };
  await tick("Mathematics", 30, false);
  await tick("Critical Thinking", 33, false);
  await tick("Critical Thinking", 1, true);
  await page.getByLabel("Exam title").fill("Browser mock");
  await page.getByRole("button", { name: "Publish exam" }).click();
  await expect(page.getByRole("status")).toContainText('Published "Browser mock"');
  await expect(page.getByRole("row").filter({ hasText: "browser-mock" })).toContainText("Paid");
  await page.getByRole("button", { name: "Archive: Browser mock" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Archive exam" }).click();
  await expect(page.getByRole("status")).toContainText('Archived "Browser mock"');
  await expect(page.getByRole("row").filter({ hasText: "browser-mock" })).toContainText("Archived");

  await nav("Users");
  await page.getByLabel("Search by name or email").fill(studentEmail);
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("1 user", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: `Manage ${studentEmail}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Grant access" }).click();
  await expect(dialog.getByText("A reason is required.")).toBeVisible();
  await dialog.getByLabel("Reason").fill("Paid at the desk");
  await dialog.getByRole("button", { name: "Grant access" }).click();
  await expect(dialog.getByText("Any paid mock: 0 of 1 used (Paid at the desk)")).toBeVisible();
  await dialog.getByRole("button", { name: "Revoke" }).click();
  await dialog.getByLabel("Reason for revoking").fill("Granted by mistake");
  await dialog.getByRole("button", { name: "Confirm revoke" }).click();
  await expect(dialog.getByText("(Paid at the desk) (revoked)")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();

  await nav("Payments");
  await expect(page.getByRole("row").filter({ hasText: studentEmail })).toContainText("December 2026 mock, unlimited retakes");
  await nav("Overview");

  // Every server function the admin screens called, replayed with the student's own session.
  // Eleven admin functions and the route guard.
  expect(calls.size).toBeGreaterThanOrEqual(12);
  for (const call of calls.values()) {
    const { cookie: _, "content-length": __, ...headers } = await call.allHeaders();
    const response = await student.context().request.fetch(call.url(), { method: call.method(), headers, data: call.postData() ?? undefined });
    expect(response.status(), `${call.method()} ${call.url()}`).toBe(403);
    expect(await response.text()).toContain("Forbidden");
  }
});
