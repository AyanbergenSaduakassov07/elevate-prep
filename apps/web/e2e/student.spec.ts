import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDatabaseConnection, type DatabaseConnection } from "@elevate/database";
import { expect, test } from "@playwright/test";
import { open, registerAndLogIn } from "./helpers.ts";

let database: DatabaseConnection;
test.beforeAll(() => {
  database = createDatabaseConnection({ DATABASE_URL: readFileSync(process.env.E2E_DATABASE_FILE!, "utf8") });
});
test.afterAll(() => database.close());
const query = (text: string, values: unknown[]) => database.pool.query(text, values);

test("register, verify, sit the mock, submit, read results and review", async ({ page, browser }) => {
  await open(page, "/dashboard");
  await expect(page).toHaveURL(/\/login/);

  await registerAndLogIn(page, `a-${randomUUID()}@example.test`);

  await open(page, "/admin/questions");
  await expect(page.getByText("You do not have access to this page")).toBeVisible();

  await open(page, "/mocks/fixture-mock/instructions");
  await page.getByLabel("I have read the instructions.").check();
  await page.getByRole("link", { name: "Check my device" }).click();
  await page.getByLabel(/I am ready/).check();
  await page.getByRole("link", { name: "Start mock" }).click();

  await expect(page.getByRole("heading", { name: "Section 1: Mathematics" })).toBeVisible();
  await expect(page.locator(".katex").first()).toBeVisible();
  const first = page.getByRole("radiogroup").getByRole("radio").first();
  const saved = page.waitForResponse((r) => r.url().includes("_serverFn") && r.request().method() === "POST");
  await first.check({ force: true });
  await saved;

  // A reload resumes from the server, not from the page.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(first).toBeChecked();

  const finish = async (name: "Finish section" | "Submit now") => {
    await page.getByRole("button", { name: /^Question \d+ of/ }).click();
    await page.getByRole("button", { name: "Go to review page" }).click();
    await page.getByRole("button", { name: name === "Submit now" ? "Submit exam" : name }).click();
    await page.getByRole("dialog").getByRole("button", { name }).click();
  };
  await finish("Finish section");

  await expect(page.getByRole("heading", { name: "Section 2: Critical Thinking" })).toBeVisible();
  await page.getByRole("button", { name: /^Question \d+ of/ }).click();
  await page.getByRole("button", { name: /^Question 34,/ }).click();
  await page.getByLabel("Your response").fill("My own argument.");
  await finish("Submit now");

  await expect(page.getByRole("heading", { name: "exam submitted" })).toBeVisible();
  await expect(page.getByText("/ 30")).toBeVisible();
  await page.getByRole("link", { name: "Review questions" }).click();
  await expect(page.getByText("64 of 64 questions shown")).toBeVisible();
  await expect(page.getByText("My own argument.")).toBeVisible();
  await expect(page.getByText("Marking rubric")).toBeVisible();
  const review = page.url();

  await open(page, "/results");
  await expect(page.getByText("Latest: Fixture mock")).toBeVisible();
  // Too few answers to count, so no XP, badge or celebration.
  await expect(page.getByRole("status").filter({ hasText: "XP" })).toHaveCount(0);

  // Nothing left to prepare: the dashboard now points at the review (walkthrough bug 5).
  await open(page, "/dashboard");
  await expect(page.getByRole("region", { name: "Review your answers" })).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await registerAndLogIn(other, `b-${randomUUID()}@example.test`);
  await open(other, review);
  await expect(other.getByText("Attempt not found")).toBeVisible();
});

