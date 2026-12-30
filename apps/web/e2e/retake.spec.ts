import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDatabaseConnection, type DatabaseConnection } from "@elevate/database";
import { expect, test, type Page } from "@playwright/test";
import { open, registerAndLogIn } from "./helpers.ts";

let database: DatabaseConnection;
test.beforeAll(() => {
  database = createDatabaseConnection({ DATABASE_URL: readFileSync(process.env.E2E_DATABASE_FILE!, "utf8") });
});
test.afterAll(() => database.close());

const statuses = async (email: string) => (await database.pool.query(
  `select a.status from attempts a join "user" u on u.id = a.user_id where u.email = $1 order by a.started_at`, [email],
)).rows.map((row: { status: string }) => row.status);

const button = (page: Page, kind: "link" | "button", name: string) => page.getByRole(kind, { name: `${name}: Fixture mock` });
const firstChoice = (page: Page) => page.getByRole("radiogroup").getByRole("radio").first();
const running = (page: Page) => expect(page.getByRole("heading", { name: "Section 1: Mathematics" })).toBeVisible();

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`restart and retake at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    const email = `r-${randomUUID()}@example.test`;
    await registerAndLogIn(page, email);
    const look = async (name: string) => {
      await page.screenshot({ path: info.outputPath(`${name}-${width}.png`), fullPage: true });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    };

    await open(page, "/mocks/fixture-mock");
    await button(page, "link", "Start").click();
    await expect(page).toHaveURL(/instructions/);
    await open(page, "/exam/fixture-mock");
    const saved = page.waitForResponse((r) => r.url().includes("_serverFn") && r.request().method() === "POST");
    await firstChoice(page).check({ force: true });
    await saved;

    for (const path of ["/dashboard", "/mocks", "/mocks/fixture-mock", "/results", "/history"]) {
      await open(page, path);
      await expect(button(page, "link", "Resume")).toBeVisible();
      await expect(button(page, "button", "Restart")).toBeVisible();
      await look(`open-${path.replaceAll("/", "_")}`);
    }

    await button(page, "button", "Restart").click();
    await expect(page.getByRole("dialog")).toContainText("will be discarded");
    await look("confirm");
    await page.getByRole("button", { name: "Keep my attempt" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    expect(await statuses(email)).toEqual(["in_progress"]);

    await button(page, "button", "Restart").click();
    await page.getByRole("button", { name: "Discard and restart" }).dblclick();
    await running(page);
    await expect(firstChoice(page)).not.toBeChecked();
    expect(await statuses(email)).toEqual(["invalidated", "in_progress"]);

    // Run the clock out, so the attempt is scored and can be retaken.
    await database.pool.query(
      `update attempt_sections set started_at = now() - interval '3 hours', deadline_at = now() - interval '2 hours'
       where completed_at is null and attempt_id in (select a.id from attempts a join "user" u on u.id = a.user_id where u.email = $1)`, [email]);
    for (const path of ["/dashboard", "/mocks", "/mocks/fixture-mock", "/results", "/history"]) {
      await open(page, path);
      await expect(button(page, "link", "Retake")).toBeVisible();
      await expect(button(page, "button", "Restart")).toBeHidden();
      await look(`done-${path.replaceAll("/", "_")}`);
    }
    await expect(page.getByRole("cell", { name: "Discarded on restart" })).toBeVisible();

    await button(page, "link", "Retake").click();
    await page.getByLabel(/I am ready/).check();
    await page.getByRole("link", { name: "Start mock" }).click();
    await running(page);
    expect(await statuses(email)).toEqual(["invalidated", "submitted", "in_progress"]);
  });
}
