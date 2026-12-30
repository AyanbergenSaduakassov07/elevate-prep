import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const password = `pw-${randomUUID()}`;

const links = () => {
  try {
    return readFileSync(process.env.MAIL_LOG_FILE!, "utf8").trim().split("\n").map((line) => JSON.parse(line) as { kind: string; to: string; url: string });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return [];
    throw error;
  }
};

/** Waits for hydration, so a click is handled by React and not by the plain HTML form. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

async function registerAndLogIn(page: Page, email: string) {
  await open(page, "/register");
  await page.getByLabel("Name").fill("Test Candidate");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Repeat password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your inbox")).toBeVisible();

  await expect.poll(() => links().find((m) => m.to === email && m.kind === "verify")?.url).toBeTruthy();
  await open(page, links().find((m) => m.to === email)!.url);
  await expect(page).toHaveURL(/verify-email\?verified=true/);

  await open(page, "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("You are logged in.")).toBeVisible();
}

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

  const other = await (await browser.newContext()).newPage();
  await registerAndLogIn(other, `b-${randomUUID()}@example.test`);
  await open(other, review);
  await expect(other.getByText("Attempt not found")).toBeVisible();
});