test("a paid mock is blocked until the test payment, then stays unlocked", async ({ page }) => {
  await registerAndLogIn(page, `p-${randomUUID()}@example.test`);

  await open(page, "/exam/paid-mock");
  await expect(page.getByText("This mock is locked")).toBeVisible();

  await open(page, "/mocks/paid-mock");
  await page.getByRole("link", { name: "Unlock this mock" }).click();
  await expect(page.getByText("Test mode. No money is charged")).toBeVisible();

  // A declined and a timed-out payment add nothing.
  const pay = page.getByRole("button", { name: "Pay with Kaspi (test)" });
  await pay.click();
  await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible();
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByText("Payment declined")).toBeVisible();
  await page.getByRole("link", { name: "Try again" }).click();
  await pay.click();
  await expect(page.getByText("Waiting for payment")).toBeVisible();
  const orderId = new URL(page.url()).searchParams.get("order");
  await query("update orders set created_at = created_at - interval '1 hour' where id = $1", [orderId]);
  // The waiting screen notices by itself.
  await expect(page.getByText("Payment timed out")).toBeVisible();

  // The approval arrives from another device; the waiting screen picks it up.
  await page.getByRole("link", { name: "Try again" }).click();
  await pay.click();
  await expect(page.getByText("Waiting for payment")).toBeVisible();
  const phone = await page.context().newPage();
  await phone.setViewportSize({ width: 390, height: 844 });
  await open(phone, page.url());
  await expect(phone.getByText("We cannot open the Kaspi app")).toBeVisible();
  await phone.getByRole("button", { name: "Approve test payment" }).click();
  await expect(phone.getByText("Test payment approved")).toBeVisible();
  await expect(page.getByText("Test payment approved")).toBeVisible();

  await open(page, "/purchases");
  await expect(page.getByText("The mock is unlocked, with unlimited retakes.")).toBeVisible();
  await open(page, "/checkout");
  await expect(page.getByText("The mock is already unlocked")).toBeVisible();

  // Unlocked: no attempt to confirm or spend.
  await open(page, "/exam/paid-mock");
  await expect(page.getByRole("heading", { name: "Section 1: Mathematics" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Section 1: Mathematics" })).toBeVisible();
});

test("a practice answer is saved and shows up in history and XP", async ({ page }) => {
  await registerAndLogIn(page, `q-${randomUUID()}@example.test`);
  await open(page, "/practice/mixed-math");
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("button", { name: "Next question" })).toBeVisible();

  await open(page, "/history");
  await expect(page.getByRole("region", { name: "Practice history" })).toContainText("Mixed set");
  await open(page, "/dashboard");
  await expect(page.getByRole("region", { name: "Level" })).toContainText("10 XP in total");
  await open(page, "/achievements");
  await expect(page.getByRole("heading", { name: "Full paper" })).toBeVisible();
  await expect(page.getByText("Earned", { exact: true })).toHaveCount(0);
});

test("a counted mock is celebrated once and fills the dashboard", async ({ page }) => {
  await registerAndLogIn(page, `g-${randomUUID()}@example.test`);
  await open(page, "/dashboard");
  await expect(page.getByRole("region", { name: "Level" })).toContainText("Level 1");
  await expect(page.getByRole("status")).toHaveCount(0);

  await open(page, "/exam/fixture-mock");
  await expect(page.getByRole("heading", { name: "Section 1: Mathematics" })).toBeVisible();
  const groups = page.getByRole("radiogroup");
  for (let i = 0; i < 10; i++) {
    const saved = page.waitForResponse((r) => r.url().includes("_serverFn") && r.request().method() === "POST");
    await groups.getByRole("radio").first().check({ force: true });
    await saved;
    await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  // Nothing from the progress screens appears inside the exam.
  await expect(page.locator(".celebrate, .flame, .ring-fill")).toHaveCount(0);
  for (const name of ["Finish section", "Submit now"] as const) {
    await page.getByRole("button", { name: /^Question \d+ of/ }).click();
    await page.getByRole("button", { name: "Go to review page" }).click();
    await page.getByRole("button", { name: name === "Submit now" ? "Submit exam" : name }).click();
    await page.getByRole("dialog").getByRole("button", { name }).click();
    if (name === "Finish section") await expect(page.getByRole("heading", { name: "Section 2: Critical Thinking" })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "exam submitted" })).toBeVisible();

  await open(page, "/results");
  const news = page.getByRole("status").filter({ hasText: "XP" });
  await expect(news).toContainText("+100 XP");
  await expect(news).toContainText("Level 2 reached");
  await expect(news).toContainText("First mock unlocked");
  await open(page, "/dashboard");
  await expect(news).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Streak" })).toContainText("1 day");
  await expect(page.getByRole("region", { name: "Daily goal" })).toContainText("Daily goal met");
  await expect(page.getByRole("heading", { name: "Skill map" })).toBeVisible();
});
