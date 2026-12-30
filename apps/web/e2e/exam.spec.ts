import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDatabaseConnection, type DatabaseConnection } from "@elevate/database";
import { expect, test, type Page } from "@playwright/test";
import { links, open, password, registerAndLogIn } from "./helpers.ts";

let database: DatabaseConnection;
test.beforeAll(() => {
  database = createDatabaseConnection({ DATABASE_URL: readFileSync(process.env.E2E_DATABASE_FILE!, "utf8") });
});
test.afterAll(() => database.close());

const newEmail = () => `x-${randomUUID()}@example.test`;
const sql = async (text: string, values: unknown[]) => (await database.pool.query(text, values)).rows;

const attemptOf = async (email: string) => (await sql(
  `select a.id, a.status, a.submit_reason from attempts a join "user" u on u.id = a.user_id where u.email = $1`, [email],
))[0] as { id: string; status: string; submit_reason: string | null };

/** Moves the running section's deadline; production durations stay as they are. */
const endsIn = async (email: string, seconds: number) => sql(
  `update attempt_sections set started_at = now() - interval '2 hours', deadline_at = now() + make_interval(secs => $2)
   where completed_at is null and attempt_id = $1`, [(await attemptOf(email)).id, seconds],
);

const savedAnswers = async (email: string) => sql(
  `select question_position as q, selected_label as label from attempt_answers where attempt_id = $1 order by 1`, [(await attemptOf(email)).id],
);

