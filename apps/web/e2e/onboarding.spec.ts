import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { links, open, password, register, registerAndLogIn } from "./helpers.ts";

test("exam date is required once, saved, shown as a countdown and changeable", async ({ page }) => {
  const email = `o-${randomUUID()}@example.test`;
  await registerAndLogIn(page, email);
  await expect(page.getByRole("heading", { name: "Your test: 6 February 2027" })).toBeVisible();

  await open(page, "/settings");
  await page.getByLabel("Exam date").selectOption("2027-02-13");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await open(page, "/dashboard");
  await expect(page.getByRole("heading", { name: "Your test: 13 February 2027" })).toBeVisible();

  // Once chosen, logging in again goes straight to the dashboard.
  await page.context().clearCookies();
  await open(page, "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
});

test("a student without a date is asked from any student page", async ({ page }) => {
  const email = `u-${randomUUID()}@example.test`;
  await register(page, email);
  await open(page, "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  for (const path of ["/mocks", "/practice/mixed-math", "/exam/fixture-mock"]) {
    await open(page, path);
    await expect(page, path).toHaveURL(/\/onboarding/);
  }
  await open(page, "/settings");
  await expect(page).toHaveURL(/\/settings/);
});

test("changing the email sends the approval to the old address; deleting the account locks it", async ({ page }) => {
  const email = `d-${randomUUID()}@example.test`;
  await registerAndLogIn(page, email);
  await open(page, "/settings");
  await page.getByLabel("New email").fill(`new-${email}`);
  await page.getByRole("button", { name: "Change email" }).click();
  await expect(page.getByText("approve the change there")).toBeVisible();
  await expect.poll(() => links().some((m) => m.to === email && m.kind === "change")).toBe(true);

  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Your password").fill("not-the-password");
  await dialog.getByRole("button", { name: "Delete account for good" }).click();
  await expect(dialog.getByText("That password is not right.")).toBeVisible();
  await dialog.getByLabel("Your password").fill(password);
  await dialog.getByRole("button", { name: "Delete account for good" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);

  await open(page, "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("That email and password do not match.")).toBeVisible();
});
