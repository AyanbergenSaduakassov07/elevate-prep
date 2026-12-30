import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";

export const password = `pw-${randomUUID()}`;

export const links = () => {
  try {
    return readFileSync(process.env.MAIL_LOG_FILE!, "utf8").trim().split("\n").map((line) => JSON.parse(line) as { kind: string; to: string; url: string });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return [];
    throw error;
  }
};

/** Waits for hydration, so a click is handled by React and not by the plain HTML form. */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

export async function registerAndLogIn(page: Page, email: string) {
  await register(page, email);
  await logInAndChooseDate(page, email);
}

/** A verified account that has not logged in yet. */
export async function register(page: Page, email: string) {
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
}

async function logInAndChooseDate(page: Page, email: string) {
  await open(page, "/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  // A new account has no exam date, so the dashboard sends it to onboarding.
  await expect(page).toHaveURL(/\/onboarding/);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Choose my exam date" }).click();
  await page.getByLabel("6 February 2027").check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}