const radios = (page: Page) => page.getByRole("radiogroup").getByRole("radio");
const next = (page: Page) => page.getByRole("button", { name: "Next", exact: true }).click();
const reviewPage = async (page: Page) => {
  await page.getByRole("button", { name: /^Question \d+ of/ }).click();
  await page.getByRole("button", { name: "Go to review page" }).click();
};
const finishSection = async (page: Page) => {
  await page.getByRole("main").getByRole("button", { name: "Finish section" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Finish section" }).click();
};

async function startMock(page: Page) {
  const email = newEmail();
  await registerAndLogIn(page, email);
  await open(page, "/exam/fixture-mock");
  await expect(page.getByRole("heading", { name: "Section 1: Mathematics" })).toBeVisible();
  return email;
}

test("warns at 30 and 15 minutes", async ({ page }) => {
  const email = await startMock(page);
  for (const minutes of [30, 15]) {
    await endsIn(email, minutes * 60 + 6);
    await page.reload();
    const warning = page.getByText(`${minutes} minutes remaining`, { exact: true });
    await expect(page.getByRole("timer")).toBeVisible();
    await expect(warning).toBeHidden();
    await expect(warning).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("alert").filter({ hasText: `${minutes} minutes remaining.` })).toBeAttached();
  }
});

test("closes each section when its time runs out and submits the last one", async ({ page }) => {
  const email = await startMock(page);
  await radios(page).first().check({ force: true });
  await expect.poll(() => savedAnswers(email)).toHaveLength(1);
  await endsIn(email, 4);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Section 2: Critical Thinking" })).toBeVisible({ timeout: 20_000 });
  await endsIn(email, 4);
  await page.reload();
  await expect(page.getByRole("heading", { name: "exam submitted" })).toBeVisible({ timeout: 20_000 });
  expect(await attemptOf(email)).toMatchObject({ status: "submitted", submit_reason: "timeout" });
});

test("keeps answers given offline and sends them on reconnect", async ({ page, context }) => {
  const email = await startMock(page);
  await context.setOffline(true);
  await radios(page).first().check({ force: true });
  await expect(page.getByText("You are offline.")).toBeVisible();
  await next(page);
  await radios(page).nth(1).check({ force: true });
  await page.waitForTimeout(1500);
  expect(await savedAnswers(email)).toHaveLength(0);
  await context.setOffline(false);
  await expect.poll(() => savedAnswers(email), { timeout: 15_000 }).toEqual([{ q: 1, label: "A" }, { q: 2, label: "B" }]);
  await expect(page.getByText(/You are offline|Saving failed/)).toBeHidden();
});

test("says so when a section cannot be finished offline, and finishes after reconnect", async ({ page, context }) => {
  await startMock(page);
  await reviewPage(page);
  await context.setOffline(true);
  await finishSection(page);
  await expect(page.getByText("You are offline.")).toBeVisible();
  await context.setOffline(false);
  // Nothing is waiting to be saved, so no failure message may stay behind.
  await expect(page.getByText(/You are offline|Saving failed/)).toBeHidden({ timeout: 15_000 });
  // The server is asked again and reports the section as still running.
  await expect(page.getByText("We could not confirm")).toBeHidden({ timeout: 15_000 });
  await finishSection(page);
  await expect(page.getByRole("heading", { name: "Section 2: Critical Thinking" })).toBeVisible();
});

test("hands the attempt to the newest tab without losing or overwriting answers", async ({ page, context }) => {
  const email = await startMock(page);
  await radios(page).first().check({ force: true });
  await expect.poll(() => savedAnswers(email)).toHaveLength(1);

  const second = await context.newPage();
  await open(second, "/exam/fixture-mock");
  await expect(radios(second).first()).toBeChecked();
  await radios(second).nth(1).check({ force: true });
  await expect.poll(() => savedAnswers(email)).toEqual([{ q: 1, label: "B" }]);

  // The old tab still shows its own answer; its next write is refused.
  await radios(page).nth(2).check({ force: true });
  await expect(page.getByRole("heading", { name: "Open in another tab" })).toBeVisible();
  expect(await savedAnswers(email)).toEqual([{ q: 1, label: "B" }]);

  await page.getByRole("button", { name: "Continue here" }).click();
  await expect(radios(page).nth(1)).toBeChecked();
  await page.waitForTimeout(6000);
  expect(await savedAnswers(email)).toEqual([{ q: 1, label: "B" }]);
  await radios(second).nth(3).check({ force: true });
  await expect(second.getByRole("heading", { name: "Open in another tab" })).toBeVisible();
  await expect(radios(page).nth(1)).toBeChecked();
});

test("moves on when the finish response is lost after the server closed the section", async ({ page }) => {
  await startMock(page);
  await reviewPage(page);
  let lost = false;
  await page.route("**/_serverFn/**", async (route) => {
    if (lost || route.request().method() !== "POST") return route.continue();
    lost = true;
    await route.fetch();
    await route.abort();
  });
  await finishSection(page);
  await expect(page.getByRole("heading", { name: "Section 2: Critical Thinking" })).toBeVisible({ timeout: 15_000 });
});

test("shows a failed save next to an unconfirmed finish", async ({ page }) => {
  await startMock(page);
  await reviewPage(page);
  await page.route("**/_serverFn/**", (route) => route.abort());
  await finishSection(page);
  await expect(page.getByText("We could not confirm")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await radios(page).first().check({ force: true });
  await expect(page.getByText(/We could not confirm.*Saving failed/)).toBeVisible();
});

test("resends answers the other device never touched, then leaves the old tab silent", async ({ page, context }) => {
  const email = await startMock(page);
  await endsIn(email, 60);
  await page.reload();
  await radios(page).first().check({ force: true });
  await expect.poll(() => savedAnswers(email)).toHaveLength(1);

  const second = await context.newPage();
  await open(second, "/exam/fixture-mock");
  await radios(second).nth(1).check({ force: true });
  await expect.poll(() => savedAnswers(email)).toEqual([{ q: 1, label: "B" }]);

  await next(page);
  await radios(page).nth(2).check({ force: true });
  await expect(page.getByRole("heading", { name: "Open in another tab" })).toBeVisible();

  // Past the deadline the old tab used to keep asking the server.
  await endsIn(email, 600);
  let requests = 0;
  page.on("request", (request) => { if (request.url().includes("/_serverFn/")) requests += 1; });
  await page.waitForTimeout(62_000);
  expect(requests).toBe(0);

  await page.getByRole("button", { name: "Continue here" }).click();
  await expect.poll(() => savedAnswers(email), { timeout: 15_000 }).toEqual([{ q: 1, label: "B" }, { q: 2, label: "C" }]);
});

test("resets the password through the logged link", async ({ page }) => {
  const email = newEmail();
  await registerAndLogIn(page, email);
  await page.context().clearCookies();

  await open(page, "/reset-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists")).toBeVisible();
  const link = () => links().find((m) => m.to === email && m.kind === "reset")?.url;
  await expect.poll(link).toBeTruthy();

  const fresh = `new-${randomUUID()}`;
  const setPassword = async () => {
    await open(page, link()!);
    await page.getByLabel("New password", { exact: true }).fill(fresh);
    await page.getByLabel("Repeat new password").fill(fresh);
    await page.getByRole("button", { name: "Change password" }).click();
  };
  await setPassword();
  await expect(page.getByText("Your password is changed.")).toBeVisible();

  const logIn = async (secret: string) => {
    await open(page, "/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(secret);
    await page.getByRole("button", { name: "Log in" }).click();
  };
  await logIn(password);
  await expect(page.getByText("That email and password do not match.")).toBeVisible();
  await logIn(fresh);
  await expect(page.getByText("You are logged in.")).toBeVisible();

  // A used link is dead.
  await open(page, link()!);
  await expect(page.getByText("This link is invalid or has expired.")).toBeVisible();
});

test("saves the time zone chosen at onboarding", async ({ page }) => {
  await registerAndLogIn(page, newEmail());
  await open(page, "/onboarding");
  await page.getByLabel("What should we call you?").fill("Dana");
  await page.getByLabel("Time zone").selectOption("Asia/Oral");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Your profile is saved.")).toBeVisible();
  await open(page, "/settings");
  await expect(page.getByLabel("Time zone")).toHaveValue("Asia/Oral");
  await expect(page.getByLabel("Full name")).toHaveValue("Dana");
});

test("a reload stays on the question the candidate was on", async ({ page }) => {
  await startMock(page);
  await next(page);
  await next(page);
  await page.reload();
  await expect(page.getByRole("button", { name: /^Question 3 of/ })).toBeVisible();
});
